"""Strict opt-in model requirements; missing declarations are not a match."""

from __future__ import annotations

from typing import Any

from django.core.exceptions import ValidationError

from .models import OpenRouterModel, UsageProfile

FEATURES = {
    "tools",
    "parallel_tool_calls",
    "structured_outputs",
    "vision",
    "streaming",
    "reasoning",
}


def validate_features(features: Any) -> None:
    if not isinstance(features, list) or any(
        not isinstance(item, str) or item not in FEATURES for item in features
    ):
        raise ValidationError(
            {"required_capabilities": f"Expected a list from {sorted(FEATURES)}."}
        )


def missing_features(profile: UsageProfile, model: OpenRouterModel) -> list[str]:
    needed = profile.required_capabilities
    validate_features(needed)
    available = set(model.supported_parameters or [])
    if "image" in model.modality.partition("->")[0]:
        available.add("vision")
    # Streaming and tool batching are not reliably advertised by the catalog.
    available.update(model.verified_capabilities or [])
    missing = set(needed) - available
    if profile.min_context_length and (model.context_length or 0) < profile.min_context_length:
        missing.add("context_length")
    return sorted(missing)


def probe_profile(profile: UsageProfile) -> dict[str, bool]:
    """Explicit, billable synthetic checks against a dedicated single-model profile."""
    import json

    from .client import chat, stream
    from .exceptions import ConfigurationError, OpenRouterError
    from .models import ProfileKind
    from .runs import agent_run

    chain = profile.ordered_models()
    if len(chain) != 1 or profile.kind != ProfileKind.CHAT or profile.required_capabilities:
        raise ConfigurationError(
            "Use one chat model on a probe profile without required capabilities."
        )
    target = chain[0]
    tool = {
        "type": "function",
        "function": {
            "name": "ping",
            "parameters": {"type": "object", "properties": {}, "additionalProperties": False},
        },
    }
    messages = [{"role": "user", "content": "Reply with OK."}]
    checks = dict.fromkeys(
        [
            "text",
            "usage",
            "tools",
            "tool_result",
            "parallel_tool_calls",
            "structured_outputs",
            "streaming",
        ],
        False,
    )
    with agent_run(profile.name, feature="compatibility", harness="admin"):
        result = chat(profile.name, messages, max_tokens=64)
        checks["text"] = bool(result.content.strip())
        usage = result.raw.get("usage") or {}
        checks["usage"] = isinstance(usage, dict) and usage.get("cost") is not None
        try:
            request = [{"role": "user", "content": "Call ping once and report the result."}]
            result = chat(
                profile.name, request, tools=[tool], tool_choice="required", max_tokens=128
            )
            calls = result.tool_calls
            if (
                len(calls) == 1
                and calls[0].get("id")
                and calls[0].get("function", {}).get("name") == "ping"
            ):
                checks["tools"] = True
                followup = chat(
                    profile.name,
                    [
                        *request,
                        {"role": "assistant", "content": None, "tool_calls": calls},
                        {"role": "tool", "tool_call_id": calls[0]["id"], "content": "OK"},
                    ],
                    tools=[tool],
                    max_tokens=64,
                )
                checks["tool_result"] = bool(followup.content.strip())
        except OpenRouterError:
            pass
        try:
            batch = chat(
                profile.name,
                [{"role": "user", "content": "Call ping twice in parallel."}],
                tools=[tool],
                parallel_tool_calls=True,
                tool_choice="required",
                max_tokens=192,
            )
            checks["parallel_tool_calls"] = len(batch.tool_calls) == 2 and all(
                call.get("function", {}).get("name") == "ping" for call in batch.tool_calls
            )
        except OpenRouterError:
            pass
        try:
            schema = {
                "type": "object",
                "properties": {"ok": {"type": "boolean"}},
                "required": ["ok"],
                "additionalProperties": False,
            }
            structured = chat(
                profile.name,
                [{"role": "user", "content": "Return ok true."}],
                response_format={
                    "type": "json_schema",
                    "json_schema": {"name": "probe", "strict": True, "schema": schema},
                },
                max_tokens=64,
            )
            checks["structured_outputs"] = json.loads(structured.content) == {"ok": True}
        except (OpenRouterError, ValueError):
            pass
        try:
            for chunk in stream(profile.name, messages, max_tokens=64):
                if chunk.done and chunk.result:
                    checks["streaming"] = not chunk.result.incomplete and bool(
                        chunk.result.content
                    )
        except OpenRouterError:
            pass
    verified = sorted(k for k, v in checks.items() if v and k in FEATURES)
    if not checks["tool_result"]:
        verified = [k for k in verified if k not in ("tools", "parallel_tool_calls")]
    OpenRouterModel.objects.filter(pk=target.pk).update(verified_capabilities=verified)
    return checks

"""Opt-in OpenAI Chat Completions subset for trusted server-side harnesses.

Mount chat_completions(authorize) explicitly. No URLs or credentials are installed.
Only the host can mint a grant. Credential forwarding and URL tools are excluded.
"""

from __future__ import annotations

import json
import time
from collections.abc import AsyncIterator, Callable, Generator, Iterator
from contextlib import closing, contextmanager
from contextvars import copy_context
from dataclasses import dataclass
from typing import Any
from uuid import UUID, uuid4

from asgiref.sync import sync_to_async
from django.core.handlers.asgi import ASGIRequest
from django.http import HttpRequest, HttpResponse, JsonResponse, StreamingHttpResponse
from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.http import require_POST

from .client import ChatResult, chat, stream
from .current_user import bound_username
from .exceptions import BudgetExceeded, OpenRouterError, RateLimitExceeded, RunCancelled
from .models import AgentRun, ProfileKind, UsageProfile
from .runs import agent_run, bind_run, record_tool_call


@dataclass(frozen=True)
class GatewayGrant:
    profile: str
    username: str
    run_id: UUID | None = None


def _error(status: int, message: str) -> JsonResponse:
    return JsonResponse(
        {"error": {"message": message, "type": "gateway_error", "code": status}}, status=status
    )


def _options(data: Any, profile: UsageProfile) -> dict[str, Any]:
    if not isinstance(data, dict) or data.get("model") != profile.name:
        raise ValueError
    allowed = {
        "messages",
        "model",
        "tools",
        "tool_choice",
        "parallel_tool_calls",
        "response_format",
        "max_tokens",
        "max_completion_tokens",
        "temperature",
        "top_p",
        "stop",
        "stream",
        "stream_options",
    }
    # Several Chat Completions clients always send these default values.
    if data.pop("n", 1) != 1 or data.pop("store", False) not in (False, None):
        raise ValueError
    if data.keys() - allowed or type(data.get("stream", False)) is not bool:
        raise ValueError
    messages = data.get("messages")
    if not isinstance(messages, list) or not messages:
        raise ValueError
    for message in messages:
        if not isinstance(message, dict) or message.get("role") not in (
            "system",
            "developer",
            "user",
            "assistant",
            "tool",
        ):
            raise ValueError
        if message.keys() - {"role", "content", "name", "tool_call_id", "tool_calls"}:
            raise ValueError
        content = message.get("content")
        if isinstance(content, list):
            if any(
                not isinstance(p, dict)
                or set(p) != {"type", "text"}
                or p["type"] != "text"
                or not isinstance(p["text"], str)
                for p in content
            ):
                raise ValueError
        elif content is not None and not isinstance(content, str):
            raise ValueError
    tools = data.get("tools", [])
    if not isinstance(tools, list) or any(
        not isinstance(t, dict)
        or t.get("type") != "function"
        or not isinstance(t.get("function"), dict)
        for t in tools
    ):
        raise ValueError
    opts = {
        k: v
        for k, v in data.items()
        if k not in {"messages", "model", "stream", "stream_options", "max_completion_tokens"}
    }
    limit = data.get("max_completion_tokens", data.get("max_tokens"))
    if limit is not None:
        if type(limit) is not int or limit < 1:
            raise ValueError
        opts["max_tokens"] = (
            min(limit, profile.max_tokens) if profile.max_tokens is not None else limit
        )
    if "temperature" in opts:
        temp = opts["temperature"]
        if type(temp) not in (int, float) or not 0 <= temp <= 2:
            raise ValueError
        if profile.temperature is not None:
            opts["temperature"] = min(temp, profile.temperature)
    return opts


@contextmanager
def _scope(grant: GatewayGrant) -> Iterator[AgentRun]:
    with bound_username(grant.username):
        if grant.run_id is not None:
            with bind_run(grant.run_id, profile=grant.profile, username=grant.username) as run:
                yield run
        else:
            with agent_run(grant.profile, harness="gateway") as run:
                yield run


def _usage(result: ChatResult) -> dict[str, Any]:
    return {
        "prompt_tokens": result.prompt_tokens,
        "completion_tokens": result.completion_tokens,
        "total_tokens": result.prompt_tokens + result.completion_tokens,
        "cost": float(result.cost_usd),
    }


def _sse(
    grant: GatewayGrant,
    messages: list[Any],
    options: dict[str, Any],
    base: dict[str, Any],
    include_usage: bool,
) -> Generator[bytes, None, None]:
    def frame(delta: dict[str, Any], finish: str | None = None) -> bytes:
        event = {**base, "choices": [{"index": 0, "delta": delta, "finish_reason": finish}]}
        return f"data: {json.dumps(event)}\n\n".encode()

    try:
        with _scope(grant), closing(stream(grant.profile, messages, **options)) as chunks:
            yield frame({"role": "assistant"})
            for chunk in chunks:
                if chunk.delta:
                    yield frame({"content": chunk.delta})
                if chunk.done and chunk.result:
                    result = chunk.result
                    if result.incomplete:
                        raise OpenRouterError("Incomplete response")
                    if result.tool_calls:
                        record_tool_call(len(result.tool_calls))
                        yield frame(
                            {
                                "tool_calls": [
                                    {**t, "index": i} for i, t in enumerate(result.tool_calls)
                                ]
                            }
                        )
                    yield frame(
                        {}, result.finish_reason or ("tool_calls" if result.tool_calls else "stop")
                    )
                    if include_usage:
                        event = {**base, "choices": [], "usage": _usage(result)}
                        yield f"data: {json.dumps(event)}\n\n".encode()
        yield b"data: [DONE]\n\n"
    except OpenRouterError:
        yield b'data: {"error":{"message":"Completion interrupted","type":"gateway_error"}}\n\n'


def _isolated(chunks: Generator[bytes, None, None]) -> Generator[bytes, None, None]:
    # Keep run, user and reservation context inside the stream, even across yields.
    ctx = copy_context()
    try:
        while (part := ctx.run(next, chunks, None)) is not None:
            yield part
    finally:
        ctx.run(chunks.close)


async def _async_chunks(chunks: Generator[bytes, None, None]) -> AsyncIterator[bytes]:
    try:
        while (part := await sync_to_async(lambda: next(chunks, None))()) is not None:
            yield part
    finally:
        await sync_to_async(chunks.close)()


def chat_completions(
    authorize: Callable[[str], GatewayGrant | None],
) -> Callable[[HttpRequest], HttpResponse | StreamingHttpResponse]:
    """Bearer-only endpoint. The callback receives only the token, never session cookies."""

    @csrf_exempt
    @require_POST
    def endpoint(request: HttpRequest) -> HttpResponse | StreamingHttpResponse:
        scheme, _, token = request.headers.get("Authorization", "").partition(" ")
        grant = authorize(token) if token and scheme.lower() == "bearer" else None
        if not grant or not grant.username or len(grant.username) > 150:
            return _error(401, "Invalid credential")
        profile = UsageProfile.objects.filter(
            name=grant.profile, kind=ProfileKind.CHAT, is_active=True
        ).first()
        if not profile:
            return _error(403, "Profile unavailable")
        try:
            data = json.loads(request.body)
            opts = _options(data, profile)
        except (TypeError, ValueError):
            return _error(400, "Unsupported request or model")
        base = {
            "id": "chatcmpl-" + uuid4().hex,
            "created": int(time.time()),
            "model": grant.profile,
        }
        messages = data["messages"]
        if data.get("stream"):
            streaming = data.get("stream_options") or {}
            if not isinstance(streaming, dict):
                return _error(400, "Invalid stream_options")
            base["object"] = "chat.completion.chunk"
            chunks = _isolated(
                _sse(grant, messages, opts, base, streaming.get("include_usage") is True)
            )
            response = StreamingHttpResponse(
                _async_chunks(chunks) if isinstance(request, ASGIRequest) else chunks,
                content_type="text/event-stream",
            )
            response["Cache-Control"] = "no-store"
            response["X-Accel-Buffering"] = "no"
            return response
        try:
            with _scope(grant):
                result = chat(grant.profile, messages, **opts)
                if result.tool_calls:
                    record_tool_call(len(result.tool_calls))
        except (RateLimitExceeded, BudgetExceeded):
            return _error(429, "Limit reached")
        except RunCancelled:
            return _error(409, "Run unavailable")
        except OpenRouterError:
            return _error(502, "Completion failed")
        message: dict[str, Any] = {"role": "assistant", "content": result.content}
        if result.tool_calls:
            message["tool_calls"] = result.tool_calls
        return JsonResponse(
            {
                **base,
                "object": "chat.completion",
                "usage": _usage(result),
                "choices": [
                    {
                        "index": 0,
                        "message": message,
                        "finish_reason": result.finish_reason
                        or ("tool_calls" if result.tool_calls else "stop"),
                    }
                ],
            }
        )

    return endpoint

"""Profile-scoped, ordered text embeddings. No automatic cross-model fallback."""

from __future__ import annotations

import asyncio
import math
import time
from collections.abc import Sequence
from copy import copy
from dataclasses import dataclass
from decimal import Decimal
from typing import Any

import httpx
from asgiref.sync import async_to_sync, sync_to_async

from .client import (
    _activate_reservation,
    _allowed_models,
    _elapsed_ms,
    _headers,
    _http_error,
    _model_chain,
    _resolve_call_clock,
    _resolve_profile,
    compute_cost,
)
from .concurrency import get_limiter
from .config import RuntimeConfig, get_runtime_config
from .exceptions import (
    ConfigurationError,
    OpenRouterAPIError,
    OpenRouterDisabled,
    OpenRouterTimeout,
)
from .http_clients import get_async_client
from .log_backends import adispatch_log, amark_usage_missing, make_record, set_active_reservation
from .models import OpenRouterModel, ProfileKind, UsageProfile
from .rules import _maximum_model_cost, check_limits, reserve_request
from .runs import budgeted_run, start_request
from .tracing import open_call, trace_attempt


@dataclass(frozen=True)
class EmbeddingResult:
    vectors: list[list[float]]
    model_used: str
    prompt_tokens: int
    cost_usd: Decimal
    catalog_cost_usd: Decimal | None
    latency_ms: int


def _prepare(
    profile: str, inputs: list[str], model: str | None, dimensions: int | None
) -> tuple[RuntimeConfig, UsageProfile, OpenRouterModel, dict[str, Any], Decimal | None]:
    set_active_reservation(None)
    cfg = get_runtime_config()
    if not cfg.enabled:
        raise OpenRouterDisabled("OpenRouter is disabled.")
    if not cfg.api_key or not profile:
        raise ConfigurationError("An API key and embedding profile are required.")
    p = UsageProfile.objects.get(pk=_resolve_profile(cfg, profile).pk)
    if p.kind != ProfileKind.EMBEDDING:
        raise ConfigurationError("Expected an embedding profile.")
    check_limits(p)
    chain = _model_chain(p, {"model": model})
    chosen = _allowed_models(p, chain)[0]
    if chosen.pk != chain[0].pk:
        raise ConfigurationError("Embedding model unavailable. Cannot mix vector spaces.")
    if not inputs or any(not isinstance(s, str) or not s.strip() for s in inputs):
        raise ConfigurationError("Expected non-empty input strings.")
    if p.max_embedding_inputs is not None and len(inputs) > p.max_embedding_inputs:
        raise ConfigurationError("Too many inputs.")
    if p.max_embedding_chars is not None and sum(map(len, inputs)) > p.max_embedding_chars:
        raise ConfigurationError("Embedding input too long.")
    if dimensions is not None and (
        type(dimensions) is not int
        or dimensions < 1
        or p.embedding_dimensions not in (None, dimensions)
    ):
        raise ConfigurationError("Invalid embedding dimensions.")
    body: dict[str, Any] = {"model": chosen.model_id, "input": inputs, "encoding_format": "float"}
    if dimensions or p.embedding_dimensions:
        body["dimensions"] = dimensions or p.embedding_dimensions
    estimate = None
    if budgeted_run() or p.budget_usd_per_day is not None or p.budget_usd_per_month is not None:
        priced = copy(chosen)
        priced.modality = "text->text"
        priced.pricing = {"completion": "0", **(chosen.pricing or {})}
        estimate = _maximum_model_cost(priced) * len(inputs)
    start_request()
    return cfg, p, chosen, body, estimate


def _parse(
    payload: Any, model: OpenRouterModel, body: dict[str, Any], started: float
) -> EmbeddingResult:
    data = payload.get("data") if isinstance(payload, dict) else None
    if not isinstance(data, list) or len(data) != len(body["input"]):
        raise OpenRouterAPIError("Incomplete embedding response.")
    size = body.get("dimensions")
    vectors: dict[int, list[float]] = {}
    for item in data:
        if not isinstance(item, dict):
            raise OpenRouterAPIError("Invalid embedding row.")
        index = item.get("index")
        values = item.get("embedding")
        if type(index) is not int or index in vectors or not 0 <= index < len(data):
            raise OpenRouterAPIError("Invalid embedding index.")
        if not isinstance(values, list) or not values or len(values) != (size or len(values)):
            raise OpenRouterAPIError("Invalid embedding dimensions.")
        if any(type(x) not in (int, float) or not math.isfinite(x) for x in values):
            raise OpenRouterAPIError("Invalid embedding value.")
        size = len(values)
        vectors[index] = [float(x) for x in values]
    if payload.get("model", model.model_id) != model.model_id:
        raise OpenRouterAPIError("Unexpected embedding model.")
    usage = payload.get("usage")
    if not isinstance(usage, dict):
        usage = {}
    tokens = usage.get("prompt_tokens", usage.get("total_tokens"))
    if type(tokens) is not int or tokens < 0:
        raise OpenRouterAPIError("Missing or invalid embedding usage.")
    cost, estimate = compute_cost(tokens, 0, model.pricing, usage.get("cost"))
    return EmbeddingResult(
        [vectors[i] for i in range(len(data))],
        model.model_id,
        tokens,
        cost,
        estimate,
        _elapsed_ms(started),
    )


async def aembed(
    profile: str,
    texts: str | Sequence[str],
    *,
    model: str | None = None,
    dimensions: int | None = None,
) -> EmbeddingResult:
    inputs = [texts] if isinstance(texts, str) else list(texts)
    with open_call("embeddings", profile_name=profile):
        cfg, p, chosen, body, estimate = await sync_to_async(_prepare)(
            profile, inputs, model, dimensions
        )
        clock = _resolve_call_clock({}, p, cfg)
        async with get_limiter().aslot(cfg.max_parallel_requests):
            with trace_attempt(
                model_id=chosen.model_id, fallback_index=0, retry_index=0, stream=False
            ):
                reservation = await sync_to_async(reserve_request)(
                    p, chosen, estimated_cost=estimate
                )
                _activate_reservation(p, reservation)
                started = time.perf_counter()
                status = 0
                try:
                    if clock.due():
                        raise OpenRouterTimeout("Embedding deadline reached.")
                    async with asyncio.timeout_at(
                        None
                        if clock.deadline_at is None
                        else asyncio.get_running_loop().time()
                        + clock.deadline_at
                        - time.monotonic()
                    ):
                        response = await get_async_client().post(
                            f"{cfg.base_url}/embeddings",
                            json=body,
                            headers=_headers(cfg),
                            timeout=clock.httpx_timeout(),
                        )
                    if response.status_code != 200:
                        status = response.status_code
                        raise _http_error(status, response.text)
                    try:
                        result = _parse(response.json(), chosen, body, started)
                    except (ValueError, OverflowError) as exc:
                        raise OpenRouterAPIError("Malformed embedding response.") from exc
                except BaseException as exc:
                    if isinstance(exc, asyncio.CancelledError):
                        status = 499
                    if reservation and status == 0 and isinstance(exc, OpenRouterAPIError):
                        await amark_usage_missing()
                    else:
                        await adispatch_log(
                            make_record(
                                profile=p,
                                model=chosen,
                                status_code=status,
                                latency_ms=_elapsed_ms(started),
                                error_message=type(exc).__name__,
                            )
                        )
                    if isinstance(exc, (TimeoutError, httpx.TimeoutException)):
                        raise OpenRouterTimeout("Embedding request timed out.") from exc
                    if isinstance(exc, httpx.HTTPError):
                        raise OpenRouterAPIError("Embedding request failed.") from exc
                    raise
                await adispatch_log(
                    make_record(
                        profile=p,
                        model=chosen,
                        status_code=200,
                        error_message=None,
                        latency_ms=result.latency_ms,
                        prompt_tokens=result.prompt_tokens,
                        cost_usd=result.cost_usd,
                    )
                )
                return result


def embed(
    profile: str,
    texts: str | Sequence[str],
    *,
    model: str | None = None,
    dimensions: int | None = None,
) -> EmbeddingResult:
    return async_to_sync(aembed)(profile, texts, model=model, dimensions=dimensions)

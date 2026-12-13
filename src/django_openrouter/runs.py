"""Task-local run scopes shared by all clients and harness adapters."""

from __future__ import annotations

import asyncio
from collections.abc import AsyncIterator, Iterator
from contextlib import asynccontextmanager, contextmanager
from contextvars import ContextVar
from datetime import timedelta
from decimal import Decimal
from uuid import UUID

from asgiref.sync import sync_to_async
from django.db import transaction
from django.utils import timezone

from .call_context import coerce_session_id, current_session_id
from .current_user import current_username
from .exceptions import (
    BudgetExceeded,
    ConfigurationError,
    OpenRouterTimeout,
    RateLimitExceeded,
    RunCancelled,
)
from .log_backends import DatabaseBackend, get_log_backends
from .models import AgentRun, UsageProfile
from .rules import check_limits

_active: ContextVar[AgentRun | None] = ContextVar("openrouter_agent_run", default=None)


def current_run() -> AgentRun | None:
    return _active.get()


def _start(profile: str, feature: str, harness: str, session_id: str | None) -> AgentRun:
    if current_run() is not None:
        raise ConfigurationError("Nested agent runs are not supported.")
    if not any(isinstance(b, DatabaseBackend) for b in get_log_backends()):
        raise ConfigurationError("Agent runs require DatabaseBackend.")
    obj = UsageProfile.objects.filter(name=profile).first()
    if obj is None:
        raise ConfigurationError("Unknown agent profile.")
    check_limits(obj)
    now = timezone.now()
    duration = obj.max_run_duration
    return AgentRun.objects.create(
        profile=obj,
        username=current_username(),
        feature=feature[:100],
        harness=harness[:100],
        session_id=coerce_session_id(session_id) or current_session_id() or "",
        started_at=now,
        deadline=now + timedelta(seconds=duration) if duration else None,
    )


def _tokens(run: AgentRun) -> int:
    usage = run.usage()
    return int(usage["prompt_tokens"] + usage["completion_tokens"])


def _finish(run: AgentRun, exc: BaseException | None) -> None:
    status = AgentRun.Status
    state = status.SUCCEEDED
    reason = type(exc).__name__ if exc else ""
    if isinstance(exc, (RunCancelled, asyncio.CancelledError, GeneratorExit)):
        state = status.CANCELLED
    elif isinstance(exc, (BudgetExceeded, RateLimitExceeded, OpenRouterTimeout)):
        state = status.LIMITED
    elif exc is not None:
        state = status.FAILED
    elif run.deadline and timezone.now() >= run.deadline:
        state, reason = status.LIMITED, "OpenRouterTimeout"
    elif (
        run.profile
        and run.profile.max_run_tokens is not None
        and _tokens(run) > run.profile.max_run_tokens
    ):
        state, reason = status.LIMITED, "TokenLimit"
    elif run.attempts.filter(status_code__in=(0, 499)).exists():
        # A recovered transport error may precede a successful retry.
        last = run.attempts.order_by("-pk").first()
        if last and last.status_code in (0, 499):
            state, reason = status.FAILED, "IncompleteResponse"
    AgentRun.objects.filter(pk=run.pk, status=status.RUNNING).update(
        status=state, reason=reason, finished_at=timezone.now()
    )
    run.refresh_from_db()
    if exc is None:
        if run.status == status.CANCELLED:
            raise RunCancelled("Run cancelled.")
        if run.reason == "TokenLimit":
            raise RateLimitExceeded("Agent response exceeded the run token limit.")
        if run.status == status.LIMITED:
            raise OpenRouterTimeout("Agent run exceeded its deadline.")


@contextmanager
def agent_run(
    profile: str, *, feature: str = "", harness: str = "", session_id: str | None = None
) -> Iterator[AgentRun]:
    run = _start(profile, feature, harness, session_id)
    token = _active.set(run)
    error = None
    try:
        yield run
    except BaseException as exc:
        error = exc
        raise
    finally:
        _active.reset(token)
        _finish(run, error)


@asynccontextmanager
async def aagent_run(
    profile: str, *, feature: str = "", harness: str = "", session_id: str | None = None
) -> AsyncIterator[AgentRun]:
    run = await sync_to_async(_start)(profile, feature, harness, session_id)
    token = _active.set(run)
    error = None
    try:
        yield run
    except BaseException as exc:
        error = exc
        raise
    finally:
        _active.reset(token)
        await sync_to_async(_finish)(run, error)


def cancel_run(run_id: UUID | str) -> bool:
    """Cooperative cancellation. The caller must authorize the run owner."""
    return bool(
        AgentRun.objects.filter(pk=run_id, status=AgentRun.Status.RUNNING).update(
            status=AgentRun.Status.CANCELLED, reason="Cancelled", finished_at=timezone.now()
        )
    )


def _locked() -> AgentRun:
    active = current_run()
    if active is None:
        raise ConfigurationError("No active agent run.")
    run = AgentRun.objects.select_for_update().get(pk=active.pk)
    if (
        run.status != AgentRun.Status.RUNNING
        or not run.profile_id
        or not run.profile
        or not run.profile.is_active
    ):
        raise RunCancelled("Run is no longer active.")
    if run.deadline and run.deadline <= timezone.now():
        raise OpenRouterTimeout("Agent run deadline reached.")
    return run


def _check_usage(run: AgentRun, cost: Decimal | None = None) -> None:
    profile = run.profile
    assert profile is not None
    if cost is None and profile.max_run_tokens is None:
        return
    usage = run.usage()
    if (
        profile.max_run_tokens is not None
        and usage["prompt_tokens"] + usage["completion_tokens"] >= profile.max_run_tokens
    ):
        raise RateLimitExceeded("Agent token limit reached.")
    if cost is not None:
        if profile.max_run_attempts is not None and usage["attempts"] >= profile.max_run_attempts:
            raise RateLimitExceeded("Agent attempt limit reached.")
        spent = usage["cost_usd"] + usage["reserved_usd"]
        if profile.max_run_cost_usd is not None and spent + cost > profile.max_run_cost_usd:
            raise BudgetExceeded("Insufficient run budget for reservation.")


def start_request() -> None:
    if current_run() is None:
        return
    with transaction.atomic():
        run = _locked()
        profile = run.profile
        assert profile is not None
        if profile.max_run_requests is not None and run.requests >= profile.max_run_requests:
            raise RateLimitExceeded("Agent request limit reached.")
        _check_usage(run)
        run.requests += 1
        run.save(update_fields=["requests"])


def reserve_attempt(cost: Decimal) -> AgentRun:
    """Called under the same transaction as the RequestLog insertion."""
    run = _locked()
    if run.profile and run.profile.max_run_cost_usd is not None and not budgeted_run():
        raise ConfigurationError("Run budget changed during execution. Start a new run.")
    _check_usage(run, cost)
    return run


def record_tool_call(count: int = 1) -> None:
    """Reserve tool execution slots before dispatching a tool or parallel batch."""
    if type(count) is not int or count < 1:
        raise ValueError("count must be a positive integer.")
    with transaction.atomic():
        run = _locked()
        profile = run.profile
        assert profile is not None
        limit = profile.max_tool_calls
        if limit is not None and run.tool_calls + count > limit:
            raise RateLimitExceeded("Agent tool limit reached.")
        run.tool_calls += count
        run.save(update_fields=["tool_calls"])


arecord_tool_call = sync_to_async(record_tool_call)


def run_requires_tokens() -> bool:
    run = current_run()
    return bool(run and run.profile and run.profile.max_run_tokens is not None)


def budgeted_run() -> bool:
    run = current_run()
    return bool(run and run.profile and run.profile.max_run_cost_usd is not None)


def remaining_seconds() -> float | None:
    run = current_run()
    if run and run.deadline:
        return max(0.0, (run.deadline - timezone.now()).total_seconds())
    return None


@contextmanager
def bind_run(run_id: UUID, *, profile: str, username: str) -> Iterator[AgentRun]:
    """Attach an authorized worker to a run. Only the original scope closes it."""
    run = (
        AgentRun.objects.select_related("profile")
        .filter(
            pk=run_id, profile__name=profile, username=username, status=AgentRun.Status.RUNNING
        )
        .first()
    )
    if run is None or current_run() is not None:
        raise RunCancelled("Run unavailable.")
    token = _active.set(run)
    try:
        yield run
    finally:
        _active.reset(token)

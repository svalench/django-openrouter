from __future__ import annotations

import asyncio
import json
from datetime import timedelta
from decimal import Decimal

import httpx
import pytest
from asgiref.sync import sync_to_async
from django.core.exceptions import ValidationError
from django.utils import timezone
from pydantic_ai import Agent

from django_openrouter import (
    aagent_run,
    achat,
    agent_run,
    arecord_tool_call,
    cancel_run,
    chat,
    current_run,
    record_tool_call,
)
from django_openrouter.capabilities import probe_profile
from django_openrouter.exceptions import (
    BudgetExceeded,
    ConfigurationError,
    ModelDisabled,
    OpenRouterTimeout,
    RateLimitExceeded,
    RunCancelled,
)
from django_openrouter.integrations.pydantic_ai import OpenRouterProfileModel, run_hooks
from django_openrouter.models import AgentRun, RequestLog, UsageProfileFallback
from django_openrouter.runs import bind_run
from tests.conftest import completion_payload
from tests.test_pydantic_ai import CHAT_URL, _sse_response, _tool_payload

pytestmark = pytest.mark.django_db(transaction=True)
MESSAGES = [{"role": "user", "content": "Hi"}]


def ok(content="ok"):
    return httpx.Response(200, json=completion_payload(content=content, cost=Decimal("0.001")))


def test_runs_across_calls(or_settings, profile, respx_mock, admin_client):
    route = respx_mock.post(CHAT_URL).mock(return_value=ok())
    with agent_run("chat", feature="summary", session_id="demo") as run:
        assert current_run() == run
        record_tool_call(2)
        chat("chat", MESSAGES)
        chat("chat", MESSAGES)
        with pytest.raises(ConfigurationError):
            with agent_run("chat"):
                pass
    assert current_run() is None
    assert run.status == "succeeded" and run.requests == 2 and run.tool_calls == 2
    assert run.usage() == dict(
        attempts=2,
        cost_usd=Decimal("0.002"),
        reserved_usd=0,
        prompt_tokens=20,
        completion_tokens=10,
    )
    assert run.attempts.count() == 2
    chat("chat", MESSAGES)
    assert route.call_count == 3 and RequestLog.objects.filter(run=None).count() == 1
    response = admin_client.get("/admin/django_openrouter/agentrun/")
    assert response.status_code == 200 and b"summary" in response.content
    assert (
        admin_client.get(
            f"/admin/django_openrouter/requestlog/?run__id__exact={run.pk}"
        ).status_code
        == 200
    )


@pytest.mark.parametrize(
    ("field", "value", "expected"),
    [
        ("max_run_requests", 1, RateLimitExceeded),
        ("max_run_tokens", 15, RateLimitExceeded),
        ("max_run_attempts", 1, RateLimitExceeded),
        ("max_run_cost_usd", Decimal("3"), BudgetExceeded),
    ],
)
def test_limits(or_settings, profile, respx_mock, field, value, expected):
    setattr(profile, field, value)
    profile.save()
    route = respx_mock.post(CHAT_URL).mock(return_value=ok())
    with pytest.raises(expected), agent_run("chat") as run:
        chat("chat", MESSAGES)
        chat("chat", MESSAGES)
    assert run.status == "limited"
    assert route.call_count == 1 and run.usage()["cost_usd"] == Decimal("0.001")


def test_budgeted_missing_usage(or_settings, profile, respx_mock):
    profile.max_run_cost_usd = Decimal("5")
    profile.save()
    payload = completion_payload()
    del payload["usage"]
    respx_mock.post(CHAT_URL).respond(200, json=payload)
    from django_openrouter.exceptions import OpenRouterAPIError

    with pytest.raises(OpenRouterAPIError), agent_run("chat") as run:
        chat("chat", MESSAGES)
    assert run.status == "failed" and run.usage()["reserved_usd"] == 3


def test_retries_and_fallback(or_settings, profile, respx_mock, fallback_model):
    UsageProfileFallback.objects.create(profile=profile, model=fallback_model, order=2)
    profile.max_run_attempts = 1
    profile.save()
    route = respx_mock.post(CHAT_URL).mock(side_effect=[httpx.Response(429), ok()])
    with pytest.raises(RateLimitExceeded), agent_run("chat") as run:
        chat("chat", MESSAGES)
    assert route.call_count == 1 and run.requests == 1


def test_cooperative_cancel_and_worker(or_settings):
    with agent_run("chat") as run:
        pass
    with pytest.raises(RunCancelled), bind_run(run.pk, profile="chat", username=run.username):
        pass
    with pytest.raises(RunCancelled), agent_run("chat") as cancelled:
        assert cancel_run(cancelled.pk)
        assert not cancel_run(cancelled.pk)
        record_tool_call()
    assert cancelled.status == "cancelled"
    with pytest.raises(ConfigurationError):
        record_tool_call()
    with pytest.raises(ValueError):
        record_tool_call(-1)
    with pytest.raises(ConfigurationError), agent_run("missing"):
        pass


def test_deadline_and_failure(or_settings, profile):
    profile.max_run_duration = 10
    profile.save()
    with pytest.raises(OpenRouterTimeout), agent_run("chat") as run:
        AgentRun.objects.filter(pk=run.pk).update(deadline=timezone.now() - timedelta(seconds=1))
        chat("chat", MESSAGES)
    assert run.status == "limited"
    with pytest.raises(RuntimeError), agent_run("chat") as run:
        raise RuntimeError("sensitive content")
    assert run.reason == "RuntimeError" and run.status == "failed"


async def test_async_scope(or_settings, profile, respx_mock):
    profile.max_tool_calls = 1
    await profile.asave()
    respx_mock.post(CHAT_URL).mock(return_value=ok())
    async with aagent_run("chat") as run:
        await arecord_tool_call()
        await achat("chat", MESSAGES)
        with pytest.raises(RateLimitExceeded):
            await arecord_tool_call()
    assert run.requests == 1 and run.tool_calls == 1
    with pytest.raises(asyncio.CancelledError):
        async with aagent_run("chat") as run:
            raise asyncio.CancelledError
    assert run.status == "cancelled"
    assert await sync_to_async(run.usage)() == dict(
        attempts=0, cost_usd=0, reserved_usd=0, prompt_tokens=0, completion_tokens=0
    )


async def test_pydantic_tools(or_settings, profile, respx_mock, fallback_model):
    await UsageProfileFallback.objects.acreate(profile=profile, model=fallback_model, order=2)
    route = respx_mock.post(CHAT_URL).mock(
        side_effect=[httpx.Response(200, json=_tool_payload(("test", "ping", "{}"))), ok()]
    )
    agent = Agent(
        OpenRouterProfileModel("chat", preferred_model=fallback_model.model_id),
        capabilities=[run_hooks()],
    )

    @agent.tool_plain
    def ping() -> str:
        return "pong"

    async with aagent_run("chat", harness="pydantic-ai") as run:
        result = await agent.run("ping")
    assert result.output == "ok" and run.tool_calls == 1 and run.requests == 2
    assert json.loads(route.calls[0].request.content)["model"] == fallback_model.model_id


def test_strict_features(or_settings, profile, paid_model, fallback_model, respx_mock):
    profile.required_capabilities = ["tools", "streaming", "vision"]
    profile.min_context_length = 2000
    profile.save()
    with pytest.raises(ModelDisabled):
        chat("chat", MESSAGES)
    fallback_model.context_length = 4000
    fallback_model.modality = "image+text->text"
    fallback_model.verified_capabilities = ["streaming"]
    fallback_model.supported_parameters = ["tools"]
    fallback_model.save()
    UsageProfileFallback.objects.create(profile=profile, model=fallback_model, order=2)
    route = respx_mock.post(CHAT_URL).mock(return_value=ok())
    chat("chat", MESSAGES)
    assert json.loads(route.calls[0].request.content)["model"] == fallback_model.model_id
    profile.required_capabilities = ["unsupported"]
    with pytest.raises(ValidationError):
        profile.clean()


def test_probe(or_settings, profile, respx_mock, paid_model):
    or_settings.streaming_enabled = True
    or_settings.save()
    a = ("call_a", "ping", "{}")
    b = ("call_b", "ping", "{}")
    route = respx_mock.post(CHAT_URL).mock(
        side_effect=[
            ok(),
            httpx.Response(200, json=_tool_payload(a)),
            ok(),
            httpx.Response(200, json=_tool_payload(a, b)),
            ok('{"ok":true}'),
            _sse_response(),
        ]
    )
    assert all(probe_profile(profile).values())
    paid_model.refresh_from_db()
    assert "streaming" in paid_model.verified_capabilities and route.call_count == 6
    profile.required_capabilities = ["streaming"]
    with pytest.raises(ConfigurationError):
        probe_profile(profile)


def test_post_response_token_guard(or_settings, profile, respx_mock):
    profile.max_run_tokens = 14
    profile.save()
    respx_mock.post(CHAT_URL).mock(return_value=ok())
    with pytest.raises(RateLimitExceeded), agent_run("chat") as run:
        chat("chat", MESSAGES)
    assert run.status == "limited"
    assert run.usage()["completion_tokens"] == 5


def test_run_retries_count(or_settings, profile, respx_mock):
    or_settings.max_retries = 1
    or_settings.save()
    route = respx_mock.post(CHAT_URL).mock(side_effect=[httpx.Response(503), ok()])
    with agent_run("chat") as run:
        chat("chat", MESSAGES)
    assert route.call_count == 2 and run.requests == 1
    assert run.usage()["attempts"] == 2 and run.status == "succeeded"


def test_reject_budget_before_http(or_settings, profile, respx_mock):
    profile.max_run_cost_usd = Decimal("2.99")
    profile.save()
    with pytest.raises(BudgetExceeded), agent_run("chat") as run:
        chat("chat", MESSAGES)
    assert not run.attempts.exists() and not respx_mock.calls


def test_missing_tokens_rejected(or_settings, profile, respx_mock):
    from django_openrouter.exceptions import OpenRouterAPIError

    profile.max_run_tokens = 200
    profile.save()
    payload = completion_payload()
    payload["usage"] = {"cost": "0.02"}
    respx_mock.post(CHAT_URL).respond(200, json=payload)
    with pytest.raises(OpenRouterAPIError), agent_run("chat"):
        chat("chat", MESSAGES)

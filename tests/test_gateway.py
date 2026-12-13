import json
from uuid import uuid4

import pytest

from django_openrouter.gateway import GatewayGrant, chat_completions
from django_openrouter.models import AgentRun, RequestLog
from tests.conftest import completion_payload
from tests.test_pydantic_ai import CHAT_URL, _sse_response, _tool_payload

pytestmark = pytest.mark.django_db
BODY = {"model": "chat", "messages": [{"role": "user", "content": "Hello"}]}


@pytest.fixture
def request_view(rf, or_settings):
    def invoke(token="approved", grant=None, **kwargs):
        view = chat_completions(
            lambda key: (grant or GatewayGrant("chat", "worker")) if key == "approved" else None
        )
        req = rf.post(
            "/v1/chat/completions",
            data={**BODY, **kwargs},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {token}",
        )
        return view(req)

    return invoke


def test_credentials(request_view):
    assert request_view(token="").status_code == 401
    assert request_view(token="other").status_code == 401
    assert request_view(grant=GatewayGrant("unknown", "worker")).status_code == 403
    assert request_view(grant=GatewayGrant("chat", "worker", uuid4())).status_code == 409
    assert not RequestLog.objects.exists()


@pytest.mark.parametrize(
    "data",
    [
        {"model": "provider/other"},
        {"models": ["a"]},
        {"stream": "false"},
        {"messages": []},
        {
            "messages": [
                {"role": "user", "content": [{"type": "image_url", "image_url": {"url": "test"}}]}
            ]
        },
        {"tools": [{"type": "web_search"}]},
        {"temperature": 3},
        {"max_tokens": -1},
        {"session_id": "x"},
        {"messages": [{"role": "other", "content": "hello"}]},
        {"provider": {"order": ["a"]}},
    ],
)
def test_invalid(request_view, data):
    assert request_view(**data).status_code == 400
    assert not AgentRun.objects.exists()


def test_chat(request_view, respx_mock, profile):
    profile.max_tokens = 50
    profile.temperature = 0.25
    profile.save()
    route = respx_mock.post(CHAT_URL).respond(200, json=_tool_payload(("test", "a", "{}")))
    response = request_view(max_completion_tokens=999, temperature=1)
    data = json.loads(response.content)
    assert data["choices"][0]["message"]["tool_calls"][0]["id"] == "test"
    sent = json.loads(route.calls[0].request.content)
    assert sent["max_tokens"] == 50 and sent["temperature"] == 0.25
    assert route.calls[0].request.headers["authorization"] == "Bearer sk-test"
    row = RequestLog.objects.get()
    assert row.run.username == "worker" and row.username == "worker"


def test_reused_run(request_view, respx_mock, profile):
    run = AgentRun.objects.create(profile=profile, username="owner")
    grant = GatewayGrant("chat", "owner", run.pk)
    assert request_view(grant=GatewayGrant("chat", "other", run.pk)).status_code == 409
    profile.max_run_requests = 1
    profile.save()
    respx_mock.post(CHAT_URL).respond(200, json=completion_payload())
    assert request_view(grant=grant).status_code == 200
    assert request_view(grant=grant).status_code == 429
    assert run.attempts.count() == 1


def test_stream(request_view, or_settings, respx_mock):
    or_settings.streaming_enabled = True
    or_settings.save()
    respx_mock.post(CHAT_URL).mock(return_value=_sse_response("abcd"))
    response = request_view(stream=True, stream_options={"include_usage": True})
    content = b"".join(response.streaming_content)
    assert content.endswith(b"data: [DONE]\n\n")
    assert b'"content": "ab"' in content and b'"completion_tokens"' in content
    assert AgentRun.objects.get().status == "succeeded"


def test_stream_error(request_view):
    response = request_view(stream=True)
    result = b"".join(response.streaming_content)
    assert b"gateway_error" in result and b"[DONE]" not in result


def test_disconnect_releases_context(request_view, or_settings, respx_mock):
    from django_openrouter import current_run

    or_settings.streaming_enabled = True
    or_settings.save()
    respx_mock.post(CHAT_URL).mock(return_value=_sse_response("abcd"))
    response = request_view(stream=True)
    stream = iter(response.streaming_content)
    next(stream)
    next(stream)
    assert current_run() is None
    response.close()
    assert AgentRun.objects.get().status == "cancelled"
    assert RequestLog.objects.get().status_code == 499


@pytest.mark.django_db(transaction=True)
async def test_asgi_stream(or_settings, respx_mock):
    from asgiref.sync import sync_to_async
    from django.test import AsyncRequestFactory

    or_settings.streaming_enabled = True
    await or_settings.asave()
    respx_mock.post(CHAT_URL).mock(return_value=_sse_response("abcd"))
    view = chat_completions(lambda _: GatewayGrant("chat", "worker"))
    req = AsyncRequestFactory().post(
        "/",
        data={**BODY, "stream": True},
        content_type="application/json",
        headers={"Authorization": "Bearer test"},
    )
    response = await sync_to_async(view)(req)
    assert response.is_async
    frames = [chunk async for chunk in response.streaming_content]
    assert b"[DONE]" in frames[-1]


def test_gateway_reserves_whole_tool_batch(request_view, profile, respx_mock):
    profile.max_tool_calls = 1
    profile.save()
    respx_mock.post(CHAT_URL).respond(200, json=_tool_payload(("1", "a", "{}"), ("2", "b", "{}")))
    assert request_view().status_code == 429
    run = AgentRun.objects.get()
    assert run.status == "limited" and run.tool_calls == 0

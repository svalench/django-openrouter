import json
from decimal import Decimal

import httpx
import pytest

from django_openrouter import EmbeddingResult, aembed, agent_run, chat, embed
from django_openrouter.exceptions import (
    BudgetExceeded,
    ConfigurationError,
    ModelDisabled,
    OpenRouterAPIError,
    OpenRouterTimeout,
)
from django_openrouter.models import OpenRouterModel, RequestLog, UsageProfile
from django_openrouter.sync import sync_openrouter_models

pytestmark = pytest.mark.django_db(transaction=True)
BASE = "https://openrouter.ai/api/v1"
URL = BASE + "/embeddings"
MODEL = "vendor/vector"
DATA = {
    "data": [{"index": 1, "embedding": [3, 4]}, {"index": 0, "embedding": [1, 2]}],
    "usage": {"prompt_tokens": 12},
    "model": MODEL,
}


@pytest.fixture
def vectors(or_settings):
    m = OpenRouterModel.objects.create(
        model_id=MODEL,
        name="vector",
        context_length=1000,
        pricing={"prompt": "0.00001"},
        modality="text->embedding",
    )
    return UsageProfile.objects.create(
        name="vectors",
        kind="embedding",
        model=m,
        max_embedding_inputs=2,
        max_embedding_chars=10,
        embedding_dimensions=2,
    )


def test_batch(vectors, respx_mock):
    route = respx_mock.post(URL).respond(200, json=DATA)
    with agent_run("vectors") as run:
        result = embed("vectors", ["A", "B"])
    assert isinstance(result, EmbeddingResult)
    assert result.vectors == [[1, 2], [3, 4]]
    assert result.cost_usd == Decimal("0.00012")
    assert run.usage()["prompt_tokens"] == 12
    assert json.loads(route.calls[0].request.content) == {
        "model": MODEL,
        "input": ["A", "B"],
        "encoding_format": "float",
        "dimensions": 2,
    }
    with pytest.raises(ConfigurationError):
        embed("chat", "A")
    with pytest.raises(ConfigurationError):
        embed("vectors", "A", dimensions=3)
    with pytest.raises(ConfigurationError):
        embed("vectors", "A", model="wrong")
    with pytest.raises(ConfigurationError):
        chat("vectors", [])
    vectors.kind = "chat"
    vectors.save()
    with pytest.raises(ModelDisabled):
        chat("vectors", [])


@pytest.mark.parametrize("texts", [["A", "B", "C"], " ", "abcdefghijk", [], ["a", 42]])
def test_bad_inputs(vectors, texts):
    with pytest.raises(ConfigurationError):
        embed("vectors", texts)
    assert not RequestLog.objects.exists()


@pytest.mark.parametrize(
    "patch",
    [
        {"data": []},
        {"data": [DATA["data"][0]] * 2},
        {"usage": {}},
        {"model": "mismatch"},
        {"data": [{"index": 0, "embedding": [1]}, DATA["data"][0]]},
        {"data": [{"index": 0, "embedding": ["a", 3]}, DATA["data"][0]]},
    ],
)
def test_bad_response(vectors, respx_mock, patch):
    respx_mock.post(URL).respond(200, json={**DATA, **patch})
    with pytest.raises(OpenRouterAPIError):
        embed("vectors", ["a", "b"])
    assert RequestLog.objects.get().status_code == 0


async def test_async_budget(vectors, respx_mock):
    vectors.budget_usd_per_day = Decimal("0.02")
    await vectors.asave()
    route = respx_mock.post(URL).respond(200, json=DATA)
    result = await aembed("vectors", ["a", "b"])
    assert result.prompt_tokens == 12
    with pytest.raises(BudgetExceeded):
        await aembed("vectors", ["a", "b"])
    assert route.call_count == 1


def test_errors(vectors, respx_mock):
    respx_mock.post(URL).mock(side_effect=[httpx.Response(429), httpx.ReadTimeout("timeout")])
    with pytest.raises(OpenRouterAPIError):
        embed("vectors", "A")
    with pytest.raises(OpenRouterTimeout):
        embed("vectors", "B")
    assert RequestLog.objects.filter(status_code=429).exists()


def test_catalog(or_settings, respx_mock):
    respx_mock.get(BASE + "/models").respond(200, json={"data": [{"id": "chat-one"}]})
    respx_mock.get(URL + "/models").respond(
        200, json={"data": [{"id": MODEL, "pricing": {"prompt": "0.0001"}}]}
    )
    sync_openrouter_models(include_embeddings=True)
    sync_openrouter_models()
    assert OpenRouterModel.objects.get(model_id=MODEL, is_active=True).is_embedding

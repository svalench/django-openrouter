from __future__ import annotations

from decimal import Decimal

import pytest
from django.db import connection
from django.test import override_settings
from django.test.utils import CaptureQueriesContext

from django_openrouter.exceptions import (
    BudgetExceeded,
    ConfigurationError,
    ModelDisabled,
    RateLimitExceeded,
)
from django_openrouter.models import OpenRouterModel, RequestLog, UsageProfile
from django_openrouter.rules import assert_model_allowed, check_limits, reserve_request

pytestmark = pytest.mark.django_db


def _log(profile: UsageProfile, model: OpenRouterModel, cost: str = "0") -> None:
    RequestLog.objects.create(
        profile=profile,
        model=model,
        status_code=200,
        cost_usd=Decimal(cost),
    )


def test_daily_request_limit(profile: UsageProfile, paid_model: OpenRouterModel) -> None:
    profile.max_requests_per_day = 2
    profile.save()
    _log(profile, paid_model)
    _log(profile, paid_model)
    with pytest.raises(RateLimitExceeded, match="Daily request"):
        check_limits(profile)


def test_monthly_request_limit(profile: UsageProfile, paid_model: OpenRouterModel) -> None:
    profile.max_requests_per_month = 1
    profile.save()
    _log(profile, paid_model)
    with pytest.raises(RateLimitExceeded, match="Monthly request"):
        check_limits(profile)


def test_daily_budget(profile: UsageProfile, paid_model: OpenRouterModel) -> None:
    profile.budget_usd_per_day = Decimal("1.00")
    profile.save()
    _log(profile, paid_model, "1.00")
    with pytest.raises(BudgetExceeded, match="Daily budget"):
        check_limits(profile)


def test_monthly_budget(profile: UsageProfile, paid_model: OpenRouterModel) -> None:
    profile.budget_usd_per_month = Decimal("5.00")
    profile.save()
    _log(profile, paid_model, "5.00")
    with pytest.raises(BudgetExceeded, match="Monthly budget"):
        check_limits(profile)


def test_no_limits_pass(profile: UsageProfile) -> None:
    check_limits(profile)


@override_settings(OPENROUTER={"LOG_BACKENDS": []})
def test_limits_require_database_backend(profile: UsageProfile) -> None:
    profile.max_requests_per_day = 1
    profile.save()
    with pytest.raises(ConfigurationError, match="DatabaseBackend is required"):
        check_limits(profile)


def test_budget_reservation_blocks_second_in_flight_request(
    profile: UsageProfile, paid_model: OpenRouterModel
) -> None:
    profile.budget_usd_per_day = Decimal("4.00")
    profile.save()
    reservation = reserve_request(profile, paid_model)
    assert reservation is not None
    assert reservation.cost_usd == Decimal("3.0000000000")
    with pytest.raises(BudgetExceeded, match="conservative reservation"):
        reserve_request(profile, paid_model)
    reservation.cost_usd = Decimal("0.01")
    reservation.status_code = 200
    reservation.save(update_fields=["cost_usd", "status_code"])
    assert reserve_request(profile, paid_model) is not None


def test_request_limit_reserves_slot_before_http(
    profile: UsageProfile, paid_model: OpenRouterModel
) -> None:
    profile.max_requests_per_day = 1
    profile.save()
    assert reserve_request(profile, paid_model) is not None
    with pytest.raises(RateLimitExceeded):
        reserve_request(profile, paid_model)


def test_budget_rejects_unbounded_extra_pricing(
    profile: UsageProfile, paid_model: OpenRouterModel
) -> None:
    profile.budget_usd_per_day = Decimal("10")
    profile.save()
    paid_model.pricing = {**paid_model.pricing, "audio": "0.01"}
    paid_model.save(update_fields=["pricing"])
    with pytest.raises(ConfigurationError, match="unbounded charges: audio"):
        reserve_request(profile, paid_model)


@pytest.mark.parametrize("modality", ["", "text->image", "text->text+image"])
def test_budget_rejects_non_text_output(
    profile: UsageProfile, paid_model: OpenRouterModel, modality: str
) -> None:
    profile.budget_usd_per_day = Decimal("10")
    profile.save(update_fields=["budget_usd_per_day"])
    paid_model.modality = modality
    paid_model.save(update_fields=["modality"])
    with pytest.raises(ConfigurationError, match="text output"):
        reserve_request(profile, paid_model)
    assert RequestLog.objects.count() == 0


def test_budget_supports_multimodal_cache_and_web_search(
    profile: UsageProfile, paid_model: OpenRouterModel
) -> None:
    profile.budget_usd_per_day = Decimal("100")
    profile.save(update_fields=["budget_usd_per_day"])
    paid_model.modality = "text+image->text"
    paid_model.pricing = {
        **paid_model.pricing,
        "input_cache_write": "0.00002",
        "input_cache_read": "0.0000003",
        "web_search": "0.01",
        "image": "0.5",
        "discount": 0.1,
    }
    paid_model.save(update_fields=["modality", "pricing"])
    reservation = reserve_request(profile, paid_model, image_count=2)
    assert reservation is not None
    # 0.00002 × 200000 + web_search 0.01 + 2 картинки × 0.5
    assert reservation.cost_usd == Decimal("5.01")


def test_failed_attempts_do_not_consume_request_limit(
    profile: UsageProfile, paid_model: OpenRouterModel
) -> None:
    profile.max_requests_per_day = 1
    profile.save()
    for status in (429, 500, 502):
        RequestLog.objects.create(profile=profile, model=paid_model, status_code=status)
    assert reserve_request(profile, paid_model) is not None
    with pytest.raises(RateLimitExceeded):
        reserve_request(profile, paid_model)


def test_disabled_profile(profile: UsageProfile) -> None:
    profile.is_active = False
    profile.save()
    with pytest.raises(ModelDisabled, match="disabled"):
        check_limits(profile)


def test_disabled_primary_does_not_block_limits(
    profile: UsageProfile, paid_model: OpenRouterModel
) -> None:
    paid_model.is_active = False
    paid_model.save()
    profile.refresh_from_db()
    check_limits(profile)


def test_only_free_models(
    profile: UsageProfile, paid_model: OpenRouterModel, free_model: OpenRouterModel
) -> None:
    profile.only_free_models = True
    profile.model = free_model
    profile.save()
    assert_model_allowed(profile, free_model)
    with pytest.raises(ModelDisabled, match="only free"):
        assert_model_allowed(profile, paid_model)


def test_assert_inactive_model(profile: UsageProfile, paid_model: OpenRouterModel) -> None:
    paid_model.is_active = False
    paid_model.save()
    with pytest.raises(ModelDisabled, match="disabled"):
        assert_model_allowed(profile, paid_model)


@pytest.mark.parametrize("with_model", [False, True])
@pytest.mark.parametrize("with_limits", [False, True])
def test_limit_check_locks_profile_without_model_join(
    profile: UsageProfile, with_model: bool, with_limits: bool
) -> None:
    if not with_model:
        profile.model = None
    if with_limits:
        profile.max_requests_per_day = 2
    profile.save()

    with CaptureQueriesContext(connection) as queries:
        check_limits(profile)

    profile_reads = [
        query["sql"]
        for query in queries
        if query["sql"].startswith("SELECT")
        and 'FROM "django_openrouter_usageprofile"' in query["sql"]
    ]
    assert profile_reads
    assert all("JOIN" not in sql for sql in profile_reads)
    if connection.features.has_select_for_update:
        assert all("FOR UPDATE" in sql for sql in profile_reads)


@pytest.mark.django_db(transaction=True)
@pytest.mark.skipif(connection.vendor != "postgresql", reason="Requires PostgreSQL row locks")
def test_concurrent_run_reservations(profile: UsageProfile, paid_model: OpenRouterModel) -> None:
    from concurrent.futures import ThreadPoolExecutor
    from threading import Barrier

    from django_openrouter.models import AgentRun
    from django_openrouter.runs import bind_run

    profile.max_run_cost_usd = Decimal("3.0000000000")
    profile.save()
    run = AgentRun.objects.create(profile=profile, username="owner")
    ready = Barrier(2, timeout=10)

    def attempt() -> bool:
        try:
            with bind_run(run.pk, profile=profile.name, username="owner"):
                ready.wait()
                reserve_request(profile, paid_model)
                return True
        except BudgetExceeded:
            return False
        finally:
            connection.close()

    with ThreadPoolExecutor(max_workers=2) as pool:
        futures = [pool.submit(attempt) for _ in range(2)]
        assert sorted(f.result(timeout=15) for f in futures) == [False, True]
    assert run.usage()["reserved_usd"] == 3
    assert run.attempts.count() == 1

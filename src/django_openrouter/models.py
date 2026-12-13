"""Модели каталога OpenRouter, профилей использования и логов."""

from __future__ import annotations

import uuid
from collections.abc import Sequence
from dataclasses import dataclass
from datetime import datetime
from decimal import Decimal
from typing import Any, Literal

from django.core.exceptions import ValidationError
from django.core.validators import MinValueValidator
from django.db import models, transaction
from django.db.models import Avg, Count, Q, Sum, Value
from django.db.models.functions import Coalesce
from django.utils import timezone
from django.utils.translation import gettext_lazy as _

from django_openrouter.fields import EncryptedTextField

Period = Literal["day", "month"]


class ProfileKind(models.TextChoices):
    """Provider endpoint selected by the profile."""

    EMBEDDING = "embedding", _("Embedding")
    CHAT = "chat", _("Chat")
    TRANSCRIPTION = "transcription", _("Transcription")


# Клиент закрыл стрим до конца ответа (nginx-конвенция).
CLIENT_CLOSED_STATUS = 499
# Резерв создан, попытка ещё в полёте.
RESERVATION_PENDING_MESSAGE = "Reservation pending completion"
# Ответ получен без usage: резерв оставляем, чистка зависших его не трогает.
RESERVATION_USAGE_MISSING_MESSAGE = "Usage missing; reservation kept"
RESERVATION_RELEASED_MESSAGE = "Stale reservation released"


def _decimal_from_pricing(value: object) -> Decimal:
    if value is None or value == "":
        return Decimal("0")
    return Decimal(str(value))


def _as_decimal(value: object) -> Decimal:
    if isinstance(value, Decimal):
        return value
    return Decimal(str(value or 0))


@dataclass(frozen=True)
class UsageStats:
    """Агрегат расхода профиля за календарный день или месяц."""

    request_count: int
    total_cost: Decimal
    period: Period
    since: datetime


class OpenRouterModel(models.Model):
    """Модель из каталога OpenRouter (GET /api/v1/models)."""

    model_id = models.CharField(
        max_length=255,
        unique=True,
        help_text=_("OpenRouter model id, e.g. anthropic/claude-3.5-sonnet"),
    )
    name = models.CharField(max_length=255)
    context_length = models.PositiveIntegerField(null=True, blank=True)
    pricing = models.JSONField(
        default=dict,
        blank=True,
        help_text=_("Per-token prices: prompt, completion, optional request/image."),
    )
    verified_capabilities = models.JSONField(default=list, blank=True)
    supported_parameters = models.JSONField(default=list, blank=True)
    modality = models.CharField(max_length=64, blank=True)
    output_modalities = models.JSONField(
        default=list,
        blank=True,
        help_text=_(
            "Output modalities from the catalog, e.g. text or transcription. "
            "Transcription models come from /models?output_modalities=transcription."
        ),
    )
    prompt_price = models.DecimalField(
        max_digits=20,
        decimal_places=12,
        null=True,
        blank=True,
        help_text=_("Prompt price per token from the catalog, for admin sorting."),
    )
    completion_price = models.DecimalField(
        max_digits=20,
        decimal_places=12,
        null=True,
        blank=True,
        help_text=_("Completion price per token from the catalog, for admin sorting."),
    )
    latency_ms = models.FloatField(
        null=True,
        blank=True,
        help_text=_("p50 TTFT for the best endpoint, in milliseconds."),
    )
    throughput = models.FloatField(
        null=True,
        blank=True,
        help_text=_("p50 throughput (tok/s) for the best endpoint — load."),
    )
    parameter_count = models.PositiveBigIntegerField(
        null=True,
        blank=True,
        help_text=_("Approximate parameter count (70B → 70000000000), for sorting."),
    )
    parameter_label = models.CharField(
        max_length=32,
        blank=True,
        default="",
        help_text=_("Display size with unit, e.g. 70B, 340M, 8x7B."),
    )
    is_active = models.BooleanField(default=True)
    last_synced_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ["model_id"]
        verbose_name = _("OpenRouter model")
        verbose_name_plural = _("OpenRouter models")

    def __str__(self) -> str:
        return self.model_id

    @property
    def is_embedding(self) -> bool:
        return "embedding" in (self.modality or "") or "embedding" in (
            self.output_modalities or []
        )

    @property
    def is_transcription(self) -> bool:
        """True для моделей речи-в-текст (modality или output_modalities)."""
        outputs = self.output_modalities if isinstance(self.output_modalities, list) else []
        if any(str(item) == "transcription" for item in outputs):
            return True
        return "transcription" in (self.modality or "")

    @property
    def is_free(self) -> bool:
        """True, если prompt/completion/request в каталоге равны нулю."""
        pricing = self.pricing or {}
        return (
            _decimal_from_pricing(pricing.get("prompt")) == 0
            and _decimal_from_pricing(pricing.get("completion")) == 0
            and _decimal_from_pricing(pricing.get("request")) == 0
        )


class UsageProfile(models.Model):
    """Профиль использования: модель + лимиты + fallback-цепочка."""

    name = models.SlugField(
        max_length=64,
        unique=True,
        help_text=_("Stable slug used in code, e.g. chat, translation, dictation."),
    )
    kind = models.CharField(
        max_length=32,
        choices=ProfileKind.choices,
        default=ProfileKind.CHAT,
        help_text=_(
            "Chat profiles call /chat/completions. "
            "Transcription profiles call /audio/transcriptions "
            "and only accept transcription models."
        ),
    )
    language = models.CharField(
        max_length=16,
        blank=True,
        default="",
        help_text=_(
            "ISO-639-1 hint for transcription (en, ru). Blank = auto-detect. Ignored for chat."
        ),
    )
    max_audio_bytes = models.PositiveIntegerField(
        null=True,
        blank=True,
        help_text=_("Max transcription upload size in bytes. Blank = 25 MiB. Ignored for chat."),
    )
    max_audio_seconds = models.PositiveIntegerField(
        null=True,
        blank=True,
        help_text=_(
            "Worst-case audio length used to reserve budget for duration-priced "
            "transcription models (Whisper and similar, context length 0). Ignored for chat."
        ),
    )
    model = models.ForeignKey(
        OpenRouterModel,
        on_delete=models.PROTECT,
        related_name="profiles",
        null=True,
        blank=True,
        help_text=_("First model in the chain (synced from the list)."),
    )
    fallback_models = models.ManyToManyField(
        OpenRouterModel,
        through="UsageProfileFallback",
        related_name="fallback_profiles",
        blank=True,
    )
    max_tokens = models.PositiveIntegerField(null=True, blank=True)
    temperature = models.FloatField(null=True, blank=True)
    request_timeout = models.PositiveIntegerField(
        null=True,
        blank=True,
        validators=[MinValueValidator(1)],
        help_text=_(
            "Idle timeout between bytes for this profile only, in seconds. "
            "Blank uses the global request timeout. "
            "A streaming profile can wait longer without changing other profiles."
        ),
    )
    total_timeout = models.PositiveIntegerField(
        null=True,
        blank=True,
        validators=[MinValueValidator(1)],
        help_text=_(
            "Wall-clock deadline for one chat or stream call, in seconds. "
            "Blank uses the global total timeout, or no deadline if that is also blank."
        ),
    )
    max_run_requests = models.PositiveIntegerField(null=True, blank=True)
    max_run_attempts = models.PositiveIntegerField(null=True, blank=True)
    max_run_tokens = models.PositiveIntegerField(null=True, blank=True)
    max_run_duration = models.PositiveIntegerField(
        null=True, blank=True, validators=[MinValueValidator(1)]
    )
    max_run_cost_usd = models.DecimalField(
        max_digits=16,
        decimal_places=10,
        null=True,
        blank=True,
        validators=[MinValueValidator(Decimal("0"))],
    )
    max_tool_calls = models.PositiveIntegerField(null=True, blank=True)
    required_capabilities = models.JSONField(
        default=list,
        blank=True,
        help_text=_('List of required features, e.g. ["tools", "streaming"].'),
    )
    min_context_length = models.PositiveIntegerField(null=True, blank=True)
    max_embedding_inputs = models.PositiveIntegerField(null=True, blank=True)
    max_embedding_chars = models.PositiveIntegerField(null=True, blank=True)
    embedding_dimensions = models.PositiveIntegerField(
        null=True, blank=True, validators=[MinValueValidator(1)]
    )
    max_requests_per_day = models.PositiveIntegerField(null=True, blank=True)
    max_requests_per_month = models.PositiveIntegerField(null=True, blank=True)
    budget_usd_per_day = models.DecimalField(
        max_digits=12,
        decimal_places=6,
        null=True,
        blank=True,
    )
    budget_usd_per_month = models.DecimalField(
        max_digits=12,
        decimal_places=6,
        null=True,
        blank=True,
    )
    only_free_models = models.BooleanField(
        default=False,
        help_text=_("If enabled, only models with zero catalog price may be used."),
    )
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ["name"]
        verbose_name = _("Usage profile")
        verbose_name_plural = _("Usage profiles")

    def __str__(self) -> str:
        return self.name

    def clean(self) -> None:
        super().clean()
        from django_openrouter.capabilities import validate_features

        validate_features(self.required_capabilities)
        if self.language:
            normalized = self.language.strip().lower()
            if len(normalized) != 2 or not normalized.isalpha():
                raise ValidationError(
                    {"language": _("Language must be an ISO-639-1 code, for example en.")}
                )
            self.language = normalized
        if self.kind == ProfileKind.TRANSCRIPTION:
            if self.temperature is not None and not 0 <= self.temperature <= 1:
                raise ValidationError(
                    {"temperature": _("Transcription temperature must be between 0 and 1.")}
                )
        elif self.temperature is not None and not 0 <= self.temperature <= 2:
            raise ValidationError({"temperature": _("Temperature must be between 0 and 2.")})
        if self.model_id:
            primary = self.model
            if primary is None:
                return
            if not primary.is_active:
                raise ValidationError({"model": _("Primary model must be active.")})
            if self.only_free_models and not primary.is_free:
                raise ValidationError(
                    {"model": _("only_free_models requires a free primary model.")}
                )

    def get_usage(self, period: Period) -> UsageStats:
        """
        Суммирует RequestLog за текущий день или месяц.

        select_for_update вешается на строку профиля (mutex), а не на логи:
        иначе при росте таблицы блокировки взорвутся. Вызов безопасен как
        внутри transaction.atomic(), так и снаружи (обёртка создаётся сама).
        """
        if period not in ("day", "month"):
            raise ValueError("period must be 'day' or 'month'")
        if transaction.get_connection().in_atomic_block:
            type(self).objects.select_for_update().filter(pk=self.pk).get()
            day, month = self.usage_summary()
        else:
            with transaction.atomic():
                type(self).objects.select_for_update().filter(pk=self.pk).get()
                day, month = self.usage_summary()
        return day if period == "day" else month

    def usage_summary(self) -> tuple[UsageStats, UsageStats]:
        """
        Расход за день и месяц одним запросом, без блокировки.

        Стоимость — по всем строкам RequestLog, включая резервы в полёте
        (status_code=0), иначе параллельные запросы проскочат лимит.
        В счётчик запросов не входят попытки с HTTP-ошибкой (retry 429/5xx
        не должен съедать лимит), кроме 499 — оборванный стрим оплачен.
        """
        day_start = _period_start("day")
        month_start = _period_start("month")
        is_today = Q(created_at__gte=day_start)
        is_counted = ~Q(status_code__gte=400) | Q(status_code=CLIENT_CLOSED_STATUS)
        decimal_field = models.DecimalField(max_digits=16, decimal_places=10)
        zero = Value(Decimal("0"))
        aggregated = RequestLog.objects.filter(
            profile_id=self.pk, created_at__gte=month_start
        ).aggregate(
            day_count=Count("id", filter=is_today & is_counted),
            month_count=Count("id", filter=is_counted),
            day_cost=Coalesce(Sum("cost_usd", filter=is_today), zero, output_field=decimal_field),
            month_cost=Coalesce(Sum("cost_usd"), zero, output_field=decimal_field),
        )
        return (
            UsageStats(
                request_count=int(aggregated["day_count"] or 0),
                total_cost=_as_decimal(aggregated["day_cost"]),
                period="day",
                since=day_start,
            ),
            UsageStats(
                request_count=int(aggregated["month_count"] or 0),
                total_cost=_as_decimal(aggregated["month_cost"]),
                period="month",
                since=month_start,
            ),
        )

    def ordered_models(self) -> list[OpenRouterModel]:
        """Полная цепочка моделей: приоритет по order, затем id."""
        links = self.fallback_links.select_related("model").order_by("order", "id")
        chain = [link.model for link in links if link.model_id]
        if chain:
            return chain
        if self.model_id:
            primary = self.model
            if primary is not None:
                return [primary]
        return []

    def ordered_fallback_models(self) -> list[OpenRouterModel]:
        """Модели цепочки после первой (совместимость со старым API)."""
        return self.ordered_models()[1:]

    def sync_primary_from_chain(self) -> None:
        """Пишет FK model из первой модели цепочки."""
        cache = getattr(self, "_prefetched_objects_cache", None)
        if isinstance(cache, dict):
            cache.pop("fallback_links", None)
        chain = self.ordered_models()
        first = chain[0] if chain else None
        first_id = first.pk if first is not None else None
        if self.model_id == first_id:
            return
        self.model = first
        self.save(update_fields=["model"])


class UsageProfileFallback(models.Model):
    """Through-модель: упорядоченный fallback UsageProfile → OpenRouterModel."""

    profile = models.ForeignKey(
        UsageProfile,
        on_delete=models.CASCADE,
        related_name="fallback_links",
    )
    model = models.ForeignKey(
        OpenRouterModel,
        on_delete=models.CASCADE,
        related_name="fallback_usages",
        limit_choices_to={"is_active": True},
    )
    order = models.PositiveIntegerField(default=0)

    class Meta:
        ordering = ["order", "id"]
        constraints = [
            models.UniqueConstraint(
                fields=["profile", "model"],
                name="django_openrouter_fallback_unique",
            ),
        ]
        verbose_name = _("Profile model")
        verbose_name_plural = _("Profile models")

    def __str__(self) -> str:
        return f"{self.profile_id} → {self.model_id} ({self.order})"

    def clean(self) -> None:
        super().clean()
        if not self.model_id:
            return
        if not self.model.is_active:
            raise ValidationError({"model": _("Fallback model must be active.")})
        if self.profile_id and self.profile.only_free_models and not self.model.is_free:
            raise ValidationError(
                {"model": _("only_free_models allows only free fallback models.")}
            )
        if self.profile_id and not _model_matches_profile_kind(self.profile, self.model):
            raise ValidationError(
                {
                    "model": _("Model %(model_id)r does not match profile kind %(kind)r.")
                    % {"model_id": self.model.model_id, "kind": self.profile.kind}
                }
            )


class OpenRouterSettings(models.Model):
    """Singleton-настройки интеграции. Всегда одна строка с pk=1."""

    api_key = EncryptedTextField(
        blank=True,
        default="",
        help_text=_("Leave empty to use OPENROUTER_API_KEY / settings.OPENROUTER['API_KEY']."),
    )
    base_url = models.URLField(default="https://openrouter.ai/api/v1")
    default_profile = models.ForeignKey(
        UsageProfile,
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="+",
        limit_choices_to={"kind": ProfileKind.CHAT},
        help_text=_("Used by chat() when no profile name is passed."),
    )
    default_transcription_profile = models.ForeignKey(
        UsageProfile,
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="+",
        limit_choices_to={"kind": ProfileKind.TRANSCRIPTION},
        help_text=_("Used by transcribe() when no profile name is passed."),
    )
    request_timeout = models.PositiveIntegerField(
        default=60,
        validators=[MinValueValidator(1)],
        help_text=_(
            "Idle timeout between bytes, in seconds. "
            "A stream that keeps sending data is not stopped by this value; "
            "set total timeout for a wall-clock deadline."
        ),
    )
    total_timeout = models.PositiveIntegerField(
        null=True,
        blank=True,
        validators=[MinValueValidator(1)],
        help_text=_(
            "Optional wall-clock deadline in seconds for one chat or stream call. "
            "Blank means no overall deadline. Does not change the idle timeout."
        ),
    )
    max_retries = models.PositiveIntegerField(
        default=2,
        help_text=_("Retries per model on transport / 5xx errors before fallback."),
    )
    streaming_enabled = models.BooleanField(
        default=False,
        help_text=_("Allow SSE streaming via stream()/astream() and chat(stream=True)."),
    )
    max_parallel_requests = models.PositiveIntegerField(
        default=10,
        help_text=_("Max concurrent HTTP requests to OpenRouter in this process. 0 = unlimited."),
    )
    enabled = models.BooleanField(
        default=True,
        help_text=_("Global kill switch. When off, every chat() call fails."),
    )

    class Meta:
        verbose_name = _("OpenRouter settings")
        verbose_name_plural = _("OpenRouter settings")

    def __str__(self) -> str:
        return str(_("OpenRouter settings"))

    def save(self, *args: Any, **kwargs: Any) -> None:
        self.pk = 1
        super().save(*args, **kwargs)

    def delete(self, *args: Any, **kwargs: Any) -> tuple[int, dict[str, int]]:
        # Singleton нельзя удалить.
        return 0, {}

    @classmethod
    def load(cls) -> OpenRouterSettings:
        """Возвращает единственную строку настроек, создавая её при необходимости."""
        obj, _created = cls.objects.get_or_create(pk=1)
        return obj

    def clean(self) -> None:
        super().clean()
        if self.default_profile_id:
            profile = self.default_profile
            if profile is not None and profile.kind != ProfileKind.CHAT:
                raise ValidationError(
                    {"default_profile": _("Default profile must be a chat profile.")}
                )
        if self.default_transcription_profile_id:
            profile = self.default_transcription_profile
            if profile is not None and profile.kind != ProfileKind.TRANSCRIPTION:
                raise ValidationError(
                    {
                        "default_transcription_profile": _(
                            "Default transcription profile must be a transcription profile."
                        )
                    }
                )


class AgentRun(models.Model):
    """One user task. RequestLog rows are the source of truth for all attempts."""

    class Status(models.TextChoices):
        RUNNING = "running", _("Running")
        SUCCEEDED = "succeeded", _("Succeeded")
        FAILED = "failed", _("Failed")
        CANCELLED = "cancelled", _("Cancelled")
        LIMITED = "limited", _("Limited")

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    profile = models.ForeignKey(UsageProfile, null=True, on_delete=models.SET_NULL)
    session_id = models.CharField(max_length=255, blank=True, db_index=True)
    username = models.CharField(max_length=150)
    feature = models.CharField(max_length=100, blank=True)
    harness = models.CharField(max_length=100, blank=True)
    status = models.CharField(max_length=16, choices=Status.choices, default=Status.RUNNING)
    reason = models.CharField(max_length=100, blank=True)
    started_at = models.DateTimeField(default=timezone.now)
    finished_at = models.DateTimeField(null=True, blank=True)
    deadline = models.DateTimeField(null=True, blank=True)
    requests = models.PositiveIntegerField(default=0)
    tool_calls = models.PositiveIntegerField(default=0)

    class Meta:
        ordering = ["-started_at"]

    def __str__(self) -> str:
        return f"{self.feature or self.harness or 'Run'} {self.pk}"

    def usage(self) -> dict[str, Any]:
        return RequestLog.objects.filter(run=self).aggregate(
            attempts=Count("pk"),
            prompt_tokens=Sum("prompt_tokens", default=0),
            completion_tokens=Sum("completion_tokens", default=0),
            reserved_usd=Sum("cost_usd", filter=~Q(status_code=200), default=0),
            cost_usd=Sum("cost_usd", filter=Q(status_code=200), default=0),
        )


class RequestLog(models.Model):
    """Лог каждого HTTP-вызова (включая неуспешные попытки и fallback)."""

    run = models.ForeignKey(
        AgentRun, null=True, blank=True, on_delete=models.SET_NULL, related_name="attempts"
    )

    profile = models.ForeignKey(
        UsageProfile,
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="request_logs",
    )
    model = models.ForeignKey(
        OpenRouterModel,
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="request_logs",
    )
    status_code = models.PositiveIntegerField()
    error_message = models.TextField(null=True, blank=True)  # noqa: DJ001
    prompt_tokens = models.PositiveIntegerField(default=0)
    completion_tokens = models.PositiveIntegerField(default=0)
    cost_usd = models.DecimalField(max_digits=16, decimal_places=10, default=Decimal("0"))
    latency_ms = models.PositiveIntegerField(default=0)
    username = models.CharField(
        max_length=150,
        default="anonymous",
        db_index=True,
        help_text=_("Authenticated user's username, or 'anonymous'."),
    )
    trace_id = models.CharField(  # noqa: DJ001
        max_length=64,
        null=True,
        blank=True,
        db_index=True,
        verbose_name=_("Trace id"),
        help_text=_(
            "Groups retries and fallbacks of one call. "
            "The OpenTelemetry trace id when tracing is enabled, otherwise a generated id."
        ),
    )
    session_id = models.CharField(  # noqa: DJ001
        max_length=255,
        null=True,
        blank=True,
        db_index=True,
        verbose_name=_("Session id"),
        help_text=_("Caller session. Filter the log to see every call in the session."),
    )
    metadata = models.JSONField(
        null=True,
        blank=True,
        verbose_name=_("Metadata"),
        help_text=_("Caller JSON object stored with the call. It is not used for limits."),
    )
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)

    class Meta:
        ordering = ["-created_at"]
        verbose_name = _("Request log")
        verbose_name_plural = _("Request logs")
        indexes = [
            # (profile, created_at) — лимиты профиля и фильтр дашборда по профилю.
            models.Index(fields=["profile", "created_at"], name="or_log_profile_created"),
            # (model, created_at) — фильтр дашборда по модели плюс окно created_at.
            models.Index(fields=["model", "created_at"], name="or_log_model_created"),
        ]
        permissions = [
            ("view_usage_logs", _("Can view usage logs")),
        ]

    def __str__(self) -> str:
        return f"{self.status_code} @ {self.created_at}"


@dataclass(frozen=True)
class ProfileUsageTotals:
    """All-time агрегаты RequestLog по одному профилю (для changelist)."""

    request_count: int
    avg_latency_ms: float
    total_latency_ms: int
    avg_cost_usd: Decimal
    total_cost_usd: Decimal


def usage_totals_by_profile(profile_ids: Sequence[int]) -> dict[int, ProfileUsageTotals]:
    """Один GROUP BY profile_id по переданным PK. Пустой список — без запроса."""
    if not profile_ids:
        return {}
    rows = (
        RequestLog.objects.filter(profile_id__in=list(profile_ids))
        .values("profile_id")
        .annotate(
            request_count=Count("id"),
            avg_latency_ms=Avg("latency_ms"),
            total_latency_ms=Sum("latency_ms"),
            avg_cost_usd=Avg("cost_usd"),
            total_cost_usd=Sum("cost_usd"),
        )
    )
    result: dict[int, ProfileUsageTotals] = {}
    for row in rows:
        pk = row["profile_id"]
        if pk is None:
            continue
        result[int(pk)] = ProfileUsageTotals(
            request_count=int(row["request_count"] or 0),
            avg_latency_ms=float(row["avg_latency_ms"] or 0),
            total_latency_ms=int(row["total_latency_ms"] or 0),
            avg_cost_usd=_as_decimal(row["avg_cost_usd"]),
            total_cost_usd=_as_decimal(row["total_cost_usd"]),
        )
    return result


def _model_matches_profile_kind(profile: UsageProfile, model: OpenRouterModel) -> bool:
    """Чат-профиль не принимает STT-модели, и наоборот."""
    if profile.kind == ProfileKind.TRANSCRIPTION:
        return model.is_transcription
    if profile.kind == ProfileKind.EMBEDDING:
        return model.is_embedding
    return not model.is_transcription and not model.is_embedding


def transcription_model_q() -> Q:
    """Фильтр каталога: модели речи-в-текст.

    Сравнение по modality, а не по JSON contains: SQLite его не поддерживает.
    Синк дописывает «transcription» в modality, если оно есть только в output_modalities.
    """
    return Q(modality__contains="transcription")


def _period_start(period: Period) -> datetime:
    """Начало текущего календарного дня/месяца в активном TIME_ZONE."""
    now = timezone.now()
    local = timezone.localtime(now) if timezone.is_aware(now) else now
    if period == "day":
        start = local.replace(hour=0, minute=0, second=0, microsecond=0)
    else:
        start = local.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
    if timezone.is_aware(now) and timezone.is_naive(start):
        return timezone.make_aware(start, timezone.get_current_timezone())
    return start

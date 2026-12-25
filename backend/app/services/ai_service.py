from __future__ import annotations
from dataclasses import dataclass
from app.config import Settings
from app.core.exceptions import (
    NotFoundError,
    ServiceUnavailableError,
    ValidationError,
)
from app.core.logging import get_logger
from app.core.telemetry import TelemetryCollector
from app.providers.ai.base import AIProvider
from app.providers.ai.groq import GroqProvider
from app.providers.ai.mock import MockAIProvider
from app.schemas.ai import (
    AIOperationInfo,
    AIOperationListResponse,
    AIOperationRequest,
    AIOperationResponse,
    AIUsageMetadata,
)
from app.services.usage_service import UsageService

logger = get_logger("bop.ai")


@dataclass(frozen=True)
class _OperationSpec:
    operation: str
    name: str
    description: str
    quota_units: int
    supported_options: dict[str, str]


_ALLOWLISTED_OPERATIONS: dict[str, _OperationSpec] = {
    "summarize": _OperationSpec(
        operation="summarize",
        name="Summarize",
        description="Condense text into a concise summary.",
        quota_units=2,
        supported_options={"style": "concise | bullets | executive"},
    ),
    "translate": _OperationSpec(
        operation="translate",
        name="Translate",
        description="Translate text into a target language.",
        quota_units=2,
        supported_options={"target_language": "Target language name (e.g. Spanish, French)"},
    ),
    "rewrite": _OperationSpec(
        operation="rewrite",
        name="Rewrite",
        description="Rephrase text for clarity or a target tone.",
        quota_units=2,
        supported_options={"tone": "clear | professional | casual | concise"},
    ),
    "grammar": _OperationSpec(
        operation="grammar",
        name="Grammar Assistant",
        description="Fix grammar, punctuation, and spelling issues.",
        quota_units=1,
        supported_options={},
    ),
    "explain-code": _OperationSpec(
        operation="explain-code",
        name="Code Explainer",
        description="Explain a code snippet in plain language.",
        quota_units=2,
        supported_options={"language": "Optional programming language hint"},
    ),
    "extract": _OperationSpec(
        operation="extract",
        name="Text Extractor",
        description="Extract structured facts or key points from text.",
        quota_units=2,
        supported_options={"focus": "Optional topic or entity focus"},
    ),
    "email-writer": _OperationSpec(
        operation="email-writer",
        name="Email Writer",
        description="Draft an email from brief notes.",
        quota_units=2,
        supported_options={"tone": "professional | friendly | direct"},
    ),
    "title-generator": _OperationSpec(
        operation="title-generator",
        name="Title Generator",
        description="Suggest concise titles for content.",
        quota_units=1,
        supported_options={},
    ),
    "study-notes": _OperationSpec(
        operation="study-notes",
        name="Lecture & Study Notes Generator",
        description="Turn readings or lecture transcripts into structured study notes.",
        quota_units=2,
        supported_options={"format": "bullets | cornell | outline"},
    ),
    "quiz-generator": _OperationSpec(
        operation="quiz-generator",
        name="Practice Quiz Generator",
        description="Generate practice multiple-choice and short-answer questions from notes.",
        quota_units=2,
        supported_options={"difficulty": "easy | medium | exam"},
    ),
    "eli5": _OperationSpec(
        operation="eli5",
        name="ELI5 Concept Explainer",
        description="Break down complex academic or technical concepts simply with analogies.",
        quota_units=1,
        supported_options={},
    ),
    "outline-generator": _OperationSpec(
        operation="outline-generator",
        name="Essay & Report Outline Generator",
        description="Create structured outlines for essays, research papers, or presentations.",
        quota_units=2,
        supported_options={"style": "academic | presentation | blog"},
    ),
}


def build_ai_provider(settings: Settings) -> AIProvider | None:
    if not settings.ai_enabled or settings.ai_provider == "disabled":
        return None
    if settings.ai_provider == "groq":
        return GroqProvider(
            api_key=settings.groq_api_key.get_secret_value(),
            base_url=settings.groq_base_url,
            model=settings.groq_model,
            timeout_seconds=settings.ai_timeout_seconds,
            max_retries=settings.ai_max_retries,
        )
    return MockAIProvider()


class AIService:
    def __init__(
        self,
        *,
        settings: Settings,
        usage: UsageService,
        telemetry: TelemetryCollector,
        provider: AIProvider | None = None,
    ) -> None:
        self._settings = settings
        self._usage = usage
        self._telemetry = telemetry
        self._provider = provider if provider is not None else build_ai_provider(settings)

    @property
    def provider_name(self) -> str:
        return self._provider.name if self._provider else "disabled"

    def _privacy_disclosure(self) -> str:
        if self._provider is None:
            return "AI features are currently disabled on this instance."
        if self._provider.name == "mock":
            return "Processed locally by the deterministic development mock adapter (no external API calls)."
        return (
            f"Your submitted text is sent via the BOP server to the configured "
            f"third-party AI provider ({self._provider.name}) and is not stored by BOP."
        )

    def list_operations(self) -> AIOperationListResponse:
        disclosure = self._privacy_disclosure()
        items = [
            AIOperationInfo(
                operation=spec.operation,
                name=spec.name,
                description=spec.description,
                max_input_chars=self._settings.ai_max_input_chars,
                quota_units=spec.quota_units,
                privacy_disclosure=disclosure,
                supported_options=spec.supported_options,
            )
            for spec in _ALLOWLISTED_OPERATIONS.values()
        ]
        return AIOperationListResponse(
            enabled=self._provider is not None,
            provider=self.provider_name,
            items=items,
        )

    async def execute(
        self,
        *,
        operation: str,
        request: AIOperationRequest,
        owner_id: str,
    ) -> AIOperationResponse:
        if self._provider is None:
            raise ServiceUnavailableError(
                code="AI_DISABLED",
                message="AI features are disabled on this server.",
            )

        spec = _ALLOWLISTED_OPERATIONS.get(operation)
        if spec is None:
            raise NotFoundError(
                code="UNSUPPORTED_AI_OPERATION",
                message=f"AI operation '{operation}' is not supported.",
                details={"supported_operations": sorted(_ALLOWLISTED_OPERATIONS.keys())},
            )

        if not request.consent_third_party_ai:
            raise ValidationError(
                code="AI_CONSENT_REQUIRED",
                message="Explicit acknowledgement of AI processing is required.",
            )

        if len(request.input_text) > self._settings.ai_max_input_chars:
            raise ValidationError(
                code="AI_INPUT_TOO_LARGE",
                message=(
                    f"Input exceeds maximum allowed length of "
                    f"{self._settings.ai_max_input_chars} characters."
                ),
                details={"max_input_chars": self._settings.ai_max_input_chars},
            )

        await self._usage.check_and_consume_ai_quota(owner_id, spec.quota_units)

        try:
            result = await self._provider.generate(
                operation=operation,
                input_text=request.input_text,
                options=request.options,
            )
        except Exception:
            self._telemetry.record_ai_call(success=False)
            raise

        self._telemetry.record_ai_call(success=True)
        logger.info(
            "ai_operation_completed",
            operation=operation,
            provider=result.provider,
            input_chars=len(request.input_text),
            output_chars=len(result.output_text),
            quota_units=spec.quota_units,
        )

        return AIOperationResponse(
            operation=operation,
            provider=result.provider,
            model=result.model,
            output_text=result.output_text,
            usage=AIUsageMetadata(
                input_chars=len(request.input_text),
                output_chars=len(result.output_text),
                estimated_tokens=result.estimated_tokens,
                quota_units_charged=spec.quota_units,
            ),
            privacy_disclosure=self._privacy_disclosure(),
            metadata=result.metadata,
        )

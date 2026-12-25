from __future__ import annotations
from dataclasses import dataclass
from fastapi import Depends, Request, Response
from app.config import Settings
from app.core.exceptions import UnauthorizedError
from app.core.limits import SlidingWindowRateLimiter
from app.core.security import (
    create_session_token,
    generate_opaque_id,
    verify_token,
)
from app.core.telemetry import TelemetryCollector
from app.processors.base import ProcessorRegistry
from app.services.ai_service import AIService
from app.services.file_service import FileService
from app.services.job_service import JobService
from app.services.storage_service import TemporaryStorageService
from app.services.tool_catalog import ToolCatalogService
from app.services.usage_service import UsageService
from app.workers.cleanup import CleanupWorker

SESSION_HEADER = "X-BOP-Session"
SESSION_COOKIE = "bop_session"


@dataclass
class ServiceContainer:
    settings: Settings
    telemetry: TelemetryCollector
    rate_limiter: SlidingWindowRateLimiter
    catalog: ToolCatalogService
    processors: ProcessorRegistry
    storage: TemporaryStorageService
    files: FileService
    usage: UsageService
    jobs: JobService
    ai: AIService
    cleanup: CleanupWorker


@dataclass(frozen=True)
class SessionContext:
    owner_id: str
    token: str
    is_new: bool = False


def get_container(request: Request) -> ServiceContainer:
    return request.app.state.container


def _extract_raw_session(request: Request) -> str | None:
    return request.headers.get(SESSION_HEADER) or request.cookies.get(SESSION_COOKIE)


def _client_key(request: Request, scope: str) -> str:
    host = request.client.host if request.client else "unknown"
    return f"{scope}:{host}"


def get_or_create_session(
    request: Request,
    response: Response,
    container: ServiceContainer = Depends(get_container),
) -> SessionContext:
    secret = container.settings.secret_key.get_secret_value()
    raw = _extract_raw_session(request)

    if raw:
        try:
            claims = verify_token(raw, secret, expected_purpose="session")
            owner_id = str(claims.get("sub", ""))
            if owner_id:
                return SessionContext(owner_id=owner_id, token=raw, is_new=False)
        except UnauthorizedError:
            # Stale/rotated anonymous session token — transparently mint a fresh one
            # (private resource endpoints still enforce strict `require_session`).
            pass

    owner_id = generate_opaque_id("sess")
    token = create_session_token(
        owner_id=owner_id,
        secret_key=secret,
        ttl_seconds=container.settings.session_ttl_seconds,
    )
    response.headers[SESSION_HEADER] = token
    response.headers["Cache-Control"] = "no-store"
    return SessionContext(owner_id=owner_id, token=token, is_new=True)


def require_session(
    request: Request,
    container: ServiceContainer = Depends(get_container),
) -> SessionContext:
    raw = _extract_raw_session(request)
    if not raw:
        raise UnauthorizedError(
            code="SESSION_REQUIRED",
            message="A valid X-BOP-Session token is required to access this resource.",
        )
    claims = verify_token(
        raw,
        container.settings.secret_key.get_secret_value(),
        expected_purpose="session",
    )
    owner_id = str(claims.get("sub", ""))
    if not owner_id:
        raise UnauthorizedError(code="INVALID_SESSION", message="Invalid session token.")
    return SessionContext(owner_id=owner_id, token=raw, is_new=False)


def optional_session(
    request: Request,
    container: ServiceContainer = Depends(get_container),
) -> SessionContext | None:
    raw = _extract_raw_session(request)
    if not raw:
        return None
    claims = verify_token(
        raw,
        container.settings.secret_key.get_secret_value(),
        expected_purpose="session",
    )
    owner_id = str(claims.get("sub", ""))
    if not owner_id:
        return None
    return SessionContext(owner_id=owner_id, token=raw, is_new=False)

async def enforce_default_rate_limit(
    request: Request,
    response: Response,
    container: ServiceContainer = Depends(get_container),
) -> None:
    if not container.settings.rate_limit_enabled:
        return
    status_info = await container.rate_limiter.check(
        _client_key(request, "default"),
        container.settings.rate_limit_requests_per_minute,
    )
    response.headers["X-RateLimit-Limit"] = str(status_info.limit)
    response.headers["X-RateLimit-Remaining"] = str(status_info.remaining)
    response.headers["X-RateLimit-Reset"] = str(status_info.reset_after_seconds)


async def enforce_upload_rate_limit(
    request: Request,
    response: Response,
    container: ServiceContainer = Depends(get_container),
) -> None:
    if not container.settings.rate_limit_enabled:
        return
    status_info = await container.rate_limiter.check(
        _client_key(request, "upload"),
        container.settings.rate_limit_uploads_per_minute,
    )
    response.headers["X-RateLimit-Limit"] = str(status_info.limit)
    response.headers["X-RateLimit-Remaining"] = str(status_info.remaining)
    response.headers["X-RateLimit-Reset"] = str(status_info.reset_after_seconds)


async def enforce_ai_rate_limit(
    request: Request,
    response: Response,
    container: ServiceContainer = Depends(get_container),
) -> None:
    if not container.settings.rate_limit_enabled:
        return
    status_info = await container.rate_limiter.check(
        _client_key(request, "ai"),
        container.settings.rate_limit_ai_per_minute,
    )
    response.headers["X-RateLimit-Limit"] = str(status_info.limit)
    response.headers["X-RateLimit-Remaining"] = str(status_info.remaining)
    response.headers["X-RateLimit-Reset"] = str(status_info.reset_after_seconds)

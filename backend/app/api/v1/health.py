from __future__ import annotations
from datetime import UTC, datetime
from typing import Any
from fastapi import APIRouter, Depends, Response, status
from app.dependencies import ServiceContainer, get_container
from app.schemas.common import DependencyCheck, HealthResponse, ReadyResponse
router = APIRouter(tags=["health"])


@router.get("/health", response_model=HealthResponse, summary="Service liveness check")
async def health(container: ServiceContainer = Depends(get_container)) -> HealthResponse:
    return HealthResponse(
        status="ok",
        service=container.settings.app_name,
        version=container.settings.app_version,
        environment=container.settings.env,
        timestamp=datetime.now(UTC),
    )


@router.get("/ready", response_model=ReadyResponse, summary="Dependency readiness check")
async def ready(
    response: Response,
    container: ServiceContainer = Depends(get_container),
) -> ReadyResponse:
    storage_ok = container.storage.is_healthy()
    processor_count = len(container.processors.list_tool_ids())
    cleanup_ok = container.cleanup.is_running

    checks = {
        "temp_storage": DependencyCheck(
            status="ok" if storage_ok else "unavailable",
            detail="Temporary storage writable" if storage_ok else "Temporary storage unavailable",
        ),
        "processor_registry": DependencyCheck(
            status="ok" if processor_count > 0 else "unavailable",
            detail=f"{processor_count} allowlisted processors registered",
        ),
        "cleanup_worker": DependencyCheck(
            status="ok" if cleanup_ok else "degraded",
            detail="Background cleanup worker active" if cleanup_ok else "Cleanup worker inactive",
        ),
        "ai_provider": DependencyCheck(
            status="ok",
            detail=f"Configured provider: {container.ai.provider_name}",
        ),
    }

    if not storage_ok or processor_count == 0:
        overall = "not_ready"
        response.status_code = status.HTTP_503_SERVICE_UNAVAILABLE
    elif not cleanup_ok:
        overall = "degraded"
    else:
        overall = "ready"

    return ReadyResponse(
        status=overall,
        checks=checks,
        timestamp=datetime.now(UTC),
    )


@router.get("/metrics", summary="Operational telemetry summary")
async def metrics(container: ServiceContainer = Depends(get_container)) -> dict[str, Any]:
    return container.telemetry.snapshot()

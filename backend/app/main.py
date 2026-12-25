from __future__ import annotations
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.api.router import build_v1_router
from app.config import Settings, get_settings
from app.core.exceptions import register_exception_handlers
from app.core.limits import SlidingWindowRateLimiter
from app.core.logging import configure_logging, get_logger
from app.core.middleware import RequestContextAndSecurityMiddleware
from app.core.telemetry import TelemetryCollector
from app.dependencies import SESSION_HEADER, ServiceContainer
from app.processors.registry import build_processor_registry
from app.services.ai_service import AIService
from app.services.file_service import FileService
from app.services.job_service import JobService
from app.services.storage_service import TemporaryStorageService
from app.services.tool_catalog import ToolCatalogService
from app.services.usage_service import UsageService
from app.workers.cleanup import CleanupWorker

logger = get_logger("bop.main")


def _build_container(settings: Settings) -> ServiceContainer:
    telemetry = TelemetryCollector()
    rate_limiter = SlidingWindowRateLimiter(window_seconds=60)
    catalog = ToolCatalogService()
    processors = build_processor_registry(settings)
    storage = TemporaryStorageService(settings)
    files = FileService(settings, storage)
    usage = UsageService(settings)
    jobs = JobService(
        settings=settings,
        catalog=catalog,
        processors=processors,
        storage=storage,
        usage=usage,
        telemetry=telemetry,
    )
    ai = AIService(
        settings=settings,
        usage=usage,
        telemetry=telemetry,
    )
    cleanup = CleanupWorker(
        storage=storage,
        jobs=jobs,
        telemetry=telemetry,
        interval_seconds=settings.cleanup_interval_seconds,
    )
    return ServiceContainer(
        settings=settings,
        telemetry=telemetry,
        rate_limiter=rate_limiter,
        catalog=catalog,
        processors=processors,
        storage=storage,
        files=files,
        usage=usage,
        jobs=jobs,
        ai=ai,
        cleanup=cleanup,
    )


def create_app(settings: Settings | None = None) -> FastAPI:
    cfg = settings or get_settings()
    configure_logging(level=cfg.log_level, json_output=cfg.log_json)
    container = _build_container(cfg)

    @asynccontextmanager
    async def lifespan(application: FastAPI) -> AsyncIterator[None]:
        application.state.container = container
        container.storage.ensure_directories()
        container.cleanup.start()
        logger.info(
            "bop_api_started",
            env=cfg.env,
            version=cfg.app_version,
            processors=len(container.processors.list_tool_ids()),
            ai_provider=container.ai.provider_name,
        )
        try:
            yield
        finally:
            await container.cleanup.stop()
            await container.jobs.shutdown()
            logger.info("bop_api_stopped")

    application = FastAPI(
        title=cfg.app_name,
        version=cfg.app_version,
        description=(
            "BOP — The Everything Utility Platform backend. Privacy-first, "
            "allowlisted server-side file processing, discovery catalog, and AI orchestration."
        ),
        docs_url="/docs" if cfg.env != "production" else None,
        redoc_url="/redoc" if cfg.env != "production" else None,
        lifespan=lifespan,
    )
    application.state.container = container
    application.add_middleware(
        RequestContextAndSecurityMiddleware,
        settings=cfg,
        telemetry=container.telemetry,
    )

    if cfg.cors_origins:
        application.add_middleware(
            CORSMiddleware,
            allow_origins=cfg.cors_origins,
            allow_credentials=False,
            allow_methods=["GET", "POST", "DELETE", "OPTIONS"],
            allow_headers=[
                "Content-Type",
                "Accept",
                "X-Request-ID",
                "Idempotency-Key",
                SESSION_HEADER,
            ],
            expose_headers=[
                "X-Request-ID",
                SESSION_HEADER,
                "X-RateLimit-Limit",
                "X-RateLimit-Remaining",
                "X-RateLimit-Reset",
                "Content-Disposition",
            ],
        )

    register_exception_handlers(application)
    application.include_router(build_v1_router(), prefix=cfg.api_prefix)
    return application


app = create_app()

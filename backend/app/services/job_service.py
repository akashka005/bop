from __future__ import annotations
import asyncio
import time
from dataclasses import dataclass, field
from datetime import UTC, datetime, timedelta
from pathlib import Path
from typing import Any

from app.config import Settings
from app.core.exceptions import (
    BopError,
    ConflictError,
    ForbiddenError,
    NotFoundError,
    UnsupportedFileTypeError,
    ValidationError,
)
from app.core.logging import get_logger
from app.core.security import (
    create_download_token,
    generate_opaque_id,
    verify_token,
)
from app.core.telemetry import TelemetryCollector
from app.processors.base import InputFile, ProcessorContext, ProcessorRegistry
from app.schemas.jobs import (
    JobCancelResponse,
    JobCreateRequest,
    JobCreateResponse,
    JobResultInfo,
    JobStatus,
    JobStatusResponse,
)
from app.services.storage_service import TemporaryStorageService
from app.services.tool_catalog import ToolCatalogService
from app.services.usage_service import UsageService

logger = get_logger("bop.jobs")


@dataclass
class JobRecord:
    job_id: str
    owner_id: str
    tool_id: str
    tool_version: str
    status: JobStatus
    created_at: datetime
    expires_at: datetime
    started_at: datetime | None = None
    completed_at: datetime | None = None
    error_code: str | None = None
    error_message: str | None = None
    result_path: Path | None = None
    result_filename: str | None = None
    result_mime_type: str | None = None
    result_size_bytes: int | None = None
    result_metadata: dict[str, Any] = field(default_factory=dict)
    cancel_requested: bool = False
    task: asyncio.Task[None] | None = None


class JobService:
    def __init__(
        self,
        *,
        settings: Settings,
        catalog: ToolCatalogService,
        processors: ProcessorRegistry,
        storage: TemporaryStorageService,
        usage: UsageService,
        telemetry: TelemetryCollector,
    ) -> None:
        self._settings = settings
        self._catalog = catalog
        self._processors = processors
        self._storage = storage
        self._usage = usage
        self._telemetry = telemetry
        self._jobs: dict[str, JobRecord] = {}
        self._idempotency_index: dict[tuple[str, str], str] = {}
        self._semaphore = asyncio.Semaphore(settings.max_concurrent_jobs)
        self._lock = asyncio.Lock()

    async def create_job(
        self,
        *,
        request: JobCreateRequest,
        owner_id: str,
        idempotency_key: str | None = None,
    ) -> JobCreateResponse:
        if idempotency_key:
            async with self._lock:
                existing_id = self._idempotency_index.get((owner_id, idempotency_key))
                if existing_id and existing_id in self._jobs:
                    existing = self._jobs[existing_id]
                    return JobCreateResponse(
                        job_id=existing.job_id,
                        tool_id=existing.tool_id,
                        tool_version=existing.tool_version,
                        status=existing.status,
                        created_at=existing.created_at,
                        status_url=f"{self._settings.api_prefix}/jobs/{existing.job_id}",
                    )
        tool = self._catalog.get_tool(request.tool_id)
        processor = self._processors.get(tool.id)

        if request.tool_version != tool.version:
            raise ValidationError(
                code="UNSUPPORTED_TOOL_VERSION",
                message=(
                    f"Tool '{tool.id}' version '{request.tool_version}' is not supported. "
                    f"Current version is '{tool.version}'."
                ),
            )

        requested_file_ids: list[str] = []
        if request.input.file_id:
            requested_file_ids.append(request.input.file_id)
        if request.input.file_ids:
            requested_file_ids.extend(request.input.file_ids)

        input_files: list[InputFile] = []
        for fid in requested_file_ids:
            stored = await self._storage.get_upload(fid, owner_id=owner_id)
            if (
                processor.allowed_mime_types
                and stored.mime_type not in processor.allowed_mime_types
            ):
                raise UnsupportedFileTypeError(
                    message=(
                        f"File type '{stored.mime_type}' is not supported by tool '{tool.id}'."
                    ),
                    supported_types=sorted(processor.allowed_mime_types),
                )
            if tool.max_input_bytes and stored.size_bytes > tool.max_input_bytes:
                raise ValidationError(
                    code="TOOL_INPUT_TOO_LARGE",
                    message=(
                        f"File exceeds the {tool.max_input_bytes}-byte limit for '{tool.id}'."
                    ),
                )
            input_files.append(
                InputFile(
                    file_id=stored.file_id,
                    filename=stored.original_filename,
                    mime_type=stored.mime_type,
                    path=stored.path,
                    size_bytes=stored.size_bytes,
                )
            )

        now = datetime.now(UTC)
        job_id = generate_opaque_id("job")
        record = JobRecord(
            job_id=job_id,
            owner_id=owner_id,
            tool_id=tool.id,
            tool_version=tool.version,
            status="queued",
            created_at=now,
            expires_at=now + timedelta(seconds=self._settings.job_retention_seconds),
        )

        async with self._lock:
            self._jobs[job_id] = record
            if idempotency_key:
                self._idempotency_index[(owner_id, idempotency_key)] = job_id

        await self._usage.record_job_submitted(owner_id)
        self._telemetry.record_job_created()
        record.task = asyncio.create_task(
            self._execute_job(
                record=record,
                input_files=input_files,
                text=request.input.text,
                secondary_text=request.input.secondary_text,
                options=dict(request.options),
            ),
            name=f"bop-job-{job_id}",
        )

        logger.info("job_queued", job_id=job_id, tool_id=tool.id)
        return JobCreateResponse(
            job_id=job_id,
            tool_id=record.tool_id,
            tool_version=record.tool_version,
            status=record.status,
            created_at=record.created_at,
            status_url=f"{self._settings.api_prefix}/jobs/{job_id}",
        )

    async def _execute_job(
        self,
        *,
        record: JobRecord,
        input_files: list[InputFile],
        text: str | None,
        secondary_text: str | None,
        options: dict[str, Any],
    ) -> None:
        started_perf = time.perf_counter()
        workspace: Path | None = None

        try:
            async with self._semaphore:
                if record.cancel_requested:
                    record.status = "cancelled"
                    record.completed_at = datetime.now(UTC)
                    self._telemetry.record_job_finished("cancelled", 0.0)
                    return

                record.status = "running"
                record.started_at = datetime.now(UTC)
                workspace = self._storage.create_job_workspace(record.job_id)
                processor = self._processors.get(record.tool_id)

                ctx = ProcessorContext(
                    job_id=record.job_id,
                    tool_id=record.tool_id,
                    workspace=workspace,
                    files=input_files,
                    text=text,
                    secondary_text=secondary_text,
                    options=options,
                    is_cancelled=lambda: record.cancel_requested,
                )

                result = await asyncio.wait_for(
                    asyncio.to_thread(processor.process, ctx),
                    timeout=self._settings.job_timeout_seconds,
                )

                if record.cancel_requested:
                    record.status = "cancelled"
                    record.completed_at = datetime.now(UTC)
                    duration_ms = (time.perf_counter() - started_perf) * 1000.0
                    self._telemetry.record_job_finished("cancelled", duration_ms)
                    return

                result_path = await self._storage.save_job_result(
                    job_id=record.job_id,
                    extension=result.extension,
                    data=result.data,
                )
                record.result_path = result_path
                record.result_filename = result.filename
                record.result_mime_type = result.mime_type
                record.result_size_bytes = len(result.data)
                record.result_metadata = result.metadata
                record.status = "completed"
                record.completed_at = datetime.now(UTC)

                duration_ms = (time.perf_counter() - started_perf) * 1000.0
                self._telemetry.record_job_finished("completed", duration_ms)
                logger.info(
                    "job_completed",
                    job_id=record.job_id,
                    tool_id=record.tool_id,
                    duration_ms=round(duration_ms, 2),
                    output_bytes=record.result_size_bytes,
                )

        except asyncio.CancelledError:
            record.status = "cancelled"
            record.completed_at = datetime.now(UTC)
            duration_ms = (time.perf_counter() - started_perf) * 1000.0
            self._telemetry.record_job_finished("cancelled", duration_ms)
            logger.info("job_cancelled", job_id=record.job_id, tool_id=record.tool_id)

        except TimeoutError:
            record.status = "failed"
            record.error_code = "JOB_TIMEOUT"
            record.error_message = (
                f"Processing exceeded the {self._settings.job_timeout_seconds}-second time limit."
            )
            record.completed_at = datetime.now(UTC)
            duration_ms = (time.perf_counter() - started_perf) * 1000.0
            self._telemetry.record_job_finished("failed", duration_ms)
            logger.warning("job_timeout", job_id=record.job_id, tool_id=record.tool_id)

        except BopError as exc:
            if exc.code == "JOB_CANCELLED":
                record.status = "cancelled"
            else:
                record.status = "failed"
                record.error_code = exc.code
                record.error_message = exc.message
            record.completed_at = datetime.now(UTC)
            duration_ms = (time.perf_counter() - started_perf) * 1000.0
            self._telemetry.record_job_finished(record.status, duration_ms)
            logger.warning(
                "job_failed_controlled",
                job_id=record.job_id,
                tool_id=record.tool_id,
                error_code=exc.code,
            )

        except Exception as exc:
            record.status = "failed"
            record.error_code = "PROCESSING_FAILED"
            record.error_message = "An unexpected error occurred while processing the job."
            record.completed_at = datetime.now(UTC)
            duration_ms = (time.perf_counter() - started_perf) * 1000.0
            self._telemetry.record_job_finished("failed", duration_ms)
            logger.error(
                "job_failed_unexpected",
                job_id=record.job_id,
                tool_id=record.tool_id,
                exception_type=type(exc).__name__,
            )

        finally:
            if workspace is not None:
                await self._storage.remove_job_workspace(workspace)

    async def _get_owned_job(self, job_id: str, *, owner_id: str) -> JobRecord:
        async with self._lock:
            record = self._jobs.get(job_id)

        if record is None:
            raise NotFoundError(
                code="JOB_NOT_FOUND",
                message="The requested job does not exist or has expired.",
            )
        if record.owner_id != owner_id:
            raise ForbiddenError(
                code="JOB_ACCESS_DENIED",
                message="You are not authorized to access this job.",
            )
        if record.expires_at <= datetime.now(UTC) and record.status != "expired":
            await self._expire_record(record)
        return record

    async def get_job_status(self, job_id: str, *, owner_id: str) -> JobStatusResponse:
        record = await self._get_owned_job(job_id, owner_id=owner_id)
        result_info: JobResultInfo | None = None

        if (
            record.status == "completed"
            and record.result_path is not None
            and record.result_path.exists()
            and record.result_filename is not None
            and record.result_mime_type is not None
            and record.result_size_bytes is not None
        ):
            dl_token = create_download_token(
                job_id=record.job_id,
                owner_id=record.owner_id,
                secret_key=self._settings.secret_key.get_secret_value(),
                ttl_seconds=self._settings.download_token_ttl_seconds,
            )
            result_info = JobResultInfo(
                filename=record.result_filename,
                mime_type=record.result_mime_type,
                size_bytes=record.result_size_bytes,
                download_url=(
                    f"{self._settings.api_prefix}/jobs/{record.job_id}/result"
                    f"?token={dl_token}"
                ),
                download_token=dl_token,
                download_token_expires_in_seconds=self._settings.download_token_ttl_seconds,
                metadata=record.result_metadata,
            )

        return JobStatusResponse(
            job_id=record.job_id,
            tool_id=record.tool_id,
            tool_version=record.tool_version,
            status=record.status,
            progress_indeterminate=record.status in {"queued", "running", "cancelling"},
            progress_percent=100 if record.status == "completed" else None,
            created_at=record.created_at,
            started_at=record.started_at,
            completed_at=record.completed_at,
            expires_at=record.expires_at,
            error_code=record.error_code,
            error_message=record.error_message,
            result=result_info,
        )

    async def cancel_job(self, job_id: str, *, owner_id: str) -> JobCancelResponse:
        record = await self._get_owned_job(job_id, owner_id=owner_id)

        if record.status in {"completed", "failed", "cancelled", "expired"}:
            raise ConflictError(
                code="JOB_NOT_CANCELLABLE",
                message=f"Job cannot be cancelled because its status is '{record.status}'.",
            )

        record.cancel_requested = True
        if record.status == "queued":
            record.status = "cancelled"
            record.completed_at = datetime.now(UTC)
        else:
            record.status = "cancelling"

        if record.task is not None and not record.task.done():
            record.task.cancel()

        return JobCancelResponse(
            job_id=record.job_id,
            status=record.status,
            message="Cancellation requested.",
        )

    async def get_authorized_result(
        self,
        job_id: str,
        *,
        owner_id: str | None = None,
        download_token: str | None = None,
    ) -> tuple[Path, str, str]:
        async with self._lock:
            record = self._jobs.get(job_id)

        if record is None:
            raise NotFoundError(
                code="JOB_NOT_FOUND",
                message="The requested job does not exist or has expired.",
            )

        authorized = False
        if download_token:
            claims = verify_token(
                download_token,
                self._settings.secret_key.get_secret_value(),
                expected_purpose="download",
            )
            if claims.get("job_id") == job_id and claims.get("sub") == record.owner_id:
                authorized = True
        elif owner_id and owner_id == record.owner_id:
            authorized = True

        if not authorized:
            raise ForbiddenError(
                code="RESULT_ACCESS_DENIED",
                message="You are not authorized to download this job result.",
            )

        if record.expires_at <= datetime.now(UTC):
            await self._expire_record(record)
            raise NotFoundError(
                code="RESULT_EXPIRED",
                message="This job result has expired and was deleted.",
            )

        if record.status != "completed" or record.result_path is None:
            raise ConflictError(
                code="RESULT_NOT_READY",
                message=f"Job result is not available (current status: '{record.status}').",
            )

        if not record.result_path.exists():
            raise NotFoundError(
                code="RESULT_MISSING",
                message="The job result artifact is no longer available.",
            )

        return (
            record.result_path,
            record.result_filename or "bop-output",
            record.result_mime_type or "application/octet-stream",
        )

    async def _expire_record(self, record: JobRecord) -> None:
        record.status = "expired"
        if record.result_path is not None:
            await self._storage.delete_path(record.result_path)
            record.result_path = None

    async def cleanup_expired_jobs(self) -> int:
        now = datetime.now(UTC)
        expired_count = 0

        async with self._lock:
            records = list(self._jobs.values())

        for rec in records:
            if rec.expires_at <= now and rec.status != "expired":
                await self._expire_record(rec)
                expired_count += 1

        return expired_count

    async def shutdown(self) -> None:
        async with self._lock:
            tasks = [
                rec.task
                for rec in self._jobs.values()
                if rec.task is not None and not rec.task.done()
            ]
        for task in tasks:
            task.cancel()
        if tasks:
            await asyncio.gather(*tasks, return_exceptions=True)

from __future__ import annotations
import asyncio
import contextlib
from app.core.logging import get_logger
from app.core.telemetry import TelemetryCollector
from app.services.job_service import JobService
from app.services.storage_service import TemporaryStorageService

logger = get_logger("bop.cleanup")


class CleanupWorker:

    def __init__(
        self,
        *,
        storage: TemporaryStorageService,
        jobs: JobService,
        telemetry: TelemetryCollector,
        interval_seconds: int = 60,
    ) -> None:
        self._storage = storage
        self._jobs = jobs
        self._telemetry = telemetry
        self._interval = interval_seconds
        self._task: asyncio.Task[None] | None = None
        self._running = False

    @property
    def is_running(self) -> bool:
        return self._running and self._task is not None and not self._task.done()

    def start(self) -> None:
        if self._task is None or self._task.done():
            self._running = True
            self._task = asyncio.create_task(self._loop(), name="bop-cleanup-worker")

    async def stop(self) -> None:
        self._running = False
        if self._task is not None and not self._task.done():
            self._task.cancel()
            with contextlib.suppress(asyncio.CancelledError):
                await self._task

    async def run_once(self) -> tuple[int, int]:
        try:
            files_removed = await self._storage.cleanup_expired_uploads()
            jobs_expired = await self._jobs.cleanup_expired_jobs()
            self._telemetry.record_cleanup(
                files_removed=files_removed,
                jobs_expired=jobs_expired,
                failed=False,
            )
            if files_removed or jobs_expired:
                logger.info(
                    "cleanup_sweep_completed",
                    files_removed=files_removed,
                    jobs_expired=jobs_expired,
                )
            return files_removed, jobs_expired
        except Exception as exc:
            self._telemetry.record_cleanup(
                files_removed=0, jobs_expired=0, failed=True
            )
            logger.error("cleanup_sweep_failed", exception_type=type(exc).__name__)
            return 0, 0

    async def _loop(self) -> None:
        while self._running:
            try:
                await asyncio.sleep(self._interval)
                await self.run_once()
            except asyncio.CancelledError:
                break

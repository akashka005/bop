from __future__ import annotations
import threading
import time
from collections import defaultdict
from typing import Any


class TelemetryCollector:
    def __init__(self) -> None:
        self._lock = threading.Lock()
        self._started_at = time.time()
        self._requests_total: int = 0
        self._requests_by_status: dict[str, int] = defaultdict(int)
        self._errors_total: int = 0
        self._latency_ms_sum: float = 0.0
        self._latency_ms_max: float = 0.0
        self._jobs_created: int = 0
        self._jobs_completed: int = 0
        self._jobs_failed: int = 0
        self._jobs_cancelled: int = 0
        self._job_duration_ms_sum: float = 0.0
        self._ai_requests_total: int = 0
        self._ai_errors_total: int = 0
        self._cleanup_runs: int = 0
        self._cleanup_files_removed: int = 0
        self._cleanup_jobs_expired: int = 0
        self._cleanup_failures: int = 0

    def record_request(self, status_code: int, duration_ms: float) -> None:
        with self._lock:
            self._requests_total += 1
            bucket = f"{status_code // 100}xx"
            self._requests_by_status[bucket] += 1
            if status_code >= 400:
                self._errors_total += 1
            self._latency_ms_sum += duration_ms
            if duration_ms > self._latency_ms_max:
                self._latency_ms_max = duration_ms

    def record_job_created(self) -> None:
        with self._lock:
            self._jobs_created += 1

    def record_job_finished(self, status: str, duration_ms: float) -> None:
        with self._lock:
            self._job_duration_ms_sum += duration_ms
            if status == "completed":
                self._jobs_completed += 1
            elif status == "cancelled":
                self._jobs_cancelled += 1
            else:
                self._jobs_failed += 1

    def record_ai_call(self, *, success: bool) -> None:
        with self._lock:
            self._ai_requests_total += 1
            if not success:
                self._ai_errors_total += 1

    def record_cleanup(
        self, *, files_removed: int, jobs_expired: int, failed: bool = False
    ) -> None:
        with self._lock:
            self._cleanup_runs += 1
            self._cleanup_files_removed += files_removed
            self._cleanup_jobs_expired += jobs_expired
            if failed:
                self._cleanup_failures += 1

    def snapshot(self) -> dict[str, Any]:
        with self._lock:
            avg_latency = (
                round(self._latency_ms_sum / self._requests_total, 2)
                if self._requests_total > 0
                else 0.0
            )
            finished_jobs = self._jobs_completed + self._jobs_failed + self._jobs_cancelled
            avg_job_ms = (
                round(self._job_duration_ms_sum / finished_jobs, 2)
                if finished_jobs > 0
                else 0.0
            )
            return {
                "uptime_seconds": round(time.time() - self._started_at, 1),
                "http": {
                    "requests_total": self._requests_total,
                    "errors_total": self._errors_total,
                    "by_status_class": dict(self._requests_by_status),
                    "avg_latency_ms": avg_latency,
                    "max_latency_ms": round(self._latency_ms_max, 2),
                },
                "jobs": {
                    "created": self._jobs_created,
                    "completed": self._jobs_completed,
                    "failed": self._jobs_failed,
                    "cancelled": self._jobs_cancelled,
                    "avg_duration_ms": avg_job_ms,
                },
                "ai": {
                    "requests_total": self._ai_requests_total,
                    "errors_total": self._ai_errors_total,
                },
                "cleanup": {
                    "runs": self._cleanup_runs,
                    "files_removed": self._cleanup_files_removed,
                    "jobs_expired": self._cleanup_jobs_expired,
                    "failures": self._cleanup_failures,
                },
            }
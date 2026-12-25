from __future__ import annotations
import asyncio
from dataclasses import dataclass
from datetime import UTC, datetime
from app.config import Settings
from app.core.exceptions import RateLimitExceededError
from app.schemas.usage import QuotaWindow, UsageResponse


@dataclass
class _SessionUsage:
    ai_units_used: int = 0
    jobs_submitted: int = 0
    files_uploaded: int = 0
    day_key: str = ""


class UsageService:

    def __init__(self, settings: Settings) -> None:
        self._settings = settings
        self._usage: dict[str, _SessionUsage] = {}
        self._lock = asyncio.Lock()

    def _today_key(self) -> str:
        return datetime.now(UTC).strftime("%Y-%m-%d")

    def _get_or_reset(self, owner_id: str) -> _SessionUsage:
        today = self._today_key()
        entry = self._usage.get(owner_id)
        if entry is None or entry.day_key != today:
            entry = _SessionUsage(day_key=today)
            self._usage[owner_id] = entry
        return entry

    async def record_file_upload(self, owner_id: str) -> None:
        async with self._lock:
            self._get_or_reset(owner_id).files_uploaded += 1

    async def record_job_submitted(self, owner_id: str) -> None:
        async with self._lock:
            self._get_or_reset(owner_id).jobs_submitted += 1

    async def check_and_consume_ai_quota(self, owner_id: str, units: int) -> None:
        async with self._lock:
            entry = self._get_or_reset(owner_id)
            if entry.ai_units_used + units > self._settings.ai_daily_quota_units:
                raise RateLimitExceededError(
                    retry_after_seconds=3600,
                    message=(
                        "Daily AI usage allowance reached for this session. "
                        "Limits reset daily at 00:00 UTC."
                    ),
                )
            entry.ai_units_used += units

    async def get_usage(self, owner_id: str) -> UsageResponse:
        async with self._lock:
            entry = self._get_or_reset(owner_id)
            used = entry.ai_units_used
            limit = self._settings.ai_daily_quota_units
            return UsageResponse(
                session_id=owner_id,
                ai_quota=QuotaWindow(
                    used=used,
                    limit=limit,
                    remaining=max(0, limit - used),
                    window="daily_utc",
                ),
                jobs_submitted=entry.jobs_submitted,
                files_uploaded=entry.files_uploaded,
                generated_at=datetime.now(UTC),
            )
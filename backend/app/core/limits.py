from __future__ import annotations
import asyncio
import time
from collections import deque
from dataclasses import dataclass

from app.core.exceptions import RateLimitExceededError


@dataclass(frozen=True)
class RateLimitStatus:
    limit: int
    remaining: int
    reset_after_seconds: int


class SlidingWindowRateLimiter:
    def __init__(self, window_seconds: int = 60) -> None:
        self._window_seconds = window_seconds
        self._buckets: dict[str, deque[float]] = {}
        self._lock = asyncio.Lock()

    async def check(self, key: str, limit: int) -> RateLimitStatus:
        now = time.monotonic()
        cutoff = now - self._window_seconds

        async with self._lock:
            bucket = self._buckets.get(key)
            if bucket is None:
                bucket = deque()
                self._buckets[key] = bucket

            while bucket and bucket[0] <= cutoff:
                bucket.popleft()

            if len(bucket) >= limit:
                oldest = bucket[0]
                retry_after = max(1, int(self._window_seconds - (now - oldest)) + 1)
                raise RateLimitExceededError(retry_after_seconds=retry_after)

            bucket.append(now)
            remaining = max(0, limit - len(bucket))
            reset_after = (
                max(1, int(self._window_seconds - (now - bucket[0])) + 1)
                if bucket
                else self._window_seconds
            )
            return RateLimitStatus(
                limit=limit,
                remaining=remaining,
                reset_after_seconds=reset_after,
            )

    async def reset(self) -> None:
        async with self._lock:
            self._buckets.clear()

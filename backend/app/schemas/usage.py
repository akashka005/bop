from __future__ import annotations
from datetime import datetime
from pydantic import BaseModel


class QuotaWindow(BaseModel):
    used: int
    limit: int
    remaining: int
    window: str


class UsageResponse(BaseModel):
    session_id: str
    ai_quota: QuotaWindow
    jobs_submitted: int
    files_uploaded: int
    generated_at: datetime

from __future__ import annotations
from datetime import datetime
from typing import Any, Literal
from pydantic import BaseModel, Field

JobStatus = Literal[
    "queued",
    "running",
    "cancelling",
    "completed",
    "failed",
    "cancelled",
    "expired",
]


class JobInput(BaseModel):
    file_id: str | None = None
    file_ids: list[str] = Field(default_factory=list)
    text: str | None = None
    secondary_text: str | None = None


class JobCreateRequest(BaseModel):
    tool_id: str = Field(..., min_length=2, max_length=80)
    tool_version: str = Field(default="1.0.0", min_length=1, max_length=32)
    input: JobInput = Field(default_factory=JobInput)
    options: dict[str, Any] = Field(default_factory=dict)


class JobCreateResponse(BaseModel):
    job_id: str
    tool_id: str
    tool_version: str
    status: JobStatus
    created_at: datetime
    status_url: str


class JobResultInfo(BaseModel):
    filename: str
    mime_type: str
    size_bytes: int
    download_url: str
    download_token: str
    download_token_expires_in_seconds: int
    metadata: dict[str, Any] = Field(default_factory=dict)


class JobStatusResponse(BaseModel):
    job_id: str
    tool_id: str
    tool_version: str
    status: JobStatus
    progress_indeterminate: bool = True
    progress_percent: int | None = None
    created_at: datetime
    started_at: datetime | None = None
    completed_at: datetime | None = None
    expires_at: datetime
    error_code: str | None = None
    error_message: str | None = None
    result: JobResultInfo | None = None


class JobCancelResponse(BaseModel):
    job_id: str
    status: JobStatus
    message: str

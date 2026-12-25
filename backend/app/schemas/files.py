from __future__ import annotations
from datetime import datetime
from pydantic import BaseModel
class FileUploadResponse(BaseModel):
    file_id: str
    filename: str
    mime_type: str
    size_bytes: int
    sha256: str
    created_at: datetime
    expires_at: datetime
    privacy_notice: str = (
        "Stored temporarily in an isolated server directory and deleted automatically "
        "upon expiration or explicit deletion."
    )


class FileMetadataResponse(BaseModel):
    file_id: str
    filename: str
    mime_type: str
    size_bytes: int
    sha256: str
    created_at: datetime
    expires_at: datetime


class FileDeleteResponse(BaseModel):
    file_id: str
    deleted: bool = True

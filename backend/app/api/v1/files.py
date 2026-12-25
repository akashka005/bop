from __future__ import annotations
from fastapi import APIRouter, Depends, File, UploadFile, status
from app.dependencies import (
    ServiceContainer,
    SessionContext,
    enforce_upload_rate_limit,
    get_container,
    get_or_create_session,
    require_session,
)
from app.schemas.files import (
    FileDeleteResponse,
    FileMetadataResponse,
    FileUploadResponse,
)

router = APIRouter(prefix="/files", tags=["files"])


@router.post(
    "/upload",
    response_model=FileUploadResponse,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(enforce_upload_rate_limit)],
    summary="Upload and validate a temporary file for server-side processing",
)
async def upload_file(
    file: UploadFile = File(...),
    session: SessionContext = Depends(get_or_create_session),
    container: ServiceContainer = Depends(get_container),
) -> FileUploadResponse:
    record = await container.files.ingest_upload(upload=file, owner_id=session.owner_id)
    await container.usage.record_file_upload(session.owner_id)
    return FileUploadResponse(
        file_id=record.file_id,
        filename=record.original_filename,
        mime_type=record.mime_type,
        size_bytes=record.size_bytes,
        sha256=record.sha256,
        created_at=record.created_at,
        expires_at=record.expires_at,
    )


@router.get(
    "/{file_id}",
    response_model=FileMetadataResponse,
    summary="Read owner-authorized file metadata",
)
async def get_file_metadata(
    file_id: str,
    session: SessionContext = Depends(require_session),
    container: ServiceContainer = Depends(get_container),
) -> FileMetadataResponse:
    record = await container.storage.get_upload(file_id, owner_id=session.owner_id)
    return FileMetadataResponse(
        file_id=record.file_id,
        filename=record.original_filename,
        mime_type=record.mime_type,
        size_bytes=record.size_bytes,
        sha256=record.sha256,
        created_at=record.created_at,
        expires_at=record.expires_at,
    )


@router.delete(
    "/{file_id}",
    response_model=FileDeleteResponse,
    summary="Explicitly delete a temporary uploaded file",
)
async def delete_file(
    file_id: str,
    session: SessionContext = Depends(require_session),
    container: ServiceContainer = Depends(get_container),
) -> FileDeleteResponse:
    await container.storage.delete_upload(file_id, owner_id=session.owner_id)
    return FileDeleteResponse(file_id=file_id, deleted=True)
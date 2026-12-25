from __future__ import annotations
from fastapi import APIRouter, Depends, Header, Query, status
from fastapi.responses import FileResponse
from app.core.security import safe_content_disposition
from app.dependencies import (
    ServiceContainer,
    SessionContext,
    enforce_default_rate_limit,
    get_container,
    get_or_create_session,
    optional_session,
    require_session,
)
from app.schemas.jobs import (
    JobCancelResponse,
    JobCreateRequest,
    JobCreateResponse,
    JobStatusResponse,
)

router = APIRouter(
    prefix="/jobs",
    tags=["jobs"],
    dependencies=[Depends(enforce_default_rate_limit)],
)


@router.post(
    "",
    response_model=JobCreateResponse,
    status_code=status.HTTP_202_ACCEPTED,
    summary="Create an allowlisted server-side processing job",
)
async def create_job(
    payload: JobCreateRequest,
    idempotency_key: str | None = Header(default=None, alias="Idempotency-Key", max_length=128),
    session: SessionContext = Depends(get_or_create_session),
    container: ServiceContainer = Depends(get_container),
) -> JobCreateResponse:
    return await container.jobs.create_job(
        request=payload,
        owner_id=session.owner_id,
        idempotency_key=idempotency_key,
    )


@router.get(
    "/{job_id}",
    response_model=JobStatusResponse,
    summary="Read owner-authorized job status",
)
async def get_job_status(
    job_id: str,
    session: SessionContext = Depends(require_session),
    container: ServiceContainer = Depends(get_container),
) -> JobStatusResponse:
    return await container.jobs.get_job_status(job_id, owner_id=session.owner_id)


@router.post(
    "/{job_id}/cancel",
    response_model=JobCancelResponse,
    summary="Request cancellation of an in-flight job",
)
async def cancel_job(
    job_id: str,
    session: SessionContext = Depends(require_session),
    container: ServiceContainer = Depends(get_container),
) -> JobCancelResponse:
    return await container.jobs.cancel_job(job_id, owner_id=session.owner_id)


@router.get(
    "/{job_id}/result",
    summary="Download an authorized job result artifact",
)
async def download_job_result(
    job_id: str,
    token: str | None = Query(default=None),
    session: SessionContext | None = Depends(optional_session),
    container: ServiceContainer = Depends(get_container),
) -> FileResponse:
    result_path, filename, mime_type = await container.jobs.get_authorized_result(
        job_id,
        owner_id=session.owner_id if session else None,
        download_token=token,
    )
    return FileResponse(
        path=str(result_path),
        media_type=mime_type,
        headers={
            "Content-Disposition": safe_content_disposition(filename),
            "Cache-Control": "no-store",
            "X-Content-Type-Options": "nosniff",
        },
    )

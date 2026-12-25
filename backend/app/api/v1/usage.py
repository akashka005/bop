from __future__ import annotations
from fastapi import APIRouter, Depends
from app.dependencies import (
    ServiceContainer,
    SessionContext,
    enforce_default_rate_limit,
    get_container,
    get_or_create_session,
)
from app.schemas.usage import UsageResponse

router = APIRouter(
    tags=["usage"],
    dependencies=[Depends(enforce_default_rate_limit)],
)


@router.get("/usage", response_model=UsageResponse, summary="Read session usage and quota status")
async def get_usage(
    session: SessionContext = Depends(get_or_create_session),
    container: ServiceContainer = Depends(get_container),
) -> UsageResponse:
    return await container.usage.get_usage(session.owner_id)

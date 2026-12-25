from __future__ import annotations
from fastapi import APIRouter, Depends
from app.dependencies import (
    ServiceContainer,
    SessionContext,
    enforce_ai_rate_limit,
    get_container,
    get_or_create_session,
)
from app.schemas.ai import (
    AIOperationListResponse,
    AIOperationRequest,
    AIOperationResponse,
)

router = APIRouter(prefix="/ai", tags=["ai"])


@router.get(
    "/operations",
    response_model=AIOperationListResponse,
    summary="List allowlisted AI operations and privacy disclosures",
)
async def list_ai_operations(
    container: ServiceContainer = Depends(get_container),
) -> AIOperationListResponse:
    return container.ai.list_operations()


@router.post(
    "/{operation}",
    response_model=AIOperationResponse,
    dependencies=[Depends(enforce_ai_rate_limit)],
    summary="Execute an approved AI operation",
)
async def execute_ai_operation(
    operation: str,
    payload: AIOperationRequest,
    session: SessionContext = Depends(get_or_create_session),
    container: ServiceContainer = Depends(get_container),
) -> AIOperationResponse:
    return await container.ai.execute(
        operation=operation,
        request=payload,
        owner_id=session.owner_id,
    )
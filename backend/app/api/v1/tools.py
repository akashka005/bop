from __future__ import annotations
from fastapi import APIRouter, Depends, Query
from app.dependencies import (
    ServiceContainer,
    enforce_default_rate_limit,
    get_container,
)
from app.schemas.tools import (
    CategoryListResponse,
    PrivacyMode,
    ProcessingMode,
    SearchResponse,
    ToolAvailability,
    ToolDefinition,
    ToolListResponse,
)

router = APIRouter(
    tags=["tools"],
    dependencies=[Depends(enforce_default_rate_limit)],
)


@router.get("/categories", response_model=CategoryListResponse, summary="List all 12 BOP categories")
async def list_categories(
    container: ServiceContainer = Depends(get_container),
) -> CategoryListResponse:
    categories = container.catalog.list_categories()
    return CategoryListResponse(items=categories, total=len(categories))


@router.get("/tools", response_model=ToolListResponse, summary="List registered tools")
async def list_tools(
    category: str | None = Query(default=None),
    processing_mode: ProcessingMode | None = Query(default=None),
    privacy_mode: PrivacyMode | None = Query(default=None),
    availability: ToolAvailability | None = Query(default=None),
    server_executable: bool | None = Query(default=None),
    container: ServiceContainer = Depends(get_container),
) -> ToolListResponse:
    tools = container.catalog.list_tools(
        category=category,
        processing_mode=processing_mode,
        privacy_mode=privacy_mode,
        availability=availability,
        server_executable=server_executable,
    )
    return ToolListResponse(items=tools, total=len(tools))


@router.get("/tools/{tool_id}", response_model=ToolDefinition, summary="Retrieve tool metadata")
async def get_tool(
    tool_id: str,
    container: ServiceContainer = Depends(get_container),
) -> ToolDefinition:
    return container.catalog.get_tool(tool_id)


@router.get("/search", response_model=SearchResponse, summary="Universal and intent-aware tool search")
async def search_tools(
    q: str = Query(default="", max_length=200),
    category: str | None = Query(default=None),
    limit: int = Query(default=10, ge=1, le=50),
    container: ServiceContainer = Depends(get_container),
) -> SearchResponse:
    matches = container.catalog.search(q, category=category, limit=limit)
    return SearchResponse(query=q, items=matches, total=len(matches))
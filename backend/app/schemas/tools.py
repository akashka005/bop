from __future__ import annotations
from typing import Any, Literal
from pydantic import BaseModel, Field
ProcessingMode = Literal["local", "server", "ai"]
PrivacyMode = Literal["device-only", "server-temporary", "third-party-ai"]
ToolAvailability = Literal["stable", "beta", "deprecated"]

class CategoryDefinition(BaseModel):
    id: str
    name: str
    slug: str
    description: str
    sort_order: int
    tool_count: int = 0


class ToolDefinition(BaseModel):
    id: str
    name: str
    description: str
    category: str
    keywords: list[str] = Field(default_factory=list)
    synonyms: list[str] = Field(default_factory=list)
    example_intents: list[str] = Field(default_factory=list)
    related_tools: list[str] = Field(default_factory=list)

    input_schema: dict[str, Any] = Field(default_factory=dict)
    output_schema: dict[str, Any] = Field(default_factory=dict)

    processing_mode: ProcessingMode
    privacy_mode: PrivacyMode
    privacy_disclosure: str
    engine: str
    server_executable: bool = False

    version: str = "1.0.0"
    supported_mime_types: list[str] = Field(default_factory=list)
    max_input_bytes: int | None = None
    retention_seconds: int | None = None

    availability: ToolAvailability = "stable"


class ToolListResponse(BaseModel):
    items: list[ToolDefinition]
    total: int


class CategoryListResponse(BaseModel):
    items: list[CategoryDefinition]
    total: int


class SearchMatch(BaseModel):
    tool: ToolDefinition
    score: float
    match_reasons: list[str]


class SearchResponse(BaseModel):
    query: str
    items: list[SearchMatch]
    total: int
    note: str = "Search suggests matching tools and never executes operations automatically."

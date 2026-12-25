from __future__ import annotations
from typing import Any
from pydantic import BaseModel, Field
class AIOperationInfo(BaseModel):
    operation: str
    name: str
    description: str
    max_input_chars: int
    quota_units: int
    privacy_disclosure: str
    supported_options: dict[str, str]


class AIOperationListResponse(BaseModel):
    enabled: bool
    provider: str
    items: list[AIOperationInfo]


class AIOperationRequest(BaseModel):
    input_text: str = Field(..., min_length=1, max_length=200000)
    options: dict[str, Any] = Field(default_factory=dict)
    consent_third_party_ai: bool = Field(
        default=True,
        description="Explicit acknowledgement that content is sent to the configured AI provider.",
    )


class AIUsageMetadata(BaseModel):
    input_chars: int
    output_chars: int
    estimated_tokens: int
    quota_units_charged: int


class AIOperationResponse(BaseModel):
    operation: str
    provider: str
    model: str
    output_text: str
    usage: AIUsageMetadata
    privacy_disclosure: str
    metadata: dict[str, Any] = Field(default_factory=dict)
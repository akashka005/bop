from __future__ import annotations
from collections.abc import Callable
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any, Protocol
from app.core.exceptions import ValidationError


@dataclass
class InputFile:
    file_id: str
    filename: str
    mime_type: str
    path: Path
    size_bytes: int


@dataclass
class ProcessorContext:
    job_id: str
    tool_id: str
    workspace: Path
    files: list[InputFile]
    text: str | None
    secondary_text: str | None
    options: dict[str, Any]
    is_cancelled: Callable[[], bool]


@dataclass
class ProcessorResult:
    data: bytes
    filename: str
    mime_type: str
    extension: str
    metadata: dict[str, Any] = field(default_factory=dict)


class ToolProcessor(Protocol):

    tool_id: str
    allowed_mime_types: frozenset[str]

    def process(self, ctx: ProcessorContext) -> ProcessorResult:
        ...


class ProcessorRegistry:

    def __init__(self) -> None:
        self._processors: dict[str, ToolProcessor] = {}

    def register(self, processor: ToolProcessor) -> None:
        self._processors[processor.tool_id] = processor

    def get(self, tool_id: str) -> ToolProcessor:
        proc = self._processors.get(tool_id)
        if proc is None:
            raise ValidationError(
                code="TOOL_NOT_SERVER_EXECUTABLE",
                message=(
                    f"Tool '{tool_id}' is not an allowlisted server-side processor. "
                    "It may be a local-only browser tool or an AI operation."
                ),
            )
        return proc

    def list_tool_ids(self) -> list[str]:
        return sorted(self._processors.keys())

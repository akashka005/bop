from __future__ import annotations
import difflib
import json
from app.config import Settings
from app.core.exceptions import ValidationError
from app.core.security import validate_zip_archive
from app.processors.base import ProcessorContext, ProcessorResult


class TextDiffProcessor:
    tool_id = "text-diff"
    allowed_mime_types = frozenset({"text/plain"})

    def process(self, ctx: ProcessorContext) -> ProcessorResult:
        if ctx.text is None or ctx.secondary_text is None:
            raise ValidationError(
                code="MISSING_DIFF_INPUTS",
                message="Text Diff requires both 'input.text' and 'input.secondary_text'.",
            )

        left_lines = ctx.text.splitlines(keepends=True)
        right_lines = ctx.secondary_text.splitlines(keepends=True)
        diff_lines = list(
            difflib.unified_diff(
                left_lines,
                right_lines,
                fromfile="original.txt",
                tofile="modified.txt",
                lineterm="",
            )
        )
        diff_text = "\n".join(diff_lines)
        return ProcessorResult(
            data=diff_text.encode("utf-8"),
            filename="diff.patch",
            mime_type="text/plain",
            extension=".txt",
            metadata={
                "has_differences": bool(diff_lines),
                "diff_line_count": len(diff_lines),
            },
        )


class ArchiveInspectorProcessor:
    tool_id = "archive-inspector"
    allowed_mime_types = frozenset({"application/zip"})

    def __init__(self, settings: Settings) -> None:
        self._settings = settings

    def process(self, ctx: ProcessorContext) -> ProcessorResult:
        if len(ctx.files) != 1:
            raise ValidationError(
                code="SINGLE_FILE_REQUIRED",
                message="Archive Inspector requires exactly 1 ZIP file.",
            )

        source_file = ctx.files[0]
        raw = source_file.path.read_bytes()
        entries = validate_zip_archive(
            raw,
            max_entries=self._settings.archive_max_entries,
            max_uncompressed_bytes=self._settings.archive_max_uncompressed_bytes,
            max_compression_ratio=self._settings.archive_max_compression_ratio,
        )
        total_uncompressed = sum(e["uncompressed_bytes"] for e in entries)
        report = {
            "filename": source_file.filename,
            "entry_count": len(entries),
            "total_uncompressed_bytes": total_uncompressed,
            "safe": True,
            "entries": entries,
        }
        return ProcessorResult(
            data=json.dumps(report, indent=2).encode("utf-8"),
            filename="archive_report.json",
            mime_type="application/json",
            extension=".json",
            metadata={
                "entry_count": len(entries),
                "total_uncompressed_bytes": total_uncompressed,
            },
        )

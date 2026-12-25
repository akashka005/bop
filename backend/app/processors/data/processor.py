from __future__ import annotations
import csv
import html
import io
import json
import re
import xml.etree.ElementTree as ET
from typing import Any
from app.core.exceptions import ProcessingError, ValidationError
from app.processors.base import ProcessorContext, ProcessorResult


def _read_text_or_file(ctx: ProcessorContext) -> str:
    if ctx.files:
        try:
            return ctx.files[0].path.read_text(encoding="utf-8")
        except UnicodeDecodeError as exc:
            raise ProcessingError(
                code="INVALID_UTF8",
                message="Uploaded file is not valid UTF-8 text.",
            ) from exc
    if ctx.text is not None:
        return ctx.text
    raise ValidationError(
        code="MISSING_INPUT",
        message="Provide either an uploaded text file or 'input.text'.",
    )


class CsvToJsonProcessor:
    tool_id = "csv-to-json"
    allowed_mime_types = frozenset({"text/plain"})

    def process(self, ctx: ProcessorContext) -> ProcessorResult:
        raw = _read_text_or_file(ctx).strip()
        if not raw:
            raise ValidationError(code="EMPTY_CSV", message="CSV input is empty.")
        delimiter = str(ctx.options.get("delimiter", ","))[:1] or ","
        reader = csv.DictReader(io.StringIO(raw), delimiter=delimiter)
        rows = list(reader)
        return ProcessorResult(
            data=json.dumps(rows, indent=2).encode("utf-8"),
            filename="converted.json",
            mime_type="application/json",
            extension=".json",
            metadata={"row_count": len(rows), "columns": reader.fieldnames or []},
        )


class JsonToCsvProcessor:
    tool_id = "json-to-csv"
    allowed_mime_types = frozenset({"application/json", "text/plain"})

    def process(self, ctx: ProcessorContext) -> ProcessorResult:
        raw = _read_text_or_file(ctx)
        try:
            parsed = json.loads(raw)
        except json.JSONDecodeError as exc:
            raise ValidationError(
                code="INVALID_JSON",
                message=f"Invalid JSON input: {exc.msg}.",
            ) from exc

        if not isinstance(parsed, list) or not parsed or not all(isinstance(r, dict) for r in parsed):
            raise ValidationError(
                code="JSON_ARRAY_OF_OBJECTS_REQUIRED",
                message="JSON to CSV requires a non-empty JSON array of objects.",
            )

        headers: list[str] = []
        seen: set[str] = set()
        for row in parsed:
            for key in row:
                if key not in seen:
                    seen.add(key)
                    headers.append(str(key))

        buf = io.StringIO()
        writer = csv.DictWriter(buf, fieldnames=headers, extrasaction="ignore")
        writer.writeheader()
        for row in parsed:
            writer.writerow({k: row.get(k, "") for k in headers})

        return ProcessorResult(
            data=buf.getvalue().encode("utf-8"),
            filename="converted.csv",
            mime_type="text/plain",
            extension=".csv",
            metadata={"row_count": len(parsed), "columns": headers},
        )


class CsvCleanerProcessor:
    tool_id = "csv-cleaner"
    allowed_mime_types = frozenset({"text/plain"})

    def process(self, ctx: ProcessorContext) -> ProcessorResult:
        raw = _read_text_or_file(ctx).strip()
        if not raw:
            raise ValidationError(code="EMPTY_CSV", message="CSV input is empty.")

        dedupe = bool(ctx.options.get("deduplicate", True))
        reader = csv.reader(io.StringIO(raw))
        rows = list(reader)
        if not rows:
            raise ValidationError(code="EMPTY_CSV", message="CSV contains no rows.")

        header = [cell.strip() for cell in rows[0]]
        cleaned: list[list[str]] = [header]
        seen: set[tuple[str, ...]] = set()
        removed_empty = 0
        removed_dupes = 0

        for row in rows[1:]:
            norm = [cell.strip() for cell in row]
            if not any(norm):
                removed_empty += 1
                continue
            key = tuple(norm)
            if dedupe and key in seen:
                removed_dupes += 1
                continue
            seen.add(key)
            cleaned.append(norm)

        buf = io.StringIO()
        writer = csv.writer(buf)
        writer.writerows(cleaned)
        return ProcessorResult(
            data=buf.getvalue().encode("utf-8"),
            filename="cleaned.csv",
            mime_type="text/plain",
            extension=".csv",
            metadata={
                "output_rows": len(cleaned) - 1,
                "removed_empty_rows": removed_empty,
                "removed_duplicate_rows": removed_dupes,
            },
        )


class MarkdownToHtmlProcessor:
    tool_id = "markdown-to-html"
    allowed_mime_types = frozenset({"text/markdown", "text/plain"})

    def process(self, ctx: ProcessorContext) -> ProcessorResult:
        raw = _read_text_or_file(ctx)
        lines = raw.splitlines()
        out: list[str] = []
        in_code = False
        in_list = False

        for line in lines:
            if line.strip().startswith("```"):
                if in_code:
                    out.append("</code></pre>")
                    in_code = False
                else:
                    if in_list:
                        out.append("</ul>")
                        in_list = False
                    out.append("<pre><code>")
                    in_code = True
                continue

            if in_code:
                out.append(html.escape(line))
                continue

            stripped = line.strip()
            if not stripped:
                if in_list:
                    out.append("</ul>")
                    in_list = False
                continue

            heading = re.match(r"^(#{1,6})\s+(.*)$", stripped)
            if heading:
                if in_list:
                    out.append("</ul>")
                    in_list = False
                level = len(heading.group(1))
                out.append(f"<h{level}>{self._inline(heading.group(2))}</h{level}>")
            elif stripped.startswith(("- ", "* ")):
                if not in_list:
                    out.append("<ul>")
                    in_list = True
                out.append(f"<li>{self._inline(stripped[2:])}</li>")
            else:
                if in_list:
                    out.append("</ul>")
                    in_list = False
                out.append(f"<p>{self._inline(stripped)}</p>")

        if in_list:
            out.append("</ul>")
        if in_code:
            out.append("</code></pre>")

        rendered = "\n".join(out)
        return ProcessorResult(
            data=rendered.encode("utf-8"),
            filename="rendered.html",
            mime_type="text/plain",
            extension=".html",
            metadata={"output_chars": len(rendered)},
        )

    @staticmethod
    def _inline(text: str) -> str:
        safe = html.escape(text)
        safe = re.sub(r"`([^`]+)`", r"<code>\1</code>", safe)
        safe = re.sub(r"\*\*([^*]+)\*\*", r"<strong>\1</strong>", safe)
        safe = re.sub(r"\*([^*]+)\*", r"<em>\1</em>", safe)
        return safe


class JsonFormatterServerProcessor:
    tool_id = "json-formatter-server"
    allowed_mime_types = frozenset({"application/json", "text/plain"})

    def process(self, ctx: ProcessorContext) -> ProcessorResult:
        raw = _read_text_or_file(ctx)
        try:
            parsed = json.loads(raw)
        except json.JSONDecodeError as exc:
            raise ValidationError(
                code="INVALID_JSON",
                message=f"JSON syntax error at line {exc.lineno}, col {exc.colno}: {exc.msg}.",
            ) from exc

        minify = bool(ctx.options.get("minify", False))
        sort_keys = bool(ctx.options.get("sort_keys", False))
        indent = None if minify else int(ctx.options.get("indent", 2))
        separators = (",", ":") if minify else None

        formatted = json.dumps(parsed, indent=indent, sort_keys=sort_keys, separators=separators)
        return ProcessorResult(
            data=formatted.encode("utf-8"),
            filename="formatted.json",
            mime_type="application/json",
            extension=".json",
            metadata={"minified": minify, "output_bytes": len(formatted)},
        )


def _xml_element_to_dict(elem: ET.Element) -> Any:
    children = list(elem)
    if not children and not elem.attrib:
        return (elem.text or "").strip()
    result: dict[str, Any] = {}
    if elem.attrib:
        result["@attributes"] = dict(elem.attrib)
    if elem.text and elem.text.strip():
        result["#text"] = elem.text.strip()
    for child in children:
        val = _xml_element_to_dict(child)
        if child.tag in result:
            if not isinstance(result[child.tag], list):
                result[child.tag] = [result[child.tag]]
            result[child.tag].append(val)
        else:
            result[child.tag] = val
    return result


class XmlToJsonProcessor:
    tool_id = "xml-to-json"
    allowed_mime_types = frozenset({"text/plain"})

    def process(self, ctx: ProcessorContext) -> ProcessorResult:
        raw = _read_text_or_file(ctx)
        upper = raw.upper()
        if "<!DOCTYPE" in upper or "<!ENTITY" in upper:
            raise ProcessingError(
                code="UNSAFE_XML_DTD",
                message="XML documents containing DOCTYPE or ENTITY declarations are rejected.",
            )
        try:
            root = ET.fromstring(raw)
        except ET.ParseError as exc:
            raise ValidationError(
                code="INVALID_XML",
                message="Invalid XML syntax.",
            ) from exc

        converted = {root.tag: _xml_element_to_dict(root)}
        return ProcessorResult(
            data=json.dumps(converted, indent=2).encode("utf-8"),
            filename="converted.json",
            mime_type="application/json",
            extension=".json",
            metadata={"root_tag": root.tag},
        )


class TextStatsCleanerProcessor:
    tool_id = "text-stats-cleaner"
    allowed_mime_types = frozenset({"text/plain"})

    def process(self, ctx: ProcessorContext) -> ProcessorResult:
        raw = _read_text_or_file(ctx)
        lines = raw.splitlines()
        original_count = len(lines)

        if ctx.options.get("trim_lines", True):
            lines = [line.strip() for line in lines]
        if ctx.options.get("remove_empty", True):
            lines = [line for line in lines if line]
        if ctx.options.get("remove_duplicates", True):
            lines = list(dict.fromkeys(lines))
        if ctx.options.get("sort_lines", False):
            lines = sorted(lines)

        output = "\n".join(lines)
        return ProcessorResult(
            data=output.encode("utf-8"),
            filename="cleaned_text.txt",
            mime_type="text/plain",
            extension=".txt",
            metadata={"original_lines": original_count, "output_lines": len(lines)},
        )


_SQL_KEYWORDS = (
    "SELECT",
    "FROM",
    "WHERE",
    "INNER JOIN",
    "LEFT JOIN",
    "RIGHT JOIN",
    "JOIN",
    "GROUP BY",
    "ORDER BY",
    "HAVING",
    "LIMIT",
    "OFFSET",
    "INSERT INTO",
    "VALUES",
    "UPDATE",
    "SET",
    "DELETE FROM",
)


class SqlFormatterProcessor:
    tool_id = "sql-formatter"
    allowed_mime_types = frozenset({"text/plain"})

    def process(self, ctx: ProcessorContext) -> ProcessorResult:
        raw = _read_text_or_file(ctx).strip()
        if not raw:
            raise ValidationError(code="EMPTY_SQL", message="SQL input cannot be empty.")

        normalized = re.sub(r"\s+", " ", raw)
        for kw in _SQL_KEYWORDS:
            normalized = re.sub(
                rf"\b{kw}\b",
                f"\n{kw}",
                normalized,
                flags=re.IGNORECASE,
            )
        formatted = "\n".join(line.strip() for line in normalized.splitlines() if line.strip())
        return ProcessorResult(
            data=formatted.encode("utf-8"),
            filename="formatted.sql",
            mime_type="text/plain",
            extension=".sql",
            metadata={"lines": len(formatted.splitlines())},
        )
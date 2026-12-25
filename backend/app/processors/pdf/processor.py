from __future__ import annotations
import io
import zipfile
from pathlib import Path
from pypdf import PdfReader, PdfWriter
from pypdf.errors import PdfReadError
from app.core.exceptions import ProcessingError, ValidationError
from app.processors.base import ProcessorContext, ProcessorResult


def _open_pdf(path: Path) -> PdfReader:
    try:
        reader = PdfReader(str(path), strict=False)
        if reader.is_encrypted:
            raise ProcessingError(
                code="PDF_ENCRYPTED",
                message="Password-protected PDFs are not supported by this operation.",
            )
        if len(reader.pages) == 0:
            raise ProcessingError(
                code="PDF_EMPTY",
                message="The uploaded PDF contains no pages.",
            )
        return reader
    except ProcessingError:
        raise
    except (PdfReadError, Exception) as exc:
        raise ProcessingError(
            code="CORRUPTED_PDF",
            message="The uploaded PDF is corrupted or cannot be parsed.",
        ) from exc


def _parse_page_spec(spec: str, total_pages: int) -> list[int]:
    indices: list[int] = []
    seen: set[int] = set()
    for part in spec.split(","):
        token = part.strip()
        if not token:
            continue
        if "-" in token:
            bounds = token.split("-", 1)
            try:
                start = int(bounds[0].strip())
                end = int(bounds[1].strip())
            except ValueError as exc:
                raise ValidationError(
                    code="INVALID_PAGE_RANGE",
                    message=f"Invalid page range '{token}'.",
                ) from exc
            if start < 1 or end < start or end > total_pages:
                raise ValidationError(
                    code="PAGE_OUT_OF_RANGE",
                    message=f"Page range '{token}' is outside valid bounds (1-{total_pages}).",
                )
            for p in range(start - 1, end):
                if p not in seen:
                    seen.add(p)
                    indices.append(p)
        else:
            try:
                p = int(token)
            except ValueError as exc:
                raise ValidationError(
                    code="INVALID_PAGE_NUMBER",
                    message=f"Invalid page number '{token}'.",
                ) from exc
            if p < 1 or p > total_pages:
                raise ValidationError(
                    code="PAGE_OUT_OF_RANGE",
                    message=f"Page {p} is outside valid bounds (1-{total_pages}).",
                )
            if (p - 1) not in seen:
                seen.add(p - 1)
                indices.append(p - 1)

    if not indices:
        raise ValidationError(
            code="EMPTY_PAGE_SELECTION",
            message="At least one valid page must be selected.",
        )
    return indices


class PdfMergerProcessor:
    tool_id = "pdf-merger"
    allowed_mime_types = frozenset({"application/pdf"})

    def process(self, ctx: ProcessorContext) -> ProcessorResult:
        if len(ctx.files) < 2:
            raise ValidationError(
                code="INSUFFICIENT_FILES",
                message="PDF Merger requires at least 2 PDF files.",
            )
        if len(ctx.files) > 20:
            raise ValidationError(
                code="TOO_MANY_FILES",
                message="PDF Merger supports up to 20 PDF files per job.",
            )

        writer = PdfWriter()
        total_pages = 0
        for file_ref in ctx.files:
            if ctx.is_cancelled():
                raise ProcessingError(code="JOB_CANCELLED", message="Job was cancelled.")
            reader = _open_pdf(file_ref.path)
            for page in reader.pages:
                writer.add_page(page)
                total_pages += 1

        buf = io.BytesIO()
        writer.write(buf)
        data = buf.getvalue()
        return ProcessorResult(
            data=data,
            filename="merged.pdf",
            mime_type="application/pdf",
            extension=".pdf",
            metadata={"input_files": len(ctx.files), "total_pages": total_pages},
        )


class PdfSplitterProcessor:
    tool_id = "pdf-splitter"
    allowed_mime_types = frozenset({"application/pdf"})

    def process(self, ctx: ProcessorContext) -> ProcessorResult:
        if len(ctx.files) != 1:
            raise ValidationError(
                code="SINGLE_FILE_REQUIRED",
                message="PDF Splitter requires exactly 1 PDF file.",
            )

        reader = _open_pdf(ctx.files[0].path)
        total_pages = len(reader.pages)
        ranges_opt = ctx.options.get("ranges")

        zip_buf = io.BytesIO()
        parts_created = 0

        with zipfile.ZipFile(zip_buf, mode="w", compression=zipfile.ZIP_DEFLATED) as zf:
            if ranges_opt and isinstance(ranges_opt, str) and ranges_opt.strip():
                for idx, chunk in enumerate(ranges_opt.split(","), start=1):
                    if ctx.is_cancelled():
                        raise ProcessingError(code="JOB_CANCELLED", message="Job was cancelled.")
                    page_indices = _parse_page_spec(chunk.strip(), total_pages)
                    writer = PdfWriter()
                    for p in page_indices:
                        writer.add_page(reader.pages[p])
                    out = io.BytesIO()
                    writer.write(out)
                    zf.writestr(f"part_{idx:03d}.pdf", out.getvalue())
                    parts_created += 1
            else:
                for page_num, page in enumerate(reader.pages, start=1):
                    if ctx.is_cancelled():
                        raise ProcessingError(code="JOB_CANCELLED", message="Job was cancelled.")
                    writer = PdfWriter()
                    writer.add_page(page)
                    out = io.BytesIO()
                    writer.write(out)
                    zf.writestr(f"page_{page_num:03d}.pdf", out.getvalue())
                    parts_created += 1

        return ProcessorResult(
            data=zip_buf.getvalue(),
            filename="split_pages.zip",
            mime_type="application/zip",
            extension=".zip",
            metadata={"source_pages": total_pages, "parts_created": parts_created},
        )


class PdfCompressorProcessor:
    tool_id = "pdf-compressor"
    allowed_mime_types = frozenset({"application/pdf"})

    def process(self, ctx: ProcessorContext) -> ProcessorResult:
        if len(ctx.files) != 1:
            raise ValidationError(
                code="SINGLE_FILE_REQUIRED",
                message="PDF Compressor requires exactly 1 PDF file.",
            )

        quality = str(ctx.options.get("quality", "balanced")).lower()
        if quality not in {"light", "balanced", "aggressive"}:
            raise ValidationError(
                code="INVALID_OPTION",
                message="Option 'quality' must be one of: light, balanced, aggressive.",
            )

        source_file = ctx.files[0]
        reader = _open_pdf(source_file.path)
        writer = PdfWriter()

        for page in reader.pages:
            if ctx.is_cancelled():
                raise ProcessingError(code="JOB_CANCELLED", message="Job was cancelled.")
            writer.add_page(page)
        for page in writer.pages:
            page.compress_content_streams()

        if quality in {"balanced", "aggressive"}:
            writer.compress_identical_objects(remove_identicals=True, remove_orphans=True)
        if quality == "aggressive":
            writer.add_metadata({})

        buf = io.BytesIO()
        writer.write(buf)
        output_bytes = buf.getvalue()

        return ProcessorResult(
            data=output_bytes,
            filename=f"compressed_{Path(source_file.filename).stem}.pdf",
            mime_type="application/pdf",
            extension=".pdf",
            metadata={
                "quality": quality,
                "original_bytes": source_file.size_bytes,
                "output_bytes": len(output_bytes),
                "pages": len(writer.pages),
            },
        )


class PdfRotatorProcessor:
    tool_id = "pdf-rotator"
    allowed_mime_types = frozenset({"application/pdf"})

    def process(self, ctx: ProcessorContext) -> ProcessorResult:
        if len(ctx.files) != 1:
            raise ValidationError(
                code="SINGLE_FILE_REQUIRED",
                message="PDF Rotator requires exactly 1 PDF file.",
            )

        angle = ctx.options.get("angle", 90)
        if angle not in (90, 180, 270):
            raise ValidationError(
                code="INVALID_ANGLE",
                message="Rotation angle must be 90, 180, or 270 degrees.",
            )

        source_file = ctx.files[0]
        reader = _open_pdf(source_file.path)
        total_pages = len(reader.pages)
        pages_opt = ctx.options.get("pages")
        target_indices = (
            set(_parse_page_spec(pages_opt, total_pages))
            if isinstance(pages_opt, str) and pages_opt.strip()
            else set(range(total_pages))
        )

        writer = PdfWriter()
        for idx, page in enumerate(reader.pages):
            if ctx.is_cancelled():
                raise ProcessingError(code="JOB_CANCELLED", message="Job was cancelled.")
            if idx in target_indices:
                page.rotate(angle)
            writer.add_page(page)

        buf = io.BytesIO()
        writer.write(buf)
        return ProcessorResult(
            data=buf.getvalue(),
            filename=f"rotated_{Path(source_file.filename).stem}.pdf",
            mime_type="application/pdf",
            extension=".pdf",
            metadata={
                "angle": angle,
                "rotated_pages": len(target_indices),
                "total_pages": total_pages,
            },
        )


class PdfPageExtractorProcessor:
    tool_id = "pdf-page-extractor"
    allowed_mime_types = frozenset({"application/pdf"})

    def process(self, ctx: ProcessorContext) -> ProcessorResult:
        if len(ctx.files) != 1:
            raise ValidationError(
                code="SINGLE_FILE_REQUIRED",
                message="PDF Page Extractor requires exactly 1 PDF file.",
            )

        source_file = ctx.files[0]
        reader = _open_pdf(source_file.path)
        pages_spec = str(ctx.options.get("pages", "1"))
        indices = _parse_page_spec(pages_spec, len(reader.pages))

        writer = PdfWriter()
        for idx in indices:
            if ctx.is_cancelled():
                raise ProcessingError(code="JOB_CANCELLED", message="Job was cancelled.")
            writer.add_page(reader.pages[idx])

        buf = io.BytesIO()
        writer.write(buf)
        return ProcessorResult(
            data=buf.getvalue(),
            filename=f"extracted_{Path(source_file.filename).stem}.pdf",
            mime_type="application/pdf",
            extension=".pdf",
            metadata={
                "extracted_pages": len(indices),
                "source_pages": len(reader.pages),
            },
        )


class PdfMetadataStripperProcessor:
    tool_id = "pdf-metadata-stripper"
    allowed_mime_types = frozenset({"application/pdf"})

    def process(self, ctx: ProcessorContext) -> ProcessorResult:
        if len(ctx.files) != 1:
            raise ValidationError(
                code="SINGLE_FILE_REQUIRED",
                message="PDF Metadata Stripper requires exactly 1 PDF file.",
            )

        source_file = ctx.files[0]
        reader = _open_pdf(source_file.path)
        removed_keys = list(reader.metadata.keys()) if reader.metadata else []

        writer = PdfWriter()
        for page in reader.pages:
            writer.add_page(page)
        writer.add_metadata({})

        buf = io.BytesIO()
        writer.write(buf)
        return ProcessorResult(
            data=buf.getvalue(),
            filename=f"sanitized_{Path(source_file.filename).stem}.pdf",
            mime_type="application/pdf",
            extension=".pdf",
            metadata={"removed_metadata_fields": len(removed_keys)},
        )
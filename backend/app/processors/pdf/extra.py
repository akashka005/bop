from __future__ import annotations
import io
import json
from pathlib import Path
from PIL import Image, UnidentifiedImageError
from pypdf import PdfWriter
from app.core.exceptions import ProcessingError, ValidationError
from app.processors.base import ProcessorContext, ProcessorResult
from app.processors.pdf.processor import _open_pdf, _parse_page_spec

class PdfTextExtractorProcessor:
    tool_id = "pdf-text-extractor"
    allowed_mime_types = frozenset({"application/pdf"})

    def process(self, ctx: ProcessorContext) -> ProcessorResult:
        if len(ctx.files) != 1:
            raise ValidationError(
                code="SINGLE_FILE_REQUIRED",
                message="PDF Text Extractor requires exactly 1 PDF file.",
            )

        output_format = str(ctx.options.get("format", "txt")).lower()
        if output_format not in {"txt", "json"}:
            raise ValidationError(
                code="INVALID_OPTION",
                message="Option 'format' must be 'txt' or 'json'.",
            )

        source_file = ctx.files[0]
        reader = _open_pdf(source_file.path)
        pages_text: list[dict[str, object]] = []
        for idx, page in enumerate(reader.pages, start=1):
            if ctx.is_cancelled():
                raise ProcessingError(code="JOB_CANCELLED", message="Job was cancelled.")
            text = (page.extract_text() or "").strip()
            pages_text.append({"page": idx, "text": text, "chars": len(text)})

        total_chars = sum(int(p["chars"]) for p in pages_text)
        if output_format == "json":
            payload = json.dumps(
                {
                    "filename": source_file.filename,
                    "total_pages": len(pages_text),
                    "total_chars": total_chars,
                    "pages": pages_text,
                },
                indent=2,
            ).encode("utf-8")
            return ProcessorResult(
                data=payload,
                filename=f"{Path(source_file.filename).stem}_text.json",
                mime_type="application/json",
                extension=".json",
                metadata={"total_pages": len(pages_text), "total_chars": total_chars},
            )

        joined = "\n\n".join(f"--- Page {p['page']} ---\n{p['text']}" for p in pages_text)
        return ProcessorResult(
            data=joined.encode("utf-8"),
            filename=f"{Path(source_file.filename).stem}_text.txt",
            mime_type="text/plain",
            extension=".txt",
            metadata={"total_pages": len(pages_text), "total_chars": total_chars},
        )


class PdfPageCounterProcessor:
    tool_id = "pdf-page-counter"
    allowed_mime_types = frozenset({"application/pdf"})

    def process(self, ctx: ProcessorContext) -> ProcessorResult:
        if len(ctx.files) != 1:
            raise ValidationError(
                code="SINGLE_FILE_REQUIRED",
                message="PDF Page Counter requires exactly 1 PDF file.",
            )

        source_file = ctx.files[0]
        reader = _open_pdf(source_file.path)
        first = reader.pages[0].mediabox
        meta = {str(k): str(v)[:200] for k, v in (reader.metadata or {}).items()}
        report = {
            "filename": source_file.filename,
            "size_bytes": source_file.size_bytes,
            "page_count": len(reader.pages),
            "first_page_size_pt": [round(float(first.width), 2), round(float(first.height), 2)],
            "encrypted": reader.is_encrypted,
            "metadata": meta,
        }
        return ProcessorResult(
            data=json.dumps(report, indent=2).encode("utf-8"),
            filename=f"{Path(source_file.filename).stem}_info.json",
            mime_type="application/json",
            extension=".json",
            metadata={"page_count": len(reader.pages)},
        )


class PdfReverserProcessor:
    tool_id = "pdf-reverser"
    allowed_mime_types = frozenset({"application/pdf"})

    def process(self, ctx: ProcessorContext) -> ProcessorResult:
        if len(ctx.files) != 1:
            raise ValidationError(
                code="SINGLE_FILE_REQUIRED",
                message="PDF Reverser requires exactly 1 PDF file.",
            )

        source_file = ctx.files[0]
        reader = _open_pdf(source_file.path)
        writer = PdfWriter()
        for page in reversed(reader.pages):
            writer.add_page(page)

        buf = io.BytesIO()
        writer.write(buf)
        return ProcessorResult(
            data=buf.getvalue(),
            filename=f"reversed_{Path(source_file.filename).stem}.pdf",
            mime_type="application/pdf",
            extension=".pdf",
            metadata={"total_pages": len(reader.pages)},
        )


class PdfRemovePagesProcessor:
    tool_id = "pdf-remove-pages"
    allowed_mime_types = frozenset({"application/pdf"})

    def process(self, ctx: ProcessorContext) -> ProcessorResult:
        if len(ctx.files) != 1:
            raise ValidationError(
                code="SINGLE_FILE_REQUIRED",
                message="PDF Remove Pages requires exactly 1 PDF file.",
            )

        pages_spec = str(ctx.options.get("pages", "")).strip()
        if not pages_spec:
            raise ValidationError(
                code="MISSING_PAGES",
                message="Specify 1-based page numbers to remove via options.pages (e.g. '1,3-4').",
            )

        source_file = ctx.files[0]
        reader = _open_pdf(source_file.path)
        total = len(reader.pages)
        to_remove = set(_parse_page_spec(pages_spec, total))
        if len(to_remove) >= total:
            raise ValidationError(
                code="CANNOT_REMOVE_ALL_PAGES",
                message="Cannot remove every page from a PDF; at least one page must remain.",
            )

        writer = PdfWriter()
        kept = 0
        for idx, page in enumerate(reader.pages):
            if idx not in to_remove:
                writer.add_page(page)
                kept += 1

        buf = io.BytesIO()
        writer.write(buf)
        return ProcessorResult(
            data=buf.getvalue(),
            filename=f"trimmed_{Path(source_file.filename).stem}.pdf",
            mime_type="application/pdf",
            extension=".pdf",
            metadata={"removed_pages": len(to_remove), "remaining_pages": kept},
        )


class ImagesToPdfProcessor:
    tool_id = "images-to-pdf"
    allowed_mime_types = frozenset(
        {"image/png", "image/jpeg", "image/webp", "image/bmp", "image/tiff"}
    )

    def process(self, ctx: ProcessorContext) -> ProcessorResult:
        if not ctx.files:
            raise ValidationError(
                code="NO_IMAGES_PROVIDED",
                message="Images to PDF requires at least 1 image file.",
            )
        if len(ctx.files) > 30:
            raise ValidationError(
                code="TOO_MANY_FILES",
                message="Images to PDF supports up to 30 images per job.",
            )

        rgb_pages: list[Image.Image] = []
        for file_ref in ctx.files:
            if ctx.is_cancelled():
                raise ProcessingError(code="JOB_CANCELLED", message="Job was cancelled.")
            try:
                img = Image.open(file_ref.path)
                img.load()
                if img.mode in {"RGBA", "LA", "P"}:
                    bg = Image.new("RGB", img.size, (255, 255, 255))
                    rgba = img.convert("RGBA")
                    bg.paste(rgba, mask=rgba.split()[-1])
                    rgb_pages.append(bg)
                else:
                    rgb_pages.append(img.convert("RGB"))
            except (UnidentifiedImageError, OSError) as exc:
                raise ProcessingError(
                    code="CORRUPTED_IMAGE",
                    message=f"Unable to decode image '{file_ref.filename}'.",
                ) from exc

        buf = io.BytesIO()
        first, rest = rgb_pages[0], rgb_pages[1:]
        first.save(buf, format="PDF", save_all=True, append_images=rest)
        return ProcessorResult(
            data=buf.getvalue(),
            filename="notes_compiled.pdf",
            mime_type="application/pdf",
            extension=".pdf",
            metadata={"page_count": len(rgb_pages)},
        )


class PdfPasswordProtectProcessor:
    tool_id = "pdf-password-protect"
    allowed_mime_types = frozenset({"application/pdf"})

    def process(self, ctx: ProcessorContext) -> ProcessorResult:
        if len(ctx.files) != 1:
            raise ValidationError(
                code="SINGLE_FILE_REQUIRED",
                message="PDF Password Protect requires exactly 1 PDF file.",
            )

        password = str(ctx.options.get("password", ""))
        if len(password) < 4 or len(password) > 128:
            raise ValidationError(
                code="INVALID_PASSWORD",
                message="PDF password must be between 4 and 128 characters.",
            )

        source_file = ctx.files[0]
        reader = _open_pdf(source_file.path)
        writer = PdfWriter()
        for page in reader.pages:
            writer.add_page(page)
        writer.encrypt(user_password=password, algorithm="AES-256")

        buf = io.BytesIO()
        writer.write(buf)
        return ProcessorResult(
            data=buf.getvalue(),
            filename=f"protected_{Path(source_file.filename).stem}.pdf",
            mime_type="application/pdf",
            extension=".pdf",
            metadata={"encrypted": True, "algorithm": "AES-256", "pages": len(reader.pages)},
        )
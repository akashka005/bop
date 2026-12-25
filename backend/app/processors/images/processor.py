from __future__ import annotations
import base64
import io
import json
from pathlib import Path
from typing import Any
from PIL import ExifTags, Image, UnidentifiedImageError
from app.core.exceptions import ProcessingError, ValidationError
from app.processors.base import ProcessorContext, ProcessorResult
Image.MAX_IMAGE_PIXELS = 50_000_000

_FORMAT_TO_MIME = {
    "PNG": ("image/png", ".png"),
    "JPEG": ("image/jpeg", ".jpg"),
    "WEBP": ("image/webp", ".webp"),
    "BMP": ("image/bmp", ".bmp"),
    "GIF": ("image/gif", ".gif"),
}


def _open_image(path: Path) -> Image.Image:
    try:
        img = Image.open(path)
        img.load()
        return img
    except Image.DecompressionBombError as exc:
        raise ProcessingError(
            code="IMAGE_DECOMPRESSION_BOMB",
            message="Image dimensions exceed safe pixel limits.",
        ) from exc
    except (UnidentifiedImageError, OSError) as exc:
        raise ProcessingError(
            code="CORRUPTED_IMAGE",
            message="The uploaded image is corrupted or cannot be decoded.",
        ) from exc


def _prepare_for_format(img: Image.Image, target_fmt: str) -> Image.Image:
    if target_fmt in {"JPEG", "BMP"} and img.mode in {"RGBA", "LA", "P"}:
        background = Image.new("RGB", img.size, (255, 255, 255))
        converted = img.convert("RGBA")
        background.paste(converted, mask=converted.split()[-1])
        return background
    if target_fmt == "JPEG" and img.mode != "RGB":
        return img.convert("RGB")
    return img


class ImageResizerProcessor:
    tool_id = "image-resizer"
    allowed_mime_types = frozenset(
        {"image/png", "image/jpeg", "image/webp", "image/bmp", "image/gif"}
    )

    def process(self, ctx: ProcessorContext) -> ProcessorResult:
        if len(ctx.files) != 1:
            raise ValidationError(
                code="SINGLE_FILE_REQUIRED",
                message="Image Resizer requires exactly 1 image file.",
            )

        width = ctx.options.get("width")
        height = ctx.options.get("height")
        keep_aspect = bool(ctx.options.get("keep_aspect_ratio", True))

        if width is None and height is None:
            raise ValidationError(
                code="MISSING_DIMENSIONS",
                message="Provide at least 'width' or 'height' in options.",
            )

        source_file = ctx.files[0]
        img = _open_image(source_file.path)
        orig_w, orig_h = img.size

        try:
            target_w = int(width) if width is not None else None
            target_h = int(height) if height is not None else None
        except (TypeError, ValueError) as exc:
            raise ValidationError(
                code="INVALID_DIMENSIONS",
                message="Width and height must be positive integers.",
            ) from exc

        if (target_w is not None and not (1 <= target_w <= 10000)) or (
            target_h is not None and not (1 <= target_h <= 10000)
        ):
            raise ValidationError(
                code="INVALID_DIMENSIONS",
                message="Width and height must be between 1 and 10000 pixels.",
            )

        if target_w and target_h:
            if keep_aspect:
                img.thumbnail((target_w, target_h), Image.Resampling.LANCZOS)
                resized = img
            else:
                resized = img.resize((target_w, target_h), Image.Resampling.LANCZOS)
        elif target_w:
            calc_h = max(1, round(orig_h * (target_w / orig_w)))
            resized = img.resize((target_w, calc_h), Image.Resampling.LANCZOS)
        else:
            assert target_h is not None
            calc_w = max(1, round(orig_w * (target_h / orig_h)))
            resized = img.resize((calc_w, target_h), Image.Resampling.LANCZOS)

        fmt = (img.format or "PNG").upper()
        if fmt not in _FORMAT_TO_MIME:
            fmt = "PNG"
        mime_type, ext = _FORMAT_TO_MIME[fmt]

        buf = io.BytesIO()
        _prepare_for_format(resized, fmt).save(buf, format=fmt)
        return ProcessorResult(
            data=buf.getvalue(),
            filename=f"resized_{Path(source_file.filename).stem}{ext}",
            mime_type=mime_type,
            extension=ext,
            metadata={
                "original_size": [orig_w, orig_h],
                "output_size": list(resized.size),
                "format": fmt,
            },
        )


class ImageCompressorProcessor:
    tool_id = "image-compressor"
    allowed_mime_types = frozenset({"image/png", "image/jpeg", "image/webp"})

    def process(self, ctx: ProcessorContext) -> ProcessorResult:
        if len(ctx.files) != 1:
            raise ValidationError(
                code="SINGLE_FILE_REQUIRED",
                message="Image Compressor requires exactly 1 image file.",
            )

        quality = ctx.options.get("quality", 75)
        if not isinstance(quality, int) or not (10 <= quality <= 95):
            raise ValidationError(
                code="INVALID_QUALITY",
                message="Option 'quality' must be an integer between 10 and 95.",
            )

        source_file = ctx.files[0]
        img = _open_image(source_file.path)
        fmt = (img.format or "JPEG").upper()
        if fmt not in {"PNG", "JPEG", "WEBP"}:
            fmt = "WEBP"
        mime_type, ext = _FORMAT_TO_MIME[fmt]

        buf = io.BytesIO()
        prepared = _prepare_for_format(img, fmt)
        if fmt == "PNG":
            prepared.save(buf, format="PNG", optimize=True, compress_level=9)
        else:
            prepared.save(buf, format=fmt, quality=quality, optimize=True)

        data = buf.getvalue()
        return ProcessorResult(
            data=data,
            filename=f"compressed_{Path(source_file.filename).stem}{ext}",
            mime_type=mime_type,
            extension=ext,
            metadata={
                "quality": quality,
                "original_bytes": source_file.size_bytes,
                "output_bytes": len(data),
            },
        )


class ImageCropperProcessor:
    tool_id = "image-cropper"
    allowed_mime_types = frozenset(
        {"image/png", "image/jpeg", "image/webp", "image/bmp"}
    )

    def process(self, ctx: ProcessorContext) -> ProcessorResult:
        if len(ctx.files) != 1:
            raise ValidationError(
                code="SINGLE_FILE_REQUIRED",
                message="Image Cropper requires exactly 1 image file.",
            )

        source_file = ctx.files[0]
        img = _open_image(source_file.path)
        w, h = img.size

        try:
            left = int(ctx.options.get("left", 0))
            top = int(ctx.options.get("top", 0))
            right = int(ctx.options.get("right", w))
            bottom = int(ctx.options.get("bottom", h))
        except (TypeError, ValueError) as exc:
            raise ValidationError(
                code="INVALID_CROP_BOX",
                message="Crop coordinates must be integers.",
            ) from exc

        if left < 0 or top < 0 or right > w or bottom > h or left >= right or top >= bottom:
            raise ValidationError(
                code="INVALID_CROP_BOX",
                message=(
                    f"Crop box ({left}, {top}, {right}, {bottom}) is outside "
                    f"image bounds ({w}x{h})."
                ),
            )

        cropped = img.crop((left, top, right, bottom))
        fmt = (img.format or "PNG").upper()
        if fmt not in _FORMAT_TO_MIME:
            fmt = "PNG"
        mime_type, ext = _FORMAT_TO_MIME[fmt]

        buf = io.BytesIO()
        _prepare_for_format(cropped, fmt).save(buf, format=fmt)
        return ProcessorResult(
            data=buf.getvalue(),
            filename=f"cropped_{Path(source_file.filename).stem}{ext}",
            mime_type=mime_type,
            extension=ext,
            metadata={"crop_box": [left, top, right, bottom], "output_size": list(cropped.size)},
        )


class ImageConverterProcessor:
    tool_id = "image-converter"
    allowed_mime_types = frozenset(
        {"image/png", "image/jpeg", "image/webp", "image/bmp", "image/gif", "image/tiff"}
    )

    def process(self, ctx: ProcessorContext) -> ProcessorResult:
        if len(ctx.files) != 1:
            raise ValidationError(
                code="SINGLE_FILE_REQUIRED",
                message="Image Converter requires exactly 1 image file.",
            )

        target_raw = str(ctx.options.get("target_format", "webp")).upper()
        if target_raw == "JPG":
            target_raw = "JPEG"
        if target_raw not in _FORMAT_TO_MIME:
            raise ValidationError(
                code="UNSUPPORTED_TARGET_FORMAT",
                message=f"Unsupported target format '{target_raw}'.",
                details={"supported_formats": ["png", "jpeg", "webp", "bmp", "gif"]},
            )

        quality = int(ctx.options.get("quality", 85))
        if not (10 <= quality <= 100):
            raise ValidationError(
                code="INVALID_QUALITY",
                message="Quality must be between 10 and 100.",
            )

        source_file = ctx.files[0]
        img = _open_image(source_file.path)
        mime_type, ext = _FORMAT_TO_MIME[target_raw]
        prepared = _prepare_for_format(img, target_raw)

        buf = io.BytesIO()
        save_kwargs: dict[str, Any] = {}
        if target_raw in {"JPEG", "WEBP"}:
            save_kwargs["quality"] = quality
        prepared.save(buf, format=target_raw, **save_kwargs)

        return ProcessorResult(
            data=buf.getvalue(),
            filename=f"{Path(source_file.filename).stem}{ext}",
            mime_type=mime_type,
            extension=ext,
            metadata={"source_format": img.format, "target_format": target_raw},
        )


class ImageToBase64Processor:
    tool_id = "image-to-base64"
    allowed_mime_types = frozenset({"image/png", "image/jpeg", "image/webp", "image/gif"})

    def process(self, ctx: ProcessorContext) -> ProcessorResult:
        if len(ctx.files) != 1:
            raise ValidationError(
                code="SINGLE_FILE_REQUIRED",
                message="Image to Base64 requires exactly 1 image file.",
            )

        source_file = ctx.files[0]
        raw = source_file.path.read_bytes()
        encoded = base64.b64encode(raw).decode("ascii")
        data_uri = f"data:{source_file.mime_type};base64,{encoded}"
        return ProcessorResult(
            data=data_uri.encode("utf-8"),
            filename=f"{Path(source_file.filename).stem}.base64.txt",
            mime_type="text/plain",
            extension=".txt",
            metadata={"base64_length": len(encoded), "source_mime": source_file.mime_type},
        )


class ImageMetadataViewerProcessor:
    tool_id = "image-metadata-viewer"
    allowed_mime_types = frozenset(
        {"image/png", "image/jpeg", "image/webp", "image/gif", "image/tiff", "image/bmp"}
    )

    def process(self, ctx: ProcessorContext) -> ProcessorResult:
        if len(ctx.files) != 1:
            raise ValidationError(
                code="SINGLE_FILE_REQUIRED",
                message="Image Metadata Viewer requires exactly 1 image file.",
            )

        source_file = ctx.files[0]
        img = _open_image(source_file.path)
        exif_clean: dict[str, str] = {}
        raw_exif = img.getexif()
        if raw_exif:
            for tag_id, value in raw_exif.items():
                tag_name = str(ExifTags.TAGS.get(tag_id, tag_id))
                exif_clean[tag_name] = str(value)[:200]

        report = {
            "filename": source_file.filename,
            "mime_type": source_file.mime_type,
            "size_bytes": source_file.size_bytes,
            "format": img.format,
            "mode": img.mode,
            "width": img.size[0],
            "height": img.size[1],
            "exif": exif_clean,
        }
        payload = json.dumps(report, indent=2).encode("utf-8")
        return ProcessorResult(
            data=payload,
            filename=f"{Path(source_file.filename).stem}_metadata.json",
            mime_type="application/json",
            extension=".json",
            metadata={"width": img.size[0], "height": img.size[1], "exif_fields": len(exif_clean)},
        )
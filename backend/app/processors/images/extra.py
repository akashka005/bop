from __future__ import annotations
import io
import json
import zipfile
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter, ImageOps
from app.core.exceptions import ValidationError
from app.processors.base import ProcessorContext, ProcessorResult
from app.processors.images.processor import _FORMAT_TO_MIME, _open_image, _prepare_for_format

_SOCIAL_PRESETS: dict[str, tuple[int, int]] = {
    "instagram-square": (1080, 1080),
    "instagram-story": (1080, 1920),
    "youtube-thumbnail": (1280, 720),
    "linkedin-banner": (1584, 396),
    "x-header": (1500, 500),
    "og-card": (1200, 630),
}


class ImageRotatorProcessor:
    tool_id = "image-rotator"
    allowed_mime_types = frozenset(
        {"image/png", "image/jpeg", "image/webp", "image/bmp", "image/gif"}
    )

    def process(self, ctx: ProcessorContext) -> ProcessorResult:
        if len(ctx.files) != 1:
            raise ValidationError(
                code="SINGLE_FILE_REQUIRED",
                message="Image Rotator requires exactly 1 image file.",
            )

        angle = int(ctx.options.get("angle", 90))
        flip = str(ctx.options.get("flip", "none")).lower()
        if flip not in {"none", "horizontal", "vertical"}:
            raise ValidationError(
                code="INVALID_OPTION",
                message="Option 'flip' must be 'none', 'horizontal', or 'vertical'.",
            )

        source_file = ctx.files[0]
        img = _open_image(source_file.path)
        out = img.rotate(-angle, expand=True) if angle % 360 != 0 else img.copy()
        if flip == "horizontal":
            out = ImageOps.mirror(out)
        elif flip == "vertical":
            out = ImageOps.flip(out)

        fmt = (img.format or "PNG").upper()
        if fmt not in _FORMAT_TO_MIME:
            fmt = "PNG"
        mime_type, ext = _FORMAT_TO_MIME[fmt]
        buf = io.BytesIO()
        _prepare_for_format(out, fmt).save(buf, format=fmt)
        return ProcessorResult(
            data=buf.getvalue(),
            filename=f"rotated_{Path(source_file.filename).stem}{ext}",
            mime_type=mime_type,
            extension=ext,
            metadata={"angle": angle, "flip": flip, "output_size": list(out.size)},
        )


class ImageFiltersProcessor:
    tool_id = "image-filters"
    allowed_mime_types = frozenset({"image/png", "image/jpeg", "image/webp", "image/bmp"})

    def process(self, ctx: ProcessorContext) -> ProcessorResult:
        if len(ctx.files) != 1:
            raise ValidationError(
                code="SINGLE_FILE_REQUIRED",
                message="Image Filters requires exactly 1 image file.",
            )

        effect = str(ctx.options.get("filter", "grayscale")).lower()
        allowed = {"grayscale", "blur", "sharpen", "contour", "invert", "sepia"}
        if effect not in allowed:
            raise ValidationError(
                code="INVALID_FILTER",
                message=f"Unsupported filter '{effect}'.",
                details={"supported_filters": sorted(allowed)},
            )

        source_file = ctx.files[0]
        img = _open_image(source_file.path)
        rgb = img.convert("RGB")

        if effect == "grayscale":
            out = ImageOps.grayscale(rgb).convert("RGB")
        elif effect == "blur":
            radius = float(ctx.options.get("radius", 3.0))
            out = rgb.filter(ImageFilter.GaussianBlur(radius=max(0.5, min(radius, 25.0))))
        elif effect == "sharpen":
            out = rgb.filter(ImageFilter.SHARPEN)
        elif effect == "contour":
            out = rgb.filter(ImageFilter.CONTOUR)
        elif effect == "invert":
            out = ImageOps.invert(rgb)
        else:
            gray = ImageOps.grayscale(rgb)
            out = ImageOps.colorize(gray, black="#2b1d0e", white="#f5e6c8")

        fmt = (img.format or "PNG").upper()
        if fmt not in _FORMAT_TO_MIME:
            fmt = "PNG"
        mime_type, ext = _FORMAT_TO_MIME[fmt]
        buf = io.BytesIO()
        _prepare_for_format(out, fmt).save(buf, format=fmt)
        return ProcessorResult(
            data=buf.getvalue(),
            filename=f"{effect}_{Path(source_file.filename).stem}{ext}",
            mime_type=mime_type,
            extension=ext,
            metadata={"filter": effect},
        )


class ImageWatermarkProcessor:
    tool_id = "image-watermark"
    allowed_mime_types = frozenset({"image/png", "image/jpeg", "image/webp"})

    def process(self, ctx: ProcessorContext) -> ProcessorResult:
        if len(ctx.files) != 1:
            raise ValidationError(
                code="SINGLE_FILE_REQUIRED",
                message="Image Watermark requires exactly 1 image file.",
            )

        watermark_text = str(ctx.options.get("text", "")).strip()
        if not watermark_text or len(watermark_text) > 100:
            raise ValidationError(
                code="INVALID_WATERMARK_TEXT",
                message="Option 'text' must be 1 to 100 characters.",
            )

        opacity = int(ctx.options.get("opacity", 140))
        opacity = max(20, min(opacity, 255))
        position = str(ctx.options.get("position", "bottom-right")).lower()

        source_file = ctx.files[0]
        img = _open_image(source_file.path).convert("RGBA")
        overlay = Image.new("RGBA", img.size, (0, 0, 0, 0))
        draw = ImageDraw.Draw(overlay)
        bbox = draw.textbbox((0, 0), watermark_text)
        tw, th = bbox[2] - bbox[0], bbox[3] - bbox[1]
        margin = 16

        if position == "center":
            xy = ((img.width - tw) // 2, (img.height - th) // 2)
        elif position == "top-left":
            xy = (margin, margin)
        else:
            xy = (max(margin, img.width - tw - margin), max(margin, img.height - th - margin))

        draw.text((xy[0] + 1, xy[1] + 1), watermark_text, fill=(0, 0, 0, opacity))
        draw.text(xy, watermark_text, fill=(255, 255, 255, opacity))
        composited = Image.alpha_composite(img, overlay)

        buf = io.BytesIO()
        composited.save(buf, format="PNG")
        return ProcessorResult(
            data=buf.getvalue(),
            filename=f"watermarked_{Path(source_file.filename).stem}.png",
            mime_type="image/png",
            extension=".png",
            metadata={"position": position, "opacity": opacity},
        )


class ImageStripExifProcessor:
    tool_id = "image-strip-exif"
    allowed_mime_types = frozenset({"image/png", "image/jpeg", "image/webp"})

    def process(self, ctx: ProcessorContext) -> ProcessorResult:
        if len(ctx.files) != 1:
            raise ValidationError(
                code="SINGLE_FILE_REQUIRED",
                message="Image EXIF Stripper requires exactly 1 image file.",
            )

        source_file = ctx.files[0]
        img = _open_image(source_file.path)
        exif_count = len(img.getexif())
        clean = Image.new(img.mode, img.size)
        clean.putdata(list(img.getdata()))

        fmt = (img.format or "PNG").upper()
        if fmt not in _FORMAT_TO_MIME:
            fmt = "PNG"
        mime_type, ext = _FORMAT_TO_MIME[fmt]
        buf = io.BytesIO()
        _prepare_for_format(clean, fmt).save(buf, format=fmt)
        return ProcessorResult(
            data=buf.getvalue(),
            filename=f"clean_{Path(source_file.filename).stem}{ext}",
            mime_type=mime_type,
            extension=ext,
            metadata={"exif_fields_removed": exif_count},
        )


class FaviconGeneratorProcessor:
    tool_id = "favicon-generator"
    allowed_mime_types = frozenset({"image/png", "image/jpeg", "image/webp"})

    def process(self, ctx: ProcessorContext) -> ProcessorResult:
        if len(ctx.files) != 1:
            raise ValidationError(
                code="SINGLE_FILE_REQUIRED",
                message="Favicon Generator requires exactly 1 image file.",
            )

        source_file = ctx.files[0]
        img = _open_image(source_file.path).convert("RGBA")
        sizes = [16, 32, 48, 180, 512]
        zip_buf = io.BytesIO()

        with zipfile.ZipFile(zip_buf, mode="w", compression=zipfile.ZIP_DEFLATED) as zf:
            for sz in sizes:
                icon = ImageOps.fit(img, (sz, sz), method=Image.Resampling.LANCZOS)
                out = io.BytesIO()
                icon.save(out, format="PNG")
                zf.writestr(f"favicon-{sz}x{sz}.png", out.getvalue())

            ico_buf = io.BytesIO()
            img.save(ico_buf, format="ICO", sizes=[(16, 16), (32, 32), (48, 48)])
            zf.writestr("favicon.ico", ico_buf.getvalue())

        return ProcessorResult(
            data=zip_buf.getvalue(),
            filename="favicons.zip",
            mime_type="application/zip",
            extension=".zip",
            metadata={"sizes": sizes, "includes_ico": True},
        )


class ImagePaletteExtractorProcessor:
    tool_id = "image-palette-extractor"
    allowed_mime_types = frozenset({"image/png", "image/jpeg", "image/webp"})

    def process(self, ctx: ProcessorContext) -> ProcessorResult:
        if len(ctx.files) != 1:
            raise ValidationError(
                code="SINGLE_FILE_REQUIRED",
                message="Image Palette Extractor requires exactly 1 image file.",
            )

        count = int(ctx.options.get("colors", 6))
        count = max(2, min(count, 16))
        source_file = ctx.files[0]
        img = _open_image(source_file.path).convert("RGB")
        small = img.resize((100, 100), Image.Resampling.BILINEAR)
        quantized = small.quantize(colors=count, method=Image.Quantize.MEDIANCUT)
        palette = quantized.getpalette() or []
        color_counts = sorted(quantized.getcolors() or [], reverse=True)

        colors: list[dict[str, object]] = []
        total_px = sum(c for c, _ in color_counts) or 1
        for px_count, idx in color_counts[:count]:
            r, g, b = palette[idx * 3 : idx * 3 + 3]
            colors.append(
                {
                    "hex": f"#{r:02x}{g:02x}{b:02x}",
                    "rgb": [r, g, b],
                    "percentage": round((px_count / total_px) * 100.0, 2),
                }
            )

        return ProcessorResult(
            data=json.dumps({"colors": colors}, indent=2).encode("utf-8"),
            filename=f"{Path(source_file.filename).stem}_palette.json",
            mime_type="application/json",
            extension=".json",
            metadata={"colors_extracted": len(colors)},
        )


class SocialImageResizerProcessor:
    tool_id = "social-image-resizer"
    allowed_mime_types = frozenset({"image/png", "image/jpeg", "image/webp"})

    def process(self, ctx: ProcessorContext) -> ProcessorResult:
        if len(ctx.files) != 1:
            raise ValidationError(
                code="SINGLE_FILE_REQUIRED",
                message="Social Image Resizer requires exactly 1 image file.",
            )

        preset = str(ctx.options.get("preset", "og-card")).lower()
        if preset not in _SOCIAL_PRESETS:
            raise ValidationError(
                code="INVALID_PRESET",
                message=f"Unsupported social preset '{preset}'.",
                details={"supported_presets": sorted(_SOCIAL_PRESETS.keys())},
            )

        target_size = _SOCIAL_PRESETS[preset]
        source_file = ctx.files[0]
        img = _open_image(source_file.path)
        fitted = ImageOps.fit(img.convert("RGB"), target_size, method=Image.Resampling.LANCZOS)

        buf = io.BytesIO()
        fitted.save(buf, format="JPEG", quality=88, optimize=True)
        return ProcessorResult(
            data=buf.getvalue(),
            filename=f"{preset}_{Path(source_file.filename).stem}.jpg",
            mime_type="image/jpeg",
            extension=".jpg",
            metadata={"preset": preset, "output_size": list(target_size)},
        )
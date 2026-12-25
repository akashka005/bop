from __future__ import annotations
import io
import qrcode
import qrcode.image.svg
from app.core.exceptions import ValidationError
from app.processors.base import ProcessorContext, ProcessorResult

class QrGeneratorProcessor:
    tool_id = "qr-generator"
    allowed_mime_types = frozenset({"text/plain"})

    def process(self, ctx: ProcessorContext) -> ProcessorResult:
        payload = ctx.text
        if not payload or not payload.strip():
            raise ValidationError(
                code="MISSING_QR_PAYLOAD",
                message="QR Generator requires non-empty 'input.text'.",
            )
        if len(payload) > 2048:
            raise ValidationError(
                code="QR_PAYLOAD_TOO_LONG",
                message="QR payload cannot exceed 2048 characters.",
            )

        fmt = str(ctx.options.get("format", "png")).lower()
        if fmt not in {"png", "svg"}:
            raise ValidationError(
                code="INVALID_QR_FORMAT",
                message="Option 'format' must be 'png' or 'svg'.",
            )

        box_size = int(ctx.options.get("box_size", 10))
        border = int(ctx.options.get("border", 4))
        if not (2 <= box_size <= 30) or not (1 <= border <= 10):
            raise ValidationError(
                code="INVALID_QR_DIMENSIONS",
                message="box_size must be 2..30 and border must be 1..10.",
            )

        qr = qrcode.QRCode(
            version=None,
            error_correction=qrcode.constants.ERROR_CORRECT_M,
            box_size=box_size,
            border=border,
        )
        qr.add_data(payload)
        qr.make(fit=True)

        buf = io.BytesIO()
        if fmt == "svg":
            img = qr.make_image(image_factory=qrcode.image.svg.SvgPathImage)
            img.save(buf)
            return ProcessorResult(
                data=buf.getvalue(),
                filename="qrcode.svg",
                mime_type="image/svg+xml",
                extension=".svg",
                metadata={"format": "svg", "payload_chars": len(payload)},
            )

        img = qr.make_image(fill_color="black", back_color="white")
        img.save(buf, format="PNG")
        return ProcessorResult(
            data=buf.getvalue(),
            filename="qrcode.png",
            mime_type="image/png",
            extension=".png",
            metadata={"format": "png", "payload_chars": len(payload)},
        )
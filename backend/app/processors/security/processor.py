from __future__ import annotations
import hashlib
import io
import json
import math
import string
import zipfile
from urllib.parse import parse_qsl, urlencode, urlparse, urlunparse
import qrcode
import qrcode.image.svg
from app.core.exceptions import ValidationError
from app.core.security import sanitize_filename
from app.processors.base import ProcessorContext, ProcessorResult

def _render_qr(payload: str, fmt: str = "png") -> tuple[bytes, str, str]:
    qr = qrcode.QRCode(
        version=None,
        error_correction=qrcode.constants.ERROR_CORRECT_M,
        box_size=10,
        border=4,
    )
    qr.add_data(payload)
    qr.make(fit=True)
    buf = io.BytesIO()
    if fmt == "svg":
        qr.make_image(image_factory=qrcode.image.svg.SvgPathImage).save(buf)
        return buf.getvalue(), "image/svg+xml", ".svg"
    qr.make_image(fill_color="black", back_color="white").save(buf, format="PNG")
    return buf.getvalue(), "image/png", ".png"


class FileChecksumProcessor:
    tool_id = "file-checksum"
    allowed_mime_types: frozenset[str] = frozenset()
    def process(self, ctx: ProcessorContext) -> ProcessorResult:
        if len(ctx.files) != 1:
            raise ValidationError(
                code="SINGLE_FILE_REQUIRED",
                message="File Checksum requires exactly 1 uploaded file.",
            )

        source = ctx.files[0]
        data = source.path.read_bytes()
        report = {
            "filename": source.filename,
            "size_bytes": source.size_bytes,
            "hashes": {
                "md5": hashlib.md5(data, usedforsecurity=False).hexdigest(),
                "sha1": hashlib.sha1(data, usedforsecurity=False).hexdigest(),
                "sha256": hashlib.sha256(data).hexdigest(),
                "sha512": hashlib.sha512(data).hexdigest(),
            },
        }
        return ProcessorResult(
            data=json.dumps(report, indent=2).encode("utf-8"),
            filename=f"{sanitize_filename(source.filename)}_checksums.json",
            mime_type="application/json",
            extension=".json",
            metadata={"size_bytes": source.size_bytes},
        )


class WifiQrGeneratorProcessor:
    tool_id = "wifi-qr-generator"
    allowed_mime_types = frozenset({"text/plain"})

    def process(self, ctx: ProcessorContext) -> ProcessorResult:
        ssid = str(ctx.options.get("ssid", "")).strip()
        if not ssid:
            raise ValidationError(code="MISSING_SSID", message="Option 'ssid' is required.")

        password = str(ctx.options.get("password", ""))
        encryption = str(ctx.options.get("encryption", "WPA")).upper()
        if encryption not in {"WPA", "WEP", "NOPASS"}:
            raise ValidationError(
                code="INVALID_ENCRYPTION",
                message="Option 'encryption' must be WPA, WEP, or nopass.",
            )
        hidden = "true" if ctx.options.get("hidden", False) else "false"
        fmt = str(ctx.options.get("format", "png")).lower()

        esc_ssid = ssid.replace("\\", "\\\\").replace(";", "\\;").replace(":", "\\:")
        esc_pwd = password.replace("\\", "\\\\").replace(";", "\\;").replace(":", "\\:")
        payload = f"WIFI:T:{encryption};S:{esc_ssid};P:{esc_pwd};H:{hidden};;"

        data, mime, ext = _render_qr(payload, fmt=fmt)
        return ProcessorResult(
            data=data,
            filename=f"wifi_qr{ext}",
            mime_type=mime,
            extension=ext,
            metadata={"encryption": encryption, "format": fmt},
        )


class VcardQrGeneratorProcessor:
    tool_id = "vcard-qr-generator"
    allowed_mime_types = frozenset({"text/plain"})

    def process(self, ctx: ProcessorContext) -> ProcessorResult:
        full_name = str(ctx.options.get("full_name", "")).strip()
        if not full_name:
            raise ValidationError(
                code="MISSING_NAME", message="Option 'full_name' is required for vCard QR."
            )
        phone = str(ctx.options.get("phone", "")).strip()
        email = str(ctx.options.get("email", "")).strip()
        org = str(ctx.options.get("organization", "")).strip()
        fmt = str(ctx.options.get("format", "png")).lower()

        lines = ["BEGIN:VCARD", "VERSION:3.0", f"FN:{full_name}"]
        if org:
            lines.append(f"ORG:{org}")
        if phone:
            lines.append(f"TEL:{phone}")
        if email:
            lines.append(f"EMAIL:{email}")
        lines.append("END:VCARD")

        data, mime, ext = _render_qr("\n".join(lines), fmt=fmt)
        return ProcessorResult(
            data=data,
            filename=f"contact_qr{ext}",
            mime_type=mime,
            extension=ext,
            metadata={"format": fmt},
        )


class UtmBuilderProcessor:
    tool_id = "utm-builder"
    allowed_mime_types = frozenset({"text/plain"})

    def process(self, ctx: ProcessorContext) -> ProcessorResult:
        base_url = str(ctx.options.get("url", "")).strip()
        parsed = urlparse(base_url)
        if parsed.scheme not in {"http", "https"} or not parsed.netloc:
            raise ValidationError(
                code="INVALID_URL",
                message="Option 'url' must be a valid http:// or https:// URL.",
            )

        utm_fields = {
            "utm_source": str(ctx.options.get("source", "")).strip(),
            "utm_medium": str(ctx.options.get("medium", "")).strip(),
            "utm_campaign": str(ctx.options.get("campaign", "")).strip(),
            "utm_term": str(ctx.options.get("term", "")).strip(),
            "utm_content": str(ctx.options.get("content", "")).strip(),
        }
        if not utm_fields["utm_source"]:
            raise ValidationError(
                code="MISSING_UTM_SOURCE",
                message="Option 'source' (utm_source) is required.",
            )

        existing = dict(parse_qsl(parsed.query))
        for k, v in utm_fields.items():
            if v:
                existing[k] = v

        final_url = urlunparse(parsed._replace(query=urlencode(existing)))
        report = {"base_url": base_url, "utm_url": final_url, "parameters": existing}
        return ProcessorResult(
            data=json.dumps(report, indent=2).encode("utf-8"),
            filename="utm_link.json",
            mime_type="application/json",
            extension=".json",
            metadata={"utm_source": utm_fields["utm_source"]},
        )


class PasswordStrengthAuditProcessor:
    tool_id = "password-strength-audit"
    allowed_mime_types = frozenset({"text/plain"})

    def process(self, ctx: ProcessorContext) -> ProcessorResult:
        pwd = ctx.text or ""
        if not pwd:
            raise ValidationError(
                code="EMPTY_PASSWORD",
                message="Provide a candidate string in 'input.text' to audit.",
            )

        has_lower = any(c in string.ascii_lowercase for c in pwd)
        has_upper = any(c in string.ascii_uppercase for c in pwd)
        has_digit = any(c in string.digits for c in pwd)
        has_symbol = any(c in string.punctuation for c in pwd)

        charset = (
            (26 if has_lower else 0)
            + (26 if has_upper else 0)
            + (10 if has_digit else 0)
            + (32 if has_symbol else 0)
        )
        charset = max(charset, 1)
        entropy = round(len(pwd) * math.log2(charset), 2)

        rating = (
            "Very Strong"
            if entropy >= 80
            else "Strong"
            if entropy >= 60
            else "Moderate"
            if entropy >= 40
            else "Weak"
        )
        tips: list[str] = []
        if len(pwd) < 12:
            tips.append("Increase length to at least 12-16 characters.")
        if not has_upper:
            tips.append("Add uppercase letters.")
        if not has_digit:
            tips.append("Add digits.")
        if not has_symbol:
            tips.append("Add symbols or use a 4+ word random passphrase.")

        report = {
            "length": len(pwd),
            "entropy_bits": entropy,
            "rating": rating,
            "character_classes": {
                "lowercase": has_lower,
                "uppercase": has_upper,
                "digits": has_digit,
                "symbols": has_symbol,
            },
            "recommendations": tips,
        }
        return ProcessorResult(
            data=json.dumps(report, indent=2).encode("utf-8"),
            filename="password_audit.json",
            mime_type="application/json",
            extension=".json",
            metadata={"rating": rating, "entropy_bits": entropy},
        )


class ZipBundlerProcessor:
    tool_id = "zip-bundler"
    allowed_mime_types: frozenset[str] = frozenset()

    def process(self, ctx: ProcessorContext) -> ProcessorResult:
        if not ctx.files:
            raise ValidationError(
                code="NO_FILES_PROVIDED",
                message="ZIP Bundler requires at least 1 uploaded file.",
            )
        if len(ctx.files) > 30:
            raise ValidationError(
                code="TOO_MANY_FILES",
                message="ZIP Bundler supports up to 30 files per job.",
            )

        buf = io.BytesIO()
        used_names: set[str] = set()
        with zipfile.ZipFile(buf, mode="w", compression=zipfile.ZIP_DEFLATED) as zf:
            for idx, f in enumerate(ctx.files, start=1):
                name = sanitize_filename(f.filename, fallback=f"file_{idx}")
                if name in used_names:
                    name = f"{idx}_{name}"
                used_names.add(name)
                zf.writestr(name, f.path.read_bytes())

        return ProcessorResult(
            data=buf.getvalue(),
            filename="bop_bundle.zip",
            mime_type="application/zip",
            extension=".zip",
            metadata={"file_count": len(ctx.files)},
        )

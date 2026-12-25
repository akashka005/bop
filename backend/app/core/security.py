from __future__ import annotations
import base64
import hashlib
import hmac
import io
import json
import re
import secrets
import time
import zipfile
from dataclasses import dataclass
from pathlib import Path
from typing import Any

from app.core.exceptions import (
    ProcessingError,
    UnauthorizedError,
    UnsupportedFileTypeError,
)

def generate_opaque_id(prefix: str) -> str:
    return f"{prefix}_{secrets.token_urlsafe(18)}"


def _b64url_encode(raw: bytes) -> str:
    return base64.urlsafe_b64encode(raw).rstrip(b"=").decode("ascii")


def _b64url_decode(encoded: str) -> bytes:
    padding = "=" * (-len(encoded) % 4)
    return base64.urlsafe_b64decode((encoded + padding).encode("ascii"))


def sign_token(payload: dict[str, Any], secret_key: str, ttl_seconds: int) -> str:
    now = int(time.time())
    body = {
        **payload,
        "iat": now,
        "exp": now + ttl_seconds,
    }
    encoded_body = _b64url_encode(
        json.dumps(body, separators=(",", ":"), sort_keys=True).encode("utf-8")
    )
    signature = hmac.new(
        secret_key.encode("utf-8"),
        encoded_body.encode("ascii"),
        hashlib.sha256,
    ).digest()
    return f"{encoded_body}.{_b64url_encode(signature)}"


def verify_token(
    token: str,
    secret_key: str,
    *,
    expected_purpose: str | None = None,
) -> dict[str, Any]:
    try:
        parts = token.split(".")
        if len(parts) != 2:
            raise UnauthorizedError(code="INVALID_TOKEN", message="Malformed token.")
        encoded_body, encoded_sig = parts
        expected_sig = hmac.new(
            secret_key.encode("utf-8"),
            encoded_body.encode("ascii"),
            hashlib.sha256,
        ).digest()
        provided_sig = _b64url_decode(encoded_sig)
        if not hmac.compare_digest(expected_sig, provided_sig):
            raise UnauthorizedError(
                code="INVALID_TOKEN", message="Token signature verification failed."
            )
        payload = json.loads(_b64url_decode(encoded_body).decode("utf-8"))
        if not isinstance(payload, dict):
            raise UnauthorizedError(code="INVALID_TOKEN", message="Invalid token payload.")
    except UnauthorizedError:
        raise
    except Exception as exc:
        raise UnauthorizedError(
            code="INVALID_TOKEN", message="Token could not be verified."
        ) from exc

    exp = payload.get("exp")
    if not isinstance(exp, int) or exp < int(time.time()):
        raise UnauthorizedError(code="TOKEN_EXPIRED", message="Token has expired.")

    if expected_purpose is not None and payload.get("purpose") != expected_purpose:
        raise UnauthorizedError(
            code="INVALID_TOKEN_SCOPE", message="Token is not valid for this operation."
        )

    return payload


def create_session_token(owner_id: str, secret_key: str, ttl_seconds: int) -> str:
    return sign_token(
        {"purpose": "session", "sub": owner_id},
        secret_key=secret_key,
        ttl_seconds=ttl_seconds,
    )


def create_download_token(
    *,
    job_id: str,
    owner_id: str,
    secret_key: str,
    ttl_seconds: int,
) -> str:
    """Mint a short-lived, job-scoped download authorization token."""
    return sign_token(
        {"purpose": "download", "job_id": job_id, "sub": owner_id},
        secret_key=secret_key,
        ttl_seconds=ttl_seconds,
    )

_SAFE_FILENAME_RE = re.compile(r"[^A-Za-z0-9._-]+")


def sanitize_filename(raw_name: str | None, fallback: str = "file") -> str:
    if not raw_name:
        return fallback
    name = raw_name.replace("\\", "/").split("/")[-1].strip()
    name = _SAFE_FILENAME_RE.sub("_", name).strip("._")
    if not name:
        return fallback
    # Bound length
    if len(name) > 120:
        stem = Path(name).stem[:100]
        suffix = Path(name).suffix[:16]
        name = f"{stem}{suffix}"
    return name


def safe_content_disposition(filename: str) -> str:
    clean = sanitize_filename(filename, fallback="bop-output")
    return f'attachment; filename="{clean}"'

@dataclass(frozen=True)
class DetectedFileType:
    mime_type: str
    extension: str

ALLOWED_EXTENSIONS_BY_MIME: dict[str, set[str]] = {
    "application/pdf": {".pdf"},
    "image/png": {".png"},
    "image/jpeg": {".jpg", ".jpeg"},
    "image/webp": {".webp"},
    "image/gif": {".gif"},
    "image/bmp": {".bmp"},
    "image/tiff": {".tif", ".tiff"},
    "application/zip": {".zip"},
    "text/plain": {".txt", ".md", ".csv", ".log", ".json"},
    "text/markdown": {".md", ".markdown", ".txt"},
    "application/json": {".json"},
}


def detect_file_signature(data: bytes, filename: str | None = None) -> DetectedFileType:
    if not data:
        raise UnsupportedFileTypeError(
            message="Empty files are not supported.",
            supported_types=sorted(ALLOWED_EXTENSIONS_BY_MIME.keys()),
        )

    head = data[:32]
    if head.startswith(b"%PDF-"):
        return DetectedFileType("application/pdf", ".pdf")
    if head.startswith(b"\x89PNG\r\n\x1a\n"):
        return DetectedFileType("image/png", ".png")
    if head.startswith(b"\xff\xd8\xff"):
        return DetectedFileType("image/jpeg", ".jpg")
    if head.startswith((b"GIF87a", b"GIF89a")):
        return DetectedFileType("image/gif", ".gif")
    if len(head) >= 12 and head[:4] == b"RIFF" and head[8:12] == b"WEBP":
        return DetectedFileType("image/webp", ".webp")
    if head.startswith(b"BM"):
        return DetectedFileType("image/bmp", ".bmp")
    if head.startswith((b"II*\x00", b"MM\x00*")):
        return DetectedFileType("image/tiff", ".tiff")
    if head.startswith((b"PK\x03\x04", b"PK\x05\x06")):
        return DetectedFileType("application/zip", ".zip")

    if b"\x00" not in data[:4096]:
        try:
            decoded = data.decode("utf-8")
        except UnicodeDecodeError:
            decoded = None
        if decoded is not None:
            ext = Path(filename).suffix.lower() if filename else ""
            if ext == ".json":
                try:
                    json.loads(decoded)
                    return DetectedFileType("application/json", ".json")
                except json.JSONDecodeError:
                    pass
            if ext in {".md", ".markdown"}:
                return DetectedFileType("text/markdown", ".md")
            return DetectedFileType("text/plain", ".txt")

    raise UnsupportedFileTypeError(
        message="Unable to verify a supported file signature for this upload.",
        supported_types=sorted(ALLOWED_EXTENSIONS_BY_MIME.keys()),
    )


def validate_extension_consistency(
    detected: DetectedFileType, filename: str | None
) -> None:
    if not filename:
        return
    ext = Path(filename).suffix.lower()
    if not ext:
        return
    allowed = ALLOWED_EXTENSIONS_BY_MIME.get(detected.mime_type, set())
    if ext not in allowed:
        raise UnsupportedFileTypeError(
            message=(
                f"File extension '{ext}' does not match detected content type "
                f"'{detected.mime_type}'."
            ),
            supported_types=sorted(ALLOWED_EXTENSIONS_BY_MIME.keys()),
        )

def validate_zip_archive(
    data: bytes,
    *,
    max_entries: int,
    max_uncompressed_bytes: int,
    max_compression_ratio: float,
) -> list[dict[str, Any]]:
    try:
        zf = zipfile.ZipFile(io.BytesIO(data), mode="r")
    except zipfile.BadZipFile as exc:
        raise ProcessingError(
            code="CORRUPTED_ARCHIVE",
            message="The uploaded ZIP archive is corrupted or invalid.",
        ) from exc

    with zf:
        infos = zf.infolist()
        if len(infos) > max_entries:
            raise ProcessingError(
                code="ARCHIVE_TOO_MANY_ENTRIES",
                message=f"Archive contains too many entries (limit: {max_entries}).",
                details={"entry_count": len(infos), "max_entries": max_entries},
            )

        total_uncompressed = 0
        entries: list[dict[str, Any]] = []
        for info in infos:
            name = info.filename
            normalized = name.replace("\\", "/")
            if (
                normalized.startswith("/")
                or ".." in normalized.split("/")
                or re.match(r"^[A-Za-z]:", normalized)
            ):
                raise ProcessingError(
                    code="ARCHIVE_PATH_TRAVERSAL",
                    message="Archive contains an unsafe file path and was rejected.",
                )

            total_uncompressed += info.file_size
            if total_uncompressed > max_uncompressed_bytes:
                raise ProcessingError(
                    code="ARCHIVE_DECOMPRESSION_BOMB",
                    message="Archive uncompressed size exceeds the safety limit.",
                    details={"max_uncompressed_bytes": max_uncompressed_bytes},
                )

            if info.compress_size > 0:
                ratio = info.file_size / info.compress_size
                if ratio > max_compression_ratio and info.file_size > 1024 * 1024:
                    raise ProcessingError(
                        code="ARCHIVE_DECOMPRESSION_BOMB",
                        message="Archive compression ratio exceeds the safety limit.",
                    )

            entries.append(
                {
                    "name": normalized,
                    "is_dir": info.is_dir(),
                    "compressed_bytes": info.compress_size,
                    "uncompressed_bytes": info.file_size,
                }
            )

        return entries
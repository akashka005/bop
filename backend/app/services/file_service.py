from __future__ import annotations
from fastapi import UploadFile
from app.config import Settings
from app.core.exceptions import PayloadTooLargeError, ValidationError
from app.core.security import (
    detect_file_signature,
    validate_extension_consistency,
    validate_zip_archive,
)
from app.services.storage_service import StoredFileRecord, TemporaryStorageService


class FileService:
    def __init__(self, settings: Settings, storage: TemporaryStorageService) -> None:
        self._settings = settings
        self._storage = storage

    async def ingest_upload(
        self,
        *,
        upload: UploadFile,
        owner_id: str,
    ) -> StoredFileRecord:
        max_bytes = self._settings.max_upload_bytes
        chunks: list[bytes] = []
        total = 0
        chunk_size = 256 * 1024

        while True:
            chunk = await upload.read(chunk_size)
            if not chunk:
                break
            total += len(chunk)
            if total > max_bytes:
                raise PayloadTooLargeError(
                    message=f"File exceeds the maximum upload size of {max_bytes} bytes.",
                    max_bytes=max_bytes,
                )
            chunks.append(chunk)

        data = b"".join(chunks)
        if not data:
            raise ValidationError(
                code="EMPTY_FILE",
                message="Uploaded file is empty.",
            )

        detected = detect_file_signature(data, filename=upload.filename)
        validate_extension_consistency(detected, upload.filename)
        if detected.mime_type == "application/zip":
            validate_zip_archive(
                data,
                max_entries=self._settings.archive_max_entries,
                max_uncompressed_bytes=self._settings.archive_max_uncompressed_bytes,
                max_compression_ratio=self._settings.archive_max_compression_ratio,
            )

        return await self._storage.save_upload(
            owner_id=owner_id,
            original_filename=upload.filename,
            mime_type=detected.mime_type,
            extension=detected.extension,
            data=data,
        )

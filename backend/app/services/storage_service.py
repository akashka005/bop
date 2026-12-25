from __future__ import annotations
import asyncio
import hashlib
import shutil
from dataclasses import dataclass
from datetime import UTC, datetime, timedelta
from pathlib import Path

from app.config import Settings
from app.core.exceptions import ForbiddenError, NotFoundError
from app.core.logging import get_logger
from app.core.security import generate_opaque_id, sanitize_filename

logger = get_logger("bop.storage")


@dataclass
class StoredFileRecord:
    file_id: str
    owner_id: str
    original_filename: str
    mime_type: str
    extension: str
    size_bytes: int
    sha256: str
    path: Path
    created_at: datetime
    expires_at: datetime


class TemporaryStorageService:
    def __init__(self, settings: Settings) -> None:
        self._settings = settings
        self._root = settings.resolved_temp_storage_path()
        self._uploads_dir = self._root / "uploads"
        self._workspaces_dir = self._root / "workspaces"
        self._results_dir = self._root / "results"
        self._records: dict[str, StoredFileRecord] = {}
        self._lock = asyncio.Lock()
        self.ensure_directories()

    @property
    def root_dir(self) -> Path:
        return self._root

    def ensure_directories(self) -> None:
        for directory in (self._uploads_dir, self._workspaces_dir, self._results_dir):
            directory.mkdir(parents=True, exist_ok=True)

    def is_healthy(self) -> bool:
        try:
            self.ensure_directories()
            probe = self._root / f".probe_{generate_opaque_id('chk')}"
            probe.write_bytes(b"ok")
            probe.unlink(missing_ok=True)
            return True
        except OSError:
            return False

    async def save_upload(
        self,
        *,
        owner_id: str,
        original_filename: str | None,
        mime_type: str,
        extension: str,
        data: bytes,
    ) -> StoredFileRecord:
        file_id = generate_opaque_id("file")
        safe_name = sanitize_filename(original_filename, fallback=f"upload{extension}")
        sha256 = hashlib.sha256(data).hexdigest()
        now = datetime.now(UTC)
        expires_at = now + timedelta(seconds=self._settings.file_retention_seconds)
        disk_path = (self._uploads_dir / f"{file_id}{extension}").resolve()
        if not disk_path.is_relative_to(self._uploads_dir.resolve()):
            raise RuntimeError("Resolved upload path escaped storage root.")
        tmp_path = disk_path.with_suffix(f"{extension}.tmp")
        await asyncio.to_thread(tmp_path.write_bytes, data)
        await asyncio.to_thread(tmp_path.replace, disk_path)

        record = StoredFileRecord(
            file_id=file_id,
            owner_id=owner_id,
            original_filename=safe_name,
            mime_type=mime_type,
            extension=extension,
            size_bytes=len(data),
            sha256=sha256,
            path=disk_path,
            created_at=now,
            expires_at=expires_at,
        )
        async with self._lock:
            self._records[file_id] = record

        logger.info(
            "file_stored",
            file_id=file_id,
            mime_type=mime_type,
            size_bytes=len(data),
        )
        return record

    async def get_upload(self, file_id: str, *, owner_id: str) -> StoredFileRecord:
        async with self._lock:
            record = self._records.get(file_id)

        if record is None or not record.path.exists():
            raise NotFoundError(
                code="FILE_NOT_FOUND",
                message="The requested file does not exist or has expired.",
            )

        if record.owner_id != owner_id:
            raise ForbiddenError(
                code="FILE_ACCESS_DENIED",
                message="You are not authorized to access this file.",
            )

        if record.expires_at <= datetime.now(UTC):
            await self.delete_upload(file_id, owner_id=owner_id, check_owner=False)
            raise NotFoundError(
                code="FILE_EXPIRED",
                message="The requested file has expired and was removed.",
            )

        return record

    async def delete_upload(
        self, file_id: str, *, owner_id: str, check_owner: bool = True
    ) -> bool:
        async with self._lock:
            record = self._records.get(file_id)
            if record is None:
                raise NotFoundError(
                    code="FILE_NOT_FOUND",
                    message="The requested file does not exist.",
                )
            if check_owner and record.owner_id != owner_id:
                raise ForbiddenError(
                    code="FILE_ACCESS_DENIED",
                    message="You are not authorized to delete this file.",
                )
            self._records.pop(file_id, None)

        await asyncio.to_thread(record.path.unlink, True)
        logger.info("file_deleted", file_id=file_id)
        return True

    def create_job_workspace(self, job_id: str) -> Path:
        ws = (self._workspaces_dir / job_id).resolve()
        if not ws.is_relative_to(self._workspaces_dir.resolve()):
            raise RuntimeError("Workspace path escaped storage root.")
        ws.mkdir(parents=True, exist_ok=True)
        return ws

    async def remove_job_workspace(self, workspace: Path) -> None:
        if workspace.exists() and workspace.resolve().is_relative_to(
            self._workspaces_dir.resolve()
        ):
            await asyncio.to_thread(shutil.rmtree, workspace, True)

    async def save_job_result(
        self,
        *,
        job_id: str,
        extension: str,
        data: bytes,
    ) -> Path:
        safe_ext = extension if extension.startswith(".") else f".{extension}"
        disk_path = (self._results_dir / f"{job_id}{safe_ext}").resolve()
        if not disk_path.is_relative_to(self._results_dir.resolve()):
            raise RuntimeError("Result path escaped storage root.")
        tmp_path = disk_path.with_suffix(f"{safe_ext}.tmp")
        await asyncio.to_thread(tmp_path.write_bytes, data)
        await asyncio.to_thread(tmp_path.replace, disk_path)
        return disk_path

    async def delete_path(self, path: Path | None) -> None:
        if path is None:
            return
        try:
            resolved = path.resolve()
            if resolved.is_relative_to(self._root.resolve()) and resolved.exists():
                await asyncio.to_thread(resolved.unlink, True)
        except OSError:
            pass

    async def cleanup_expired_uploads(self) -> int:
        now = datetime.now(UTC)
        expired_ids: list[str] = []

        async with self._lock:
            for file_id, rec in list(self._records.items()):
                if rec.expires_at <= now:
                    expired_ids.append(file_id)

        removed = 0
        for file_id in expired_ids:
            async with self._lock:
                rec = self._records.pop(file_id, None)
            if rec is not None:
                await asyncio.to_thread(rec.path.unlink, True)
                removed += 1

        return removed

    async def cleanup_all(self) -> None:
        async with self._lock:
            records = list(self._records.values())
            self._records.clear()
        for rec in records:
            await asyncio.to_thread(rec.path.unlink, True)

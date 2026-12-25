from __future__ import annotations
import secrets
import tempfile
from functools import lru_cache
from pathlib import Path
from typing import Literal
from pydantic import Field, SecretStr, field_validator, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_prefix="BOP_",
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore",
    )

    env: Literal["development", "staging", "production", "test"] = "development"
    debug: bool = False
    app_name: str = "BOP API"
    app_version: str = "1.0.0"
    api_prefix: str = "/api/v1"
    host: str = "127.0.0.1"
    port: int = Field(default=8000, ge=1, le=65535)
    log_level: Literal["DEBUG", "INFO", "WARNING", "ERROR", "CRITICAL"] = "INFO"
    log_json: bool = True
    secret_key: SecretStr = Field(
        default_factory=lambda: SecretStr(secrets.token_urlsafe(48))
    )
    cors_origins: list[str] = Field(
        default_factory=lambda: ["http://localhost:3000", "http://127.0.0.1:3000"]
    )
    download_token_ttl_seconds: int = Field(default=300, ge=30, le=3600)
    session_ttl_seconds: int = Field(default=86400, ge=300, le=2592000)
    temp_storage_dir: str = ""
    file_retention_seconds: int = Field(default=1800, ge=60, le=86400)
    job_retention_seconds: int = Field(default=3600, ge=60, le=86400)
    cleanup_interval_seconds: int = Field(default=60, ge=5, le=3600)
    max_upload_bytes: int = Field(default=50 * 1024 * 1024, ge=1024, le=500 * 1024 * 1024)
    max_request_body_bytes: int = Field(
        default=52 * 1024 * 1024, ge=1024, le=520 * 1024 * 1024
    )
    max_concurrent_jobs: int = Field(default=4, ge=1, le=64)
    job_timeout_seconds: int = Field(default=60, ge=5, le=600)
    archive_max_entries: int = Field(default=200, ge=1, le=10000)
    archive_max_uncompressed_bytes: int = Field(
        default=100 * 1024 * 1024, ge=1024, le=1024 * 1024 * 1024
    )
    archive_max_compression_ratio: float = Field(default=100.0, ge=1.0, le=1000.0)
    rate_limit_enabled: bool = True
    rate_limit_requests_per_minute: int = Field(default=120, ge=1, le=10000)
    rate_limit_uploads_per_minute: int = Field(default=30, ge=1, le=1000)
    rate_limit_ai_per_minute: int = Field(default=20, ge=1, le=500)
    ai_enabled: bool = True
    ai_provider: Literal["groq", "mock", "disabled"] = "groq"
    ai_max_input_chars: int = Field(default=20000, ge=100, le=200000)
    ai_timeout_seconds: int = Field(default=30, ge=5, le=120)
    ai_max_retries: int = Field(default=2, ge=0, le=5)
    ai_daily_quota_units: int = Field(default=100, ge=1, le=100000)
    groq_api_key: SecretStr = Field(default=SecretStr(""))
    groq_base_url: str = "https://api.groq.com/openai/v1"
    groq_model: str = "openai/gpt-oss-120b"

    @field_validator("cors_origins", mode="before")
    @classmethod
    def _parse_cors_origins(cls, value: object) -> list[str]:
        if isinstance(value, str):
            raw = value.strip()
            if not raw:
                return []
            if raw.startswith("["):
                import json

                return [str(item).strip() for item in json.loads(raw)]
            return [item.strip() for item in raw.split(",") if item.strip()]
        if isinstance(value, list):
            return [str(item).strip() for item in value if str(item).strip()]
        return []

    @model_validator(mode="after")
    def _validate_production_invariants(self) -> Settings:
        if self.env == "production":
            key = self.secret_key.get_secret_value()
            if len(key) < 32 or "change-me" in key.lower() or "dev-only" in key.lower():
                raise ValueError(
                    "BOP_SECRET_KEY must be a strong secret (>=32 chars) in production."
                )
            if "*" in self.cors_origins:
                raise ValueError("Wildcard CORS origin '*' is forbidden in production.")
        return self

    def resolved_temp_storage_path(self) -> Path:
        """Return an isolated temporary storage directory path outside the app root."""
        if self.temp_storage_dir:
            return Path(self.temp_storage_dir).resolve()
        return (Path(tempfile.gettempdir()) / "bop_ephemeral_storage").resolve()


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    return Settings()
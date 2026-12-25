"""Vercel ASGI entrypoint re-exporting the FastAPI app."""

from app.main import app

__all__ = ["app"]

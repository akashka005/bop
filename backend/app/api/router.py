from __future__ import annotations
from fastapi import APIRouter
from app.api.v1 import ai, files, health, jobs, tools, usage


def build_v1_router() -> APIRouter:
    router = APIRouter()
    router.include_router(health.router)
    router.include_router(tools.router)
    router.include_router(files.router)
    router.include_router(jobs.router)
    router.include_router(ai.router)
    router.include_router(usage.router)
    return router

from __future__ import annotations
from typing import Any
from fastapi import FastAPI, HTTPException, Request, status
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from app.core.logging import get_logger

logger = get_logger("bop.exceptions")


class BopError(Exception):
    def __init__(
        self,
        *,
        code: str,
        message: str,
        status_code: int = status.HTTP_400_BAD_REQUEST,
        details: dict[str, Any] | None = None,
        headers: dict[str, str] | None = None,
    ) -> None:
        super().__init__(message)
        self.code = code
        self.message = message
        self.status_code = status_code
        self.details = details or {}
        self.headers = headers or {}


class NotFoundError(BopError):
    def __init__(
        self,
        code: str = "NOT_FOUND",
        message: str = "The requested resource was not found.",
        details: dict[str, Any] | None = None,
    ) -> None:
        super().__init__(
            code=code,
            message=message,
            status_code=status.HTTP_404_NOT_FOUND,
            details=details,
        )


class ForbiddenError(BopError):
    def __init__(
        self,
        code: str = "FORBIDDEN",
        message: str = "You are not authorized to access this resource.",
        details: dict[str, Any] | None = None,
    ) -> None:
        super().__init__(
            code=code,
            message=message,
            status_code=status.HTTP_403_FORBIDDEN,
            details=details,
        )


class UnauthorizedError(BopError):
    def __init__(
        self,
        code: str = "UNAUTHORIZED",
        message: str = "Valid authorization is required for this resource.",
        details: dict[str, Any] | None = None,
    ) -> None:
        super().__init__(
            code=code,
            message=message,
            status_code=status.HTTP_401_UNAUTHORIZED,
            details=details,
        )


class ValidationError(BopError):
    def __init__(
        self,
        code: str = "VALIDATION_ERROR",
        message: str = "The request payload or parameters are invalid.",
        details: dict[str, Any] | None = None,
    ) -> None:
        super().__init__(
            code=code,
            message=message,
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            details=details,
        )


class UnsupportedFileTypeError(BopError):
    def __init__(
        self,
        message: str = "This file type is not supported.",
        supported_types: list[str] | None = None,
    ) -> None:
        details = {"supported_types": supported_types} if supported_types else {}
        super().__init__(
            code="UNSUPPORTED_FILE_TYPE",
            message=message,
            status_code=status.HTTP_415_UNSUPPORTED_MEDIA_TYPE,
            details=details,
        )


class PayloadTooLargeError(BopError):
    def __init__(
        self,
        message: str = "The uploaded file or request exceeds the allowed size limit.",
        max_bytes: int | None = None,
    ) -> None:
        details = {"max_bytes": max_bytes} if max_bytes is not None else {}
        super().__init__(
            code="PAYLOAD_TOO_LARGE",
            message=message,
            status_code=status.HTTP_413_CONTENT_TOO_LARGE,
            details=details,
        )


class RateLimitExceededError(BopError):
    def __init__(
        self,
        retry_after_seconds: int = 60,
        message: str = "Rate limit exceeded. Please wait before retrying.",
    ) -> None:
        super().__init__(
            code="RATE_LIMIT_EXCEEDED",
            message=message,
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            details={"retry_after_seconds": retry_after_seconds},
            headers={"Retry-After": str(retry_after_seconds)},
        )


class ConflictError(BopError):
    def __init__(
        self,
        code: str = "CONFLICT",
        message: str = "The request conflicts with the current resource state.",
        details: dict[str, Any] | None = None,
    ) -> None:
        super().__init__(
            code=code,
            message=message,
            status_code=status.HTTP_409_CONFLICT,
            details=details,
        )


class ProcessingError(BopError):
    def __init__(
        self,
        code: str = "PROCESSING_FAILED",
        message: str = "Unable to process the provided input.",
        status_code: int = status.HTTP_422_UNPROCESSABLE_CONTENT,
        details: dict[str, Any] | None = None,
    ) -> None:
        super().__init__(
            code=code,
            message=message,
            status_code=status_code,
            details=details,
        )


class ServiceUnavailableError(BopError):
    def __init__(
        self,
        code: str = "SERVICE_UNAVAILABLE",
        message: str = "This service is temporarily unavailable.",
        details: dict[str, Any] | None = None,
    ) -> None:
        super().__init__(
            code=code,
            message=message,
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            details=details,
        )


def _get_request_id(request: Request) -> str:
    return getattr(request.state, "request_id", "req_unknown")


def _error_payload(
    *,
    code: str,
    message: str,
    request_id: str,
    details: dict[str, Any] | None = None,
) -> dict[str, Any]:
    return {
        "error": {
            "code": code,
            "message": message,
            "request_id": request_id,
            "details": details or {},
        }
    }


def register_exception_handlers(app: FastAPI) -> None:
    @app.exception_handler(BopError)
    async def handle_bop_error(request: Request, exc: BopError) -> JSONResponse:
        request_id = _get_request_id(request)
        logger.warning(
            "bop_error",
            code=exc.code,
            status_code=exc.status_code,
            request_id=request_id,
            path=request.url.path,
        )
        return JSONResponse(
            status_code=exc.status_code,
            content=_error_payload(
                code=exc.code,
                message=exc.message,
                request_id=request_id,
                details=exc.details,
            ),
            headers=exc.headers,
        )

    @app.exception_handler(RequestValidationError)
    async def handle_validation_error(
        request: Request, exc: RequestValidationError
    ) -> JSONResponse:
        request_id = _get_request_id(request)
        safe_errors = []
        for err in exc.errors():
            loc = ".".join(str(part) for part in err.get("loc", []))
            safe_errors.append(
                {
                    "field": loc,
                    "message": str(err.get("msg", "Invalid value")),
                    "type": str(err.get("type", "value_error")),
                }
            )
        logger.warning(
            "request_validation_error",
            request_id=request_id,
            path=request.url.path,
            error_count=len(safe_errors),
        )
        return JSONResponse(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            content=_error_payload(
                code="VALIDATION_ERROR",
                message="One or more request parameters failed validation.",
                request_id=request_id,
                details={"fields": safe_errors},
            ),
        )

    @app.exception_handler(HTTPException)
    async def handle_http_exception(request: Request, exc: HTTPException) -> JSONResponse:
        request_id = _get_request_id(request)
        code_map = {
            400: "BAD_REQUEST",
            401: "UNAUTHORIZED",
            403: "FORBIDDEN",
            404: "NOT_FOUND",
            405: "METHOD_NOT_ALLOWED",
            409: "CONFLICT",
            413: "PAYLOAD_TOO_LARGE",
            415: "UNSUPPORTED_MEDIA_TYPE",
            422: "VALIDATION_ERROR",
            429: "RATE_LIMIT_EXCEEDED",
            503: "SERVICE_UNAVAILABLE",
        }
        code = code_map.get(exc.status_code, "HTTP_ERROR")
        message = exc.detail if isinstance(exc.detail, str) else "Request failed."
        return JSONResponse(
            status_code=exc.status_code,
            content=_error_payload(
                code=code,
                message=message,
                request_id=request_id,
            ),
            headers=exc.headers,
        )

    @app.exception_handler(Exception)
    async def handle_unexpected_error(request: Request, exc: Exception) -> JSONResponse:
        request_id = _get_request_id(request)
        logger.error(
            "unhandled_exception",
            request_id=request_id,
            path=request.url.path,
            exception_type=type(exc).__name__,
        )
        return JSONResponse(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            content=_error_payload(
                code="INTERNAL_SERVER_ERROR",
                message="An unexpected internal error occurred. Please try again later.",
                request_id=request_id,
            ),
        )

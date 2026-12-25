from __future__ import annotations
import asyncio
from typing import Any
import httpx
from app.core.exceptions import RateLimitExceededError, ServiceUnavailableError
from app.providers.ai.base import (
    OPERATION_SYSTEM_PROMPTS,
    AIProviderResult,
    build_user_prompt,
)


class GroqProvider:
    name = "groq"

    def __init__(
        self,
        *,
        api_key: str,
        base_url: str = "https://api.groq.com/openai/v1",
        model: str = "openai/gpt-oss-120b",
        timeout_seconds: int = 30,
        max_retries: int = 2,
    ) -> None:
        self._api_key = api_key
        self._base_url = base_url.rstrip("/")
        self.model = model
        self._timeout = timeout_seconds
        self._max_retries = max_retries

    async def generate(
        self,
        *,
        operation: str,
        input_text: str,
        options: dict[str, Any],
    ) -> AIProviderResult:
        if not self._api_key:
            raise ServiceUnavailableError(
                code="GROQ_API_KEY_MISSING",
                message="BOP_GROQ_API_KEY is not configured on the server yet.",
            )

        system_prompt = OPERATION_SYSTEM_PROMPTS[operation]
        user_prompt = build_user_prompt(operation, input_text, options)
        payload = {
            "model": self.model,
            "messages": [
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_prompt},
            ],
            "temperature": 0.3,
        }
        headers = {
            "Authorization": f"Bearer {self._api_key}",
            "Content-Type": "application/json",
        }

        last_err: Exception | None = None
        async with httpx.AsyncClient(timeout=self._timeout) as client:
            for attempt in range(self._max_retries + 1):
                try:
                    resp = await client.post(
                        f"{self._base_url}/chat/completions",
                        headers=headers,
                        json=payload,
                    )
                    if resp.status_code in {401, 403}:
                        raise ServiceUnavailableError(
                            code="GROQ_AUTH_FAILED",
                            message="Groq API key authentication failed. Verify BOP_GROQ_API_KEY.",
                        )
                    if resp.status_code == 429:
                        if attempt < self._max_retries:
                            await asyncio.sleep(0.6 * (2**attempt))
                            continue
                        raise RateLimitExceededError(
                            retry_after_seconds=30,
                            message="Groq free-tier rate limit reached. Please retry in a moment.",
                        )
                    if resp.status_code >= 500:
                        raise httpx.HTTPStatusError(
                            "Retryable Groq upstream error",
                            request=resp.request,
                            response=resp,
                        )
                    resp.raise_for_status()
                    data = resp.json()
                    content = (
                        data.get("choices", [{}])[0]
                        .get("message", {})
                        .get("content", "")
                        .strip()
                    )
                    usage = data.get("usage", {})
                    total_tokens = int(
                        usage.get("total_tokens")
                        or max(1, (len(input_text) + len(content)) // 4)
                    )
                    return AIProviderResult(
                        provider=self.name,
                        model=self.model,
                        output_text=content,
                        estimated_tokens=total_tokens,
                        metadata={
                            "prompt_tokens": usage.get("prompt_tokens"),
                            "completion_tokens": usage.get("completion_tokens"),
                        },
                    )
                except (ServiceUnavailableError, RateLimitExceededError):
                    raise
                except (httpx.TimeoutException, httpx.HTTPStatusError, httpx.RequestError) as exc:
                    last_err = exc
                    if attempt < self._max_retries:
                        await asyncio.sleep(0.5 * (2**attempt))

        raise ServiceUnavailableError(
            code="GROQ_UPSTREAM_ERROR",
            message="Groq did not complete the request in time. Please try again.",
        ) from last_err

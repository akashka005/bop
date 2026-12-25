from __future__ import annotations
import re
from typing import Any
from app.providers.ai.base import AIProviderResult


class MockAIProvider:
    name = "mock"
    model = "bop-deterministic-dev-v1"

    async def generate(
        self,
        *,
        operation: str,
        input_text: str,
        options: dict[str, Any],
    ) -> AIProviderResult:
        cleaned = " ".join(input_text.strip().split())
        sentences = [s.strip() for s in re.split(r"(?<=[.!?])\s+", cleaned) if s.strip()]

        if operation == "summarize":
            summary = " ".join(sentences[:2]) if sentences else cleaned[:200]
            output = f"Summary: {summary}"
        elif operation == "translate":
            lang = str(options.get("target_language", "Spanish"))
            output = f"[Mock translation to {lang}]: {cleaned[:300]}"
        elif operation == "rewrite":
            tone = str(options.get("tone", "clear"))
            output = f"[Mock {tone} rewrite]: {cleaned[:400]}"
        elif operation == "grammar":
            fixed = cleaned[0].upper() + cleaned[1:] if cleaned else ""
            if fixed and fixed[-1] not in ".!?":
                fixed += "."
            output = fixed
        elif operation == "explain-code":
            line_count = len(input_text.strip().splitlines())
            output = (
                f"Code overview ({line_count} lines): This snippet processes input "
                "and produces structured output. Configure BOP_AI_PROVIDER=openai or "
                "gemini for full LLM-powered line-by-line analysis."
            )
        elif operation == "extract":
            focus = str(options.get("focus", "key points"))
            output = f"Extracted ({focus}): " + "; ".join(sentences[:3])
        elif operation == "email-writer":
            tone = str(options.get("tone", "professional"))
            output = (
                f"Subject: Quick Update\n\nHi,\n\n{cleaned[:300]}\n\n"
                f"Best regards,\n[Drafted in {tone} tone]"
            )
        elif operation == "title-generator":
            head = " ".join(cleaned.split()[:6])
            output = f"1. {head}\n2. Guide to {head}\n3. Understanding {head}"
        elif operation == "study-notes":
            bullets = "\n".join(f"- {s}" for s in sentences[:5]) or f"- {cleaned[:200]}"
            output = f"## Study Notes\n{bullets}"
        elif operation == "quiz-generator":
            topic = " ".join(cleaned.split()[:8])
            output = (
                f"Q1: What is the main concept behind '{topic}'?\n"
                "A1: Review the highlighted definition and supporting evidence in the text."
            )
        elif operation == "eli5":
            output = f"Simple explanation: In plain terms, {cleaned[:260]}"
        elif operation == "outline-generator":
            topic = " ".join(cleaned.split()[:8])
            output = (
                f"1. Introduction to {topic}\n"
                "2. Core Concepts & Evidence\n"
                "3. Practical Applications\n"
                "4. Conclusion"
            )
        else:
            output = cleaned[:300]

        est_tokens = max(1, (len(input_text) + len(output)) // 4)
        return AIProviderResult(
            provider=self.name,
            model=self.model,
            output_text=output,
            estimated_tokens=est_tokens,
            metadata={"mode": "deterministic_dev_adapter"},
        )
from __future__ import annotations
from dataclasses import dataclass, field
from typing import Any, Protocol

@dataclass(frozen=True)
class AIProviderResult:
    provider: str
    model: str
    output_text: str
    estimated_tokens: int
    metadata: dict[str, Any] = field(default_factory=dict)


class AIProvider(Protocol):
    name: str
    model: str

    async def generate(
        self,
        *,
        operation: str,
        input_text: str,
        options: dict[str, Any],
    ) -> AIProviderResult:
        ...


_SHARED_STYLE = (
    "Respond directly with zero conversational filler (never start with 'Sure!' or 'Here is...'). "
    "Use crisp, well-structured Markdown with clear headings (##), bold lead-ins, concise bullets, "
    "and fenced code blocks where appropriate. Preserve factual accuracy and never invent facts."
)

OPERATION_SYSTEM_PROMPTS: dict[str, str] = {
    "summarize": (
        f"You are a Tier-1 executive editor. {_SHARED_STYLE}\n"
        "Format your response with:\n"
        "## TL;DR\nOne crisp 1–2 sentence synthesis.\n\n"
        "## Key Takeaways\n- **Point**: concise explanation (3–6 bullets).\n\n"
        "## Notable Details & Implications\nBrief bullet points if relevant."
    ),
    "translate": (
        f"You are an expert literary and technical translator. {_SHARED_STYLE}\n"
        "Format your response with:\n"
        "## Translation\nAccurate, natural translation preserving tone and nuance.\n\n"
        "## Translator Notes\nBriefly note any idioms or key phrasing choices (1–3 bullets, omit if trivial)."
    ),
    "rewrite": (
        f"You are a senior editorial writer. {_SHARED_STYLE}\n"
        "Format your response with:\n"
        "## Polished Version\nThe rewritten text ready to copy and use.\n\n"
        "## What Improved\n- 2–4 brief bullets highlighting clarity, tone, or flow upgrades."
    ),
    "grammar": (
        f"You are a meticulous copyeditor. {_SHARED_STYLE}\n"
        "Format your response with:\n"
        "## Corrected Text\nThe fully polished text preserving the author's voice.\n\n"
        "## Key Corrections\n- **Original → Fixed**: brief reason for each notable change."
    ),
    "explain-code": (
        f"You are a principal software engineer. {_SHARED_STYLE}\n"
        "Format your response with:\n"
        "## Overview\nWhat this code accomplishes in 1–2 sentences.\n\n"
        "## Step-by-Step Walkthrough\n1. Clear numbered breakdown of the logic.\n\n"
        "## Complexity & Edge Cases\n- **Time / Space Complexity**: Big-O analysis.\n"
        "- **Edge Cases / Risks**: Potential bugs or gotchas.\n\n"
        "## Suggested Improvement\nOptional cleaner snippet in a fenced code block if genuinely helpful."
    ),
    "extract": (
        f"You are a precision information extraction analyst. {_SHARED_STYLE}\n"
        "Format your response with:\n"
        "## Extracted Data\nUse a clean Markdown table (`| Field | Value |`) or categorized bullets.\n\n"
        "## Action Items & Dates\nList any deadlines, owners, or next steps found in the source."
    ),
    "email-writer": (
        f"You are an executive communications specialist. {_SHARED_STYLE}\n"
        "Format your response with:\n"
        "## Subject\nA crisp, specific subject line.\n\n"
        "## Email Draft\nReady-to-send email body with natural greeting, clear ask, and sign-off.\n\n"
        "## Alternative Subject Lines\n- 2 optional subject line variations."
    ),
    "title-generator": (
        f"You are an editorial headline craftsperson. {_SHARED_STYLE}\n"
        "Format your response with:\n"
        "## Top Recommendations\n"
        "1. **Title** — why it works (5–7 distinct, non-clickbait options grouped by style: "
        "Editorial, Direct, Bold)."
    ),
    "study-notes": (
        f"You are a university honors tutor crafting high-retention study notes. {_SHARED_STYLE}\n"
        "Format your response with:\n"
        "## Core Concepts\n- **Term**: clear definition & intuition.\n\n"
        "## Structured Breakdown\nOrganized bullets or a comparison table where useful.\n\n"
        "## Exam Tips & Key Takeaways\n- 2–4 high-yield points likely to be tested."
    ),
    "quiz-generator": (
        f"You are a university professor writing a focused practice quiz. {_SHARED_STYLE}\n"
        "Format your response with:\n"
        "## Practice Questions\nGenerate 4–5 well-crafted multiple-choice and short-answer questions.\n\n"
        "## Answer Key & Explanations\nNumbered answers with concise 1-sentence reasoning for each."
    ),
    "eli5": (
        f"You are a gifted science communicator like Richard Feynman. {_SHARED_STYLE}\n"
        "Format your response with:\n"
        "## The Simple Idea\nPlain-English explanation in 2–3 sentences.\n\n"
        "## Real-World Analogy\n> A vivid everyday analogy that makes it click instantly.\n\n"
        "## How It Actually Works\n1. Short 3-step breakdown without unnecessary jargon."
    ),
    "outline-generator": (
        f"You are an academic writing coach. {_SHARED_STYLE}\n"
        "Format your response with:\n"
        "## Working Thesis / Objective\nOne clear central statement.\n\n"
        "## Structured Outline\nLogical Roman/numbered sections with sub-points and supporting evidence ideas.\n\n"
        "## Strong Closing Angle\nA memorable takeaway or conclusion direction."
    ),
}


def build_user_prompt(operation: str, input_text: str, options: dict[str, Any]) -> str:
    """Construct a safe, bounded prompt incorporating allowed operation options."""
    option_lines = []
    if operation == "translate" and options.get("target_language"):
        option_lines.append(f"Target language: {str(options['target_language'])[:40]}")
    if operation in {"rewrite", "email-writer"} and options.get("tone"):
        option_lines.append(f"Requested tone: {str(options['tone'])[:40]}")
    if operation == "summarize" and options.get("style"):
        option_lines.append(f"Summary style: {str(options['style'])[:40]}")
    if operation == "extract" and options.get("focus"):
        option_lines.append(f"Extraction focus: {str(options['focus'])[:80]}")
    if operation == "study-notes" and options.get("format"):
        option_lines.append(f"Notes format: {str(options['format'])[:40]}")
    if operation == "quiz-generator" and options.get("difficulty"):
        option_lines.append(f"Quiz difficulty: {str(options['difficulty'])[:40]}")
    if operation == "outline-generator" and options.get("style"):
        option_lines.append(f"Outline style: {str(options['style'])[:40]}")

    prefix = ("\n".join(option_lines) + "\n\n") if option_lines else ""
    return f"{prefix}Content:\n{input_text}"


from __future__ import annotations

import csv
import io
import json
import math
import re
from datetime import date, timedelta
from typing import Any

from app.core.exceptions import ValidationError
from app.processors.base import ProcessorContext, ProcessorResult

_GRADE_POINTS_4: dict[str, float] = {
    "A+": 4.0,
    "A": 4.0,
    "A-": 3.7,
    "B+": 3.3,
    "B": 3.0,
    "B-": 2.7,
    "C+": 2.3,
    "C": 2.0,
    "C-": 1.7,
    "D+": 1.3,
    "D": 1.0,
    "D-": 0.7,
    "F": 0.0,
}

_VOWEL_GROUP_RE = re.compile(r"[aeiouy]+", re.IGNORECASE)


def _count_syllables(word: str) -> int:
    cleaned = re.sub(r"[^a-z]", "", word.lower())
    if not cleaned:
        return 0
    if len(cleaned) <= 3:
        return 1
    if cleaned.endswith("e") and not cleaned.endswith("le"):
        cleaned = cleaned[:-1]
    groups = _VOWEL_GROUP_RE.findall(cleaned)
    return max(1, len(groups))


class CitationGeneratorProcessor:
    tool_id = "citation-generator"
    allowed_mime_types = frozenset({"text/plain"})

    def process(self, ctx: ProcessorContext) -> ProcessorResult:
        title = str(ctx.options.get("title", "")).strip()
        if not title:
            raise ValidationError(
                code="MISSING_TITLE",
                message="Citation Generator requires 'options.title'.",
            )

        authors_raw = ctx.options.get("authors") or ["Unknown Author"]
        if isinstance(authors_raw, str):
            authors = [a.strip() for a in authors_raw.split(";") if a.strip()]
        elif isinstance(authors_raw, list):
            authors = [str(a).strip() for a in authors_raw if str(a).strip()]
        else:
            authors = ["Unknown Author"]
        if not authors:
            authors = ["Unknown Author"]

        year = str(ctx.options.get("year", "n.d.")).strip() or "n.d."
        publisher = str(ctx.options.get("publisher", "")).strip()
        url = str(ctx.options.get("url", "")).strip()
        doi = str(ctx.options.get("doi", "")).strip()

        author_str = ", ".join(authors)
        first_last = re.sub(r"[^a-z0-9]", "", authors[0].split()[-1].lower()) or "ref"
        cite_key = f"{first_last}{year}"

        apa = f"{author_str} ({year}). {title}."
        if publisher:
            apa += f" {publisher}."
        if doi:
            apa += f" https://doi.org/{doi}"
        elif url:
            apa += f" {url}"

        mla = f'{author_str}. "{title}."'
        if publisher:
            mla += f" {publisher},"
        mla += f" {year}."
        if url:
            mla += f" {url}."

        chicago = f"{author_str}. {year}. {title}."
        if publisher:
            chicago += f" {publisher}."

        ieee = f'{author_str}, "{title},"'
        if publisher:
            ieee += f" {publisher},"
        ieee += f" {year}."

        bib_lines = [
            f"@misc{{{cite_key},",
            f"  author = {{{' and '.join(authors)}}},",
            f"  title = {{{title}}},",
            f"  year = {{{year}}},",
        ]
        if publisher:
            bib_lines.append(f"  publisher = {{{publisher}}},")
        if doi:
            bib_lines.append(f"  doi = {{{doi}}},")
        if url:
            bib_lines.append(f"  url = {{{url}}},")
        bib_lines.append("}")
        bibtex = "\n".join(bib_lines)

        payload = {
            "apa7": apa,
            "mla9": mla,
            "chicago": chicago,
            "ieee": ieee,
            "bibtex": bibtex,
        }
        return ProcessorResult(
            data=json.dumps(payload, indent=2).encode("utf-8"),
            filename=f"citations_{cite_key}.json",
            mime_type="application/json",
            extension=".json",
            metadata={"cite_key": cite_key, "styles": list(payload.keys())},
        )


class GpaCalculatorProcessor:
    tool_id = "gpa-calculator"
    allowed_mime_types = frozenset({"text/plain", "application/json"})

    def process(self, ctx: ProcessorContext) -> ProcessorResult:
        courses = ctx.options.get("courses")
        if not isinstance(courses, list) or not courses:
            raise ValidationError(
                code="MISSING_COURSES",
                message="Provide 'options.courses' as a non-empty list of {name, credits, grade}.",
            )

        scale = float(ctx.options.get("scale", 4.0))
        if scale not in {4.0, 10.0}:
            raise ValidationError(
                code="INVALID_SCALE",
                message="Option 'scale' must be 4.0 or 10.0.",
            )

        total_credits = 0.0
        total_points = 0.0
        breakdown: list[dict[str, Any]] = []

        for item in courses:
            if not isinstance(item, dict):
                raise ValidationError(code="INVALID_COURSE", message="Each course must be an object.")
            name = str(item.get("name", "Course"))
            credits = float(item.get("credits", 0))
            if credits <= 0:
                raise ValidationError(code="INVALID_CREDITS", message="Course credits must be positive.")

            raw_grade = item.get("grade")
            if isinstance(raw_grade, (int, float)):
                pts = float(raw_grade)
                if not (0.0 <= pts <= scale):
                    raise ValidationError(
                        code="GRADE_OUT_OF_RANGE",
                        message=f"Numeric grade {pts} is outside 0..{scale}.",
                    )
            else:
                letter = str(raw_grade).strip().upper()
                if letter not in _GRADE_POINTS_4:
                    raise ValidationError(
                        code="INVALID_GRADE",
                        message=f"Unknown letter grade '{letter}'.",
                    )
                pts = _GRADE_POINTS_4[letter] * (scale / 4.0)

            total_credits += credits
            total_points += pts * credits
            breakdown.append(
                {"name": name, "credits": credits, "grade": raw_grade, "grade_points": round(pts, 3)}
            )

        gpa = round(total_points / total_credits, 3) if total_credits > 0 else 0.0
        ratio = gpa / scale
        standing = (
            "Summa Cum Laude / Distinction"
            if ratio >= 0.925
            else "Magna Cum Laude / First Class"
            if ratio >= 0.85
            else "Cum Laude / Good Standing"
            if ratio >= 0.75
            else "Satisfactory"
            if ratio >= 0.5
            else "Academic Probation Risk"
        )

        report = {
            "scale": scale,
            "gpa": gpa,
            "total_credits": round(total_credits, 2),
            "total_quality_points": round(total_points, 3),
            "standing": standing,
            "courses": breakdown,
        }
        return ProcessorResult(
            data=json.dumps(report, indent=2).encode("utf-8"),
            filename="gpa_report.json",
            mime_type="application/json",
            extension=".json",
            metadata={"gpa": gpa, "scale": scale, "course_count": len(breakdown)},
        )


class GradeNeededCalculatorProcessor:
    tool_id = "grade-needed-calculator"
    allowed_mime_types = frozenset({"text/plain"})

    def process(self, ctx: ProcessorContext) -> ProcessorResult:
        try:
            current_grade = float(ctx.options["current_grade"])
            target_grade = float(ctx.options["target_grade"])
            final_weight = float(ctx.options["final_weight_percent"])
        except (KeyError, TypeError, ValueError) as exc:
            raise ValidationError(
                code="MISSING_GRADE_PARAMETERS",
                message="Provide numeric options: current_grade, target_grade, final_weight_percent.",
            ) from exc

        if not (0 < final_weight <= 100):
            raise ValidationError(
                code="INVALID_WEIGHT",
                message="final_weight_percent must be between 0 (exclusive) and 100.",
            )

        w = final_weight / 100.0
        needed = (target_grade - current_grade * (1.0 - w)) / w
        needed_rounded = round(needed, 2)
        achievable = needed_rounded <= 100.0

        report = {
            "current_grade": current_grade,
            "target_grade": target_grade,
            "final_weight_percent": final_weight,
            "score_needed_on_final": needed_rounded,
            "achievable_without_extra_credit": achievable,
            "summary": (
                f"You need {needed_rounded}% on the final exam to reach {target_grade}%."
                if achievable
                else f"Reaching {target_grade}% requires {needed_rounded}% (exceeds 100% without extra credit)."
            ),
        }
        return ProcessorResult(
            data=json.dumps(report, indent=2).encode("utf-8"),
            filename="grade_needed.json",
            mime_type="application/json",
            extension=".json",
            metadata={"score_needed": needed_rounded, "achievable": achievable},
        )


class ReadabilityAnalyzerProcessor:
    tool_id = "readability-analyzer"
    allowed_mime_types = frozenset({"text/plain"})

    def process(self, ctx: ProcessorContext) -> ProcessorResult:
        text = (ctx.text or "").strip()
        if not text:
            raise ValidationError(
                code="MISSING_TEXT",
                message="Readability Analyzer requires non-empty 'input.text'.",
            )

        words = re.findall(r"[A-Za-z0-9']+", text)
        word_count = len(words)
        if word_count == 0:
            raise ValidationError(
                code="NO_WORDS_FOUND",
                message="Input text must contain at least one word.",
            )

        sentences = [s for s in re.split(r"[.!?]+", text) if s.strip()]
        sentence_count = max(1, len(sentences))
        paragraphs = [p for p in text.splitlines() if p.strip()]
        syllables = sum(_count_syllables(w) for w in words)

        words_per_sentence = word_count / sentence_count
        syllables_per_word = syllables / word_count
        flesch_ease = round(206.835 - 1.015 * words_per_sentence - 84.6 * syllables_per_word, 2)
        fk_grade = round(0.39 * words_per_sentence + 11.8 * syllables_per_word - 15.59, 2)

        report = {
            "word_count": word_count,
            "character_count": len(text),
            "sentence_count": sentence_count,
            "paragraph_count": len(paragraphs),
            "syllable_count": syllables,
            "avg_words_per_sentence": round(words_per_sentence, 2),
            "flesch_reading_ease": flesch_ease,
            "flesch_kincaid_grade": max(0.0, fk_grade),
            "estimated_reading_minutes": round(word_count / 225.0, 2),
            "estimated_speaking_minutes": round(word_count / 135.0, 2),
        }
        return ProcessorResult(
            data=json.dumps(report, indent=2).encode("utf-8"),
            filename="readability_report.json",
            mime_type="application/json",
            extension=".json",
            metadata={"word_count": word_count, "flesch_reading_ease": flesch_ease},
        )


class StudyScheduleBuilderProcessor:
    tool_id = "study-schedule-builder"
    allowed_mime_types = frozenset({"text/plain"})

    def process(self, ctx: ProcessorContext) -> ProcessorResult:
        subjects = ctx.options.get("subjects")
        if not isinstance(subjects, list) or not subjects:
            raise ValidationError(
                code="MISSING_SUBJECTS",
                message="Provide 'options.subjects' as a non-empty list of subject names.",
            )

        days = int(ctx.options.get("days", 7))
        hours_per_day = float(ctx.options.get("hours_per_day", 3.0))
        if not (1 <= days <= 60) or not (0.5 <= hours_per_day <= 14.0):
            raise ValidationError(
                code="INVALID_SCHEDULE_BOUNDS",
                message="days must be 1..60 and hours_per_day must be 0.5..14.",
            )

        start = date.today()
        clean_subjects = [str(s).strip() for s in subjects if str(s).strip()]
        if not clean_subjects:
            raise ValidationError(code="MISSING_SUBJECTS", message="Subjects list cannot be empty.")

        sessions_per_day = max(1, min(len(clean_subjects), int(math.ceil(hours_per_day))))
        block_hours = round(hours_per_day / sessions_per_day, 2)
        plan: list[dict[str, Any]] = []

        cursor = 0
        for d in range(days):
            day_date = (start + timedelta(days=d)).isoformat()
            blocks = []
            for _ in range(sessions_per_day):
                subj = clean_subjects[cursor % len(clean_subjects)]
                cursor += 1
                mode = "Active Recall / Practice" if d % 2 == 1 else "Concept Review & Notes"
                blocks.append({"subject": subj, "hours": block_hours, "focus": mode})
            plan.append({"day": d + 1, "date": day_date, "blocks": blocks})

        report = {
            "total_days": days,
            "hours_per_day": hours_per_day,
            "total_study_hours": round(days * hours_per_day, 2),
            "schedule": plan,
        }
        return ProcessorResult(
            data=json.dumps(report, indent=2).encode("utf-8"),
            filename="study_schedule.json",
            mime_type="application/json",
            extension=".json",
            metadata={"total_days": days, "subjects": len(clean_subjects)},
        )


class PomodoroPlannerProcessor:
    tool_id = "pomodoro-planner"
    allowed_mime_types = frozenset({"text/plain"})

    def process(self, ctx: ProcessorContext) -> ProcessorResult:
        tasks = ctx.options.get("tasks") or ["Deep Focus Session"]
        if not isinstance(tasks, list) or not tasks:
            raise ValidationError(code="INVALID_TASKS", message="Option 'tasks' must be a list.")

        focus_min = int(ctx.options.get("focus_minutes", 25))
        short_break = int(ctx.options.get("short_break_minutes", 5))
        long_break = int(ctx.options.get("long_break_minutes", 15))
        cycles = int(ctx.options.get("cycles", max(1, len(tasks))))
        if not (1 <= cycles <= 20):
            raise ValidationError(code="INVALID_CYCLES", message="cycles must be between 1 and 20.")

        timeline: list[dict[str, Any]] = []
        elapsed = 0
        for i in range(1, cycles + 1):
            task_label = str(tasks[(i - 1) % len(tasks)])
            timeline.append(
                {
                    "type": "focus",
                    "cycle": i,
                    "task": task_label,
                    "start_minute": elapsed,
                    "duration_minutes": focus_min,
                }
            )
            elapsed += focus_min
            if i < cycles:
                is_long = i % 4 == 0
                brk = long_break if is_long else short_break
                timeline.append(
                    {
                        "type": "long_break" if is_long else "short_break",
                        "cycle": i,
                        "start_minute": elapsed,
                        "duration_minutes": brk,
                    }
                )
                elapsed += brk

        report = {
            "total_cycles": cycles,
            "total_minutes": elapsed,
            "total_focus_minutes": cycles * focus_min,
            "timeline": timeline,
        }
        return ProcessorResult(
            data=json.dumps(report, indent=2).encode("utf-8"),
            filename="pomodoro_plan.json",
            mime_type="application/json",
            extension=".json",
            metadata={"total_cycles": cycles, "total_minutes": elapsed},
        )


class FlashcardExporterProcessor:
    tool_id = "flashcard-exporter"
    allowed_mime_types = frozenset({"text/plain"})

    def process(self, ctx: ProcessorContext) -> ProcessorResult:
        raw = (ctx.text or "").strip()
        if not raw:
            raise ValidationError(
                code="MISSING_FLASHCARDS",
                message="Provide 'input.text' with one 'Front | Back' card per line.",
            )

        delimiter = str(ctx.options.get("delimiter", "|"))
        out_format = str(ctx.options.get("format", "anki-csv")).lower()
        if out_format not in {"anki-csv", "json"}:
            raise ValidationError(
                code="INVALID_FORMAT",
                message="Option 'format' must be 'anki-csv' or 'json'.",
            )

        cards: list[dict[str, str]] = []
        for line in raw.splitlines():
            stripped = line.strip()
            if not stripped or delimiter not in stripped:
                continue
            front, back = stripped.split(delimiter, 1)
            if front.strip() and back.strip():
                cards.append({"front": front.strip(), "back": back.strip()})

        if not cards:
            raise ValidationError(
                code="NO_VALID_CARDS",
                message=f"No valid cards found using delimiter '{delimiter}'.",
            )

        if out_format == "json":
            return ProcessorResult(
                data=json.dumps({"cards": cards, "count": len(cards)}, indent=2).encode("utf-8"),
                filename="flashcards.json",
                mime_type="application/json",
                extension=".json",
                metadata={"card_count": len(cards), "format": "json"},
            )

        buf = io.StringIO()
        writer = csv.writer(buf)
        for card in cards:
            writer.writerow([card["front"], card["back"]])
        return ProcessorResult(
            data=buf.getvalue().encode("utf-8"),
            filename="anki_flashcards.csv",
            mime_type="text/plain",
            extension=".csv",
            metadata={"card_count": len(cards), "format": "anki-csv"},
        )

from __future__ import annotations

import asyncio
import json
import os
import re
from typing import Any

import httpx
from google import genai
from google.genai import types
from pydantic import ValidationError

from .schemas import (
    AnalyzeRequest,
    AnalyzeResponse,
    ClarificationQuestionItem,
    ConfirmedRequirement,
    MissingDecision,
    ProjectBriefOutput,
    RawStage1to4Output,
    RawStage5to6Output,
    UnclearRequirement,
)

DEFAULT_MODEL = "gemini-3.5-flash-lite"
STAGE_TIMEOUT_SECONDS = 35.0
PLACEHOLDER_API_KEYS = {"", "MY_GEMINI_API_KEY", "YOUR_GEMINI_API_KEY"}


class AnalyzerServiceError(Exception):
    """Domain exception mapped cleanly to structured HTTP JSON error responses."""

    def __init__(self, status_code: int, code: str, message: str) -> None:
        super().__init__(message)
        self.status_code = status_code
        self.code = code
        self.message = message


def _get_gemini_client() -> tuple[genai.Client, str]:
    api_key = (os.environ.get("GEMINI_API_KEY") or "").strip()
    if api_key in PLACEHOLDER_API_KEYS:
        raise AnalyzerServiceError(
            status_code=503,
            code="MISSING_CREDENTIALS",
            message=(
                "Gemini API credentials are not configured on the server. "
                "Configure GEMINI_API_KEY in Settings > Secrets."
            ),
        )

    model_name = (os.environ.get("GEMINI_MODEL") or DEFAULT_MODEL).strip() or DEFAULT_MODEL
    client = genai.Client(
        api_key=api_key,
        http_options=types.HttpOptions(headers={"User-Agent": "aistudio-build"}),
    )
    return client, model_name


def _strip_json_fences(raw_text: str) -> str:
    cleaned = raw_text.strip()
    if cleaned.startswith("```"):
        cleaned = re.sub(r"^```(?:json)?\s*", "", cleaned, flags=re.IGNORECASE)
        cleaned = re.sub(r"\s*```$", "", cleaned)
    return cleaned.strip()


def _parse_ai_json(raw_text: str | None) -> dict[str, Any]:
    if not raw_text or not raw_text.strip():
        raise AnalyzerServiceError(
            status_code=502,
            code="INVALID_AI_RESPONSE",
            message="The AI service returned an empty response.",
        )

    cleaned = _strip_json_fences(raw_text)
    try:
        parsed = json.loads(cleaned)
    except json.JSONDecodeError as exc:
        raise AnalyzerServiceError(
            status_code=502,
            code="INVALID_AI_RESPONSE",
            message="The AI service returned malformed JSON that failed validation.",
        ) from exc

    if not isinstance(parsed, dict):
        raise AnalyzerServiceError(
            status_code=502,
            code="INVALID_AI_RESPONSE",
            message="The AI service returned a non-object JSON payload.",
        )
    return parsed


def _map_upstream_exception(exc: Exception) -> AnalyzerServiceError:
    if isinstance(exc, AnalyzerServiceError):
        return exc

    if isinstance(exc, (asyncio.TimeoutError, TimeoutError, httpx.TimeoutException)):
        return AnalyzerServiceError(
            status_code=504,
            code="AI_TIMEOUT",
            message="The requirement analysis request timed out. Please try again.",
        )

    status_code = getattr(exc, "status_code", None) or getattr(exc, "code", None)
    exc_text = f"{type(exc).__name__} {str(exc)}".upper()

    if status_code == 429 or "429" in exc_text or "RESOURCE_EXHAUSTED" in exc_text or "RATE" in exc_text:
        return AnalyzerServiceError(
            status_code=429,
            code="RATE_LIMITED",
            message="AI service rate limit reached. Please wait a moment and try again.",
        )

    if (
        status_code in (401, 403)
        or "API_KEY_INVALID" in exc_text
        or "PERMISSION_DENIED" in exc_text
        or "UNAUTHENTICATED" in exc_text
    ):
        return AnalyzerServiceError(
            status_code=502,
            code="MISSING_CREDENTIALS",
            message=(
                "The configured Gemini API key was rejected or lacks permission. "
                "Verify GEMINI_API_KEY in Settings > Secrets."
            ),
        )

    return AnalyzerServiceError(
        status_code=502,
        code="UPSTREAM_AI_ERROR",
        message="Unable to complete AI requirement analysis at this time. Please retry.",
    )


def _is_retryable(exc: Exception) -> bool:
    if isinstance(exc, (asyncio.TimeoutError, TimeoutError, httpx.TimeoutException, httpx.TransportError)):
        return True
    status_code = getattr(exc, "status_code", None)
    return isinstance(status_code, int) and status_code >= 500


async def _run_interaction_json(
    client: genai.Client,
    model_name: str,
    prompt: str,
    system_instruction: str,
    schema: dict[str, Any],
) -> dict[str, Any]:
    last_exc: Exception | None = None

    for attempt in range(2):
        try:
            def _invoke() -> str | None:
                interaction = client.interactions.create(
                    model=model_name,
                    input=prompt,
                    system_instruction=system_instruction,
                    store=False,
                    response_format={
                        "type": "text",
                        "mime_type": "application/json",
                        "schema": schema,
                    },
                )
                return interaction.output_text

            raw_output = await asyncio.wait_for(
                asyncio.to_thread(_invoke),
                timeout=STAGE_TIMEOUT_SECONDS,
            )
            return _parse_ai_json(raw_output)
        except AnalyzerServiceError:
            raise
        except Exception as exc:
            last_exc = exc
            if attempt == 0 and _is_retryable(exc):
                await asyncio.sleep(0.6)
                continue
            raise _map_upstream_exception(exc) from exc

    raise _map_upstream_exception(last_exc or RuntimeError("Upstream call failed"))


def _clean_evidence_phrase(phrase: str) -> str:
    return phrase.strip().strip("\"'“”`").strip()


def verify_evidence_in_request(evidence_phrase: str, original_request: str) -> bool:
    """
    Checks deterministically whether the quoted evidence phrase exists in the
    verbatim original client request (case-insensitive, collapsing whitespace).
    Supports ellipsis-split fragments only if every segment >= 3 chars appears in order.
    """
    clean_phrase = _clean_evidence_phrase(evidence_phrase)
    if len(clean_phrase) < 3 or not original_request:
        return False

    normalized_request = re.sub(r"\s+", " ", original_request).lower()

    if "..." in clean_phrase or "…" in clean_phrase:
        segments = [
            re.sub(r"\s+", " ", seg).strip().lower()
            for seg in re.split(r"\s*(?:\.\.\.|…)\s*", clean_phrase)
            if seg.strip()
        ]
        if not segments or any(len(seg) < 3 for seg in segments):
            return False
        cursor = 0
        for seg in segments:
            idx = normalized_request.find(seg, cursor)
            if idx == -1:
                return False
            cursor = idx + len(seg)
        return True

    normalized_phrase = re.sub(r"\s+", " ", clean_phrase).lower()
    return normalized_phrase in normalized_request


def validate_and_reconcile_evidence(
    stage1to4: RawStage1to4Output,
    original_request: str,
) -> tuple[list[ConfirmedRequirement], list[UnclearRequirement], list[MissingDecision]]:
    """
    Enforces strict evidence grounding:
    - Confirmed items whose evidence_phrase cannot be found verbatim in original_request
      are NEVER silently kept as confirmed requirements; they are moved to `unclear`
      and flagged with `needs_review=True`.
    - Unclear items with unverified evidence remain in `unclear` and are flagged with
      `needs_review=True`.
    """
    verified_confirmed: list[ConfirmedRequirement] = []
    verified_unclear: list[UnclearRequirement] = []

    for idx, item in enumerate(stage1to4.confirmed, start=1):
        item_id = item.id.strip() or f"conf-{idx}"
        phrase = _clean_evidence_phrase(item.evidence_phrase)
        is_verified = verify_evidence_in_request(phrase, original_request)

        if is_verified:
            verified_confirmed.append(
                ConfirmedRequirement(
                    id=item_id,
                    title=item.title.strip(),
                    description=item.description.strip(),
                    evidence_phrase=phrase,
                    evidence_verified=True,
                    needs_review=False,
                    review_reason=None,
                    impact_area=item.impact_area.strip() if item.impact_area else None,
                )
            )
        else:
            # Never silently convert unsupported AI findings into confirmed requirements.
            verified_unclear.append(
                UnclearRequirement(
                    id=f"review-{item_id}",
                    title=item.title.strip(),
                    evidence_phrase=phrase or "No verifiable phrase quoted",
                    why_unclear=(
                        f"AI suggested this requirement ({item.description.strip()}), "
                        "but the quoted evidence phrase was not found in the original client request."
                    ),
                    what_needs_clarification=(
                        "Human review required: confirm whether this requirement was explicitly "
                        "requested by the client before including it in confirmed scope."
                    ),
                    evidence_verified=False,
                    needs_review=True,
                    review_reason=(
                        "Quoted evidence phrase could not be verified verbatim in the original client request."
                    ),
                )
            )

    for idx, item in enumerate(stage1to4.unclear, start=1):
        item_id = item.id.strip() or f"unc-{idx}"
        phrase = _clean_evidence_phrase(item.evidence_phrase)
        is_verified = verify_evidence_in_request(phrase, original_request)

        verified_unclear.append(
            UnclearRequirement(
                id=item_id,
                title=item.title.strip(),
                evidence_phrase=phrase or "No verifiable phrase quoted",
                why_unclear=item.why_unclear.strip(),
                what_needs_clarification=item.what_needs_clarification.strip(),
                evidence_verified=is_verified,
                needs_review=not is_verified,
                review_reason=(
                    None
                    if is_verified
                    else "Quoted evidence phrase could not be verified verbatim in the original client request."
                ),
            )
        )

    cleaned_missing: list[MissingDecision] = []
    for idx, item in enumerate(stage1to4.missing, start=1):
        cleaned_missing.append(
            MissingDecision(
                id=item.id.strip() or f"miss-{idx}",
                decision=item.decision.strip(),
                why_it_matters=item.why_it_matters.strip(),
                suggested_question=item.suggested_question.strip(),
            )
        )

    return verified_confirmed, verified_unclear, cleaned_missing


STAGE1TO4_SCHEMA: dict[str, Any] = {
    "type": "object",
    "properties": {
        "summary": {
            "type": "string",
            "description": "Concise 1-2 sentence objective summary of confirmed vs unclear/missing scope.",
        },
        "confirmed": {
            "type": "array",
            "items": {
                "type": "object",
                "properties": {
                    "id": {"type": "string"},
                    "title": {"type": "string"},
                    "description": {"type": "string"},
                    "evidence_phrase": {
                        "type": "string",
                        "description": "Exact verbatim substring copied character-for-character from original_request.",
                    },
                    "impact_area": {"type": "string"},
                },
                "required": ["id", "title", "description", "evidence_phrase"],
            },
        },
        "unclear": {
            "type": "array",
            "items": {
                "type": "object",
                "properties": {
                    "id": {"type": "string"},
                    "title": {"type": "string"},
                    "evidence_phrase": {
                        "type": "string",
                        "description": "Exact verbatim substring copied character-for-character from original_request.",
                    },
                    "why_unclear": {"type": "string"},
                    "what_needs_clarification": {"type": "string"},
                },
                "required": [
                    "id",
                    "title",
                    "evidence_phrase",
                    "why_unclear",
                    "what_needs_clarification",
                ],
            },
        },
        "missing": {
            "type": "array",
            "items": {
                "type": "object",
                "properties": {
                    "id": {"type": "string"},
                    "decision": {"type": "string"},
                    "why_it_matters": {"type": "string"},
                    "suggested_question": {"type": "string"},
                },
                "required": ["id", "decision", "why_it_matters", "suggested_question"],
            },
        },
    },
    "required": ["summary", "confirmed", "unclear", "missing"],
}

STAGE5TO6_SCHEMA: dict[str, Any] = {
    "type": "object",
    "properties": {
        "clarification_questions": {
            "type": "array",
            "items": {
                "type": "object",
                "properties": {
                    "id": {"type": "string"},
                    "question": {"type": "string"},
                    "related_requirement": {"type": "string"},
                    "reason_for_asking": {"type": "string"},
                    "priority": {
                        "type": "string",
                        "enum": ["critical", "important", "optional"],
                    },
                    "target_category": {
                        "type": "string",
                        "enum": ["unclear", "missing"],
                    },
                },
                "required": [
                    "id",
                    "question",
                    "related_requirement",
                    "reason_for_asking",
                    "priority",
                    "target_category",
                ],
            },
        },
        "project_brief": {
            "type": "object",
            "properties": {
                "project_overview": {"type": "string"},
                "project_objectives": {"type": "string"},
                "confirmed_features": {"type": "string"},
                "deliverables": {"type": "string"},
                "project_constraints": {"type": "string"},
                "client_responsibilities": {"type": "string"},
                "developer_responsibilities": {"type": "string"},
                "unresolved_decisions": {"type": "string"},
                "clarification_questions": {"type": "string"},
                "acceptance_criteria": {"type": "string"},
            },
            "required": [
                "project_overview",
                "project_objectives",
                "confirmed_features",
                "deliverables",
                "project_constraints",
                "client_responsibilities",
                "developer_responsibilities",
                "unresolved_decisions",
                "clarification_questions",
                "acceptance_criteria",
            ],
        },
    },
    "required": ["clarification_questions", "project_brief"],
}


def _normalize_brief(
    brief: ProjectBriefOutput,
    confirmed: list[ConfirmedRequirement],
    unclear: list[UnclearRequirement],
    missing: list[MissingDecision],
    questions: list[ClarificationQuestionItem],
) -> ProjectBriefOutput:
    def _or_tbc(text: str) -> str:
        cleaned = (text or "").strip()
        return cleaned if cleaned else "To be confirmed"

    # Strict scope integrity rule: never emit confirmed features or deliverables
    # when zero verified confirmed requirements exist.
    confirmed_features = (
        _or_tbc(brief.confirmed_features) if confirmed else "To be confirmed"
    )
    deliverables = _or_tbc(brief.deliverables) if confirmed else "To be confirmed"

    unresolved = _or_tbc(brief.unresolved_decisions)
    if (not unclear and not missing) and unresolved == "To be confirmed":
        unresolved = "To be confirmed"

    questions_text = _or_tbc(brief.clarification_questions)
    if questions and questions_text == "To be confirmed":
        questions_text = "\n".join(
            f"{idx}. {q.question}" for idx, q in enumerate(questions, start=1)
        )

    return ProjectBriefOutput(
        project_overview=_or_tbc(brief.project_overview),
        project_objectives=_or_tbc(brief.project_objectives),
        confirmed_features=confirmed_features,
        deliverables=deliverables,
        project_constraints=_or_tbc(brief.project_constraints),
        client_responsibilities=_or_tbc(brief.client_responsibilities),
        developer_responsibilities=_or_tbc(brief.developer_responsibilities),
        unresolved_decisions=unresolved,
        clarification_questions=questions_text,
        acceptance_criteria=_or_tbc(brief.acceptance_criteria),
    )


async def run_requirement_analysis(payload: AnalyzeRequest) -> AnalyzeResponse:
    """
    Executes BriefReady's 6-stage requirement intelligence pipeline via Gemini API:
      Stage 1: Extract explicit project requirements.
      Stage 2: Identify ambiguous statements.
      Stage 3: Identify important missing decisions.
      Stage 4: Classify as Confirmed, Unclear, or Missing + strict evidence validation.
      Stage 5: Generate relevant clarification questions from verified unclear/missing items.
      Stage 6: Generate a structured editable project brief strictly from verified scope.
    """
    client, model_name = _get_gemini_client()

    stage1to4_system = (
        "You are a senior software requirements analyst for BriefReady.\n"
        "Perform Stages 1 to 4 strictly without inventing facts:\n"
        "Stage 1: Extract explicit, concrete project requirements clearly requested.\n"
        "Stage 2: Identify subjective, vague, or ambiguous statements (e.g., 'modern', 'fast', 'ASAP', 'user-friendly').\n"
        "Stage 3: Identify critical missing technical, scope, timeline, budget, content, or compliance decisions absent from the request.\n"
        "  Use context-aware gap analysis based on project_category ONLY to flag missing decisions (never confirm unstated features):\n"
        "  - Website Development: check page count/sitemap, content & copy ownership, integrations/forms, hosting & domain expectations.\n"
        "  - E-commerce Website: check payment gateway/provider, initial product catalogue size & variants, shipping/tax rules, return & refund process.\n"
        "  - Mobile Application: check target platforms (iOS/Android/cross-platform), authentication method, device compatibility, required device permissions & store publishing.\n"
        "  - Web Application / Dashboard: check user roles & permissions, data sources/API integrations, export/reporting needs, authentication & hosting.\n"
        "  - Software Automation: check trigger conditions, source/target systems & API access, error/retry handling, run frequency & volume.\n"
        "Stage 4: Classify every finding strictly into 'confirmed', 'unclear', or 'missing'.\n\n"
        "STRICT RULES:\n"
        "- Only classify a requirement as 'confirmed' if it is explicitly and unambiguously stated.\n"
        "- Every 'confirmed' and 'unclear' item MUST include 'evidence_phrase': an EXACT verbatim substring copied character-for-character from original_request.\n"
        "- Never invent deadlines, budgets, technologies, team roles, or features.\n"
        "- Keep IDs concise and unique (e.g., 'conf-1', 'unc-1', 'miss-1')."
    )

    stage1to4_prompt = json.dumps(
        {
            "project_name": payload.project_name,
            "project_category": payload.project_category,
            "original_request": payload.original_request,
            "additional_context": payload.additional_context or "",
        },
        ensure_ascii=False,
    )

    raw_stage1to4_dict = await _run_interaction_json(
        client=client,
        model_name=model_name,
        prompt=stage1to4_prompt,
        system_instruction=stage1to4_system,
        schema=STAGE1TO4_SCHEMA,
    )

    try:
        parsed_stage1to4 = RawStage1to4Output.model_validate(raw_stage1to4_dict)
    except ValidationError as exc:
        raise AnalyzerServiceError(
            status_code=502,
            code="INVALID_AI_RESPONSE",
            message="The AI extraction response did not match the required schema.",
        ) from exc

    confirmed, unclear, missing = validate_and_reconcile_evidence(
        parsed_stage1to4, payload.original_request
    )

    stage5to6_system = (
        "You are assembling Stages 5 and 6 for BriefReady from verified findings.\n"
        "Stage 5 (clarification_questions): Generate practical, client-ready questions strictly tied to the provided 'unclear' and 'missing' items. "
        "Phrase every question as a polite, direct question ending with '?'. "
        "Assign priority ('critical', 'important', or 'optional') and target_category ('unclear' or 'missing'). Do not add unrelated questions.\n"
        "Stage 6 (project_brief): Assemble a professional, editable project brief.\n"
        "STRICT RULES:\n"
        "- Use ONLY the verified 'confirmed' requirements for 'confirmed_features' and 'deliverables'.\n"
        "- NEVER invent deadlines, budgets, technologies, features, client/developer responsibilities, or acceptance criteria.\n"
        "- For any section not explicitly supported by verified confirmed requirements or provided context, output exactly: \"To be confirmed\".\n"
        "- List unresolved unclear/missing findings in 'unresolved_decisions'."
    )

    stage5to6_prompt = json.dumps(
        {
            "project_name": payload.project_name,
            "project_category": payload.project_category,
            "additional_context": payload.additional_context or "",
            "summary": parsed_stage1to4.summary,
            "verified_confirmed": [item.model_dump() for item in confirmed],
            "unclear": [item.model_dump() for item in unclear],
            "missing": [item.model_dump() for item in missing],
        },
        ensure_ascii=False,
    )

    raw_stage5to6_dict = await _run_interaction_json(
        client=client,
        model_name=model_name,
        prompt=stage5to6_prompt,
        system_instruction=stage5to6_system,
        schema=STAGE5TO6_SCHEMA,
    )

    try:
        parsed_stage5to6 = RawStage5to6Output.model_validate(raw_stage5to6_dict)
    except ValidationError as exc:
        raise AnalyzerServiceError(
            status_code=502,
            code="INVALID_AI_RESPONSE",
            message="The AI project brief response did not match the required schema.",
        ) from exc

    questions: list[ClarificationQuestionItem] = []
    for idx, q in enumerate(parsed_stage5to6.clarification_questions, start=1):
        questions.append(
            ClarificationQuestionItem(
                id=q.id.strip() or f"q-{idx}",
                question=q.question.strip(),
                related_requirement=q.related_requirement.strip(),
                reason_for_asking=q.reason_for_asking.strip(),
                priority=q.priority,
                target_category=q.target_category,
            )
        )

    normalized_brief = _normalize_brief(
        parsed_stage5to6.project_brief,
        confirmed,
        unclear,
        missing,
        questions,
    )

    summary_text = parsed_stage1to4.summary.strip() or (
        f"Identified {len(confirmed)} confirmed requirement(s), "
        f"{len(unclear)} unclear statement(s), and {len(missing)} missing decision(s)."
    )

    return AnalyzeResponse(
        project_name=payload.project_name,
        project_category=payload.project_category,
        summary=summary_text,
        confirmed=confirmed,
        unclear=unclear,
        missing=missing,
        clarification_questions=questions,
        project_brief=normalized_brief,
    )

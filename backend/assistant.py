from __future__ import annotations

import asyncio
import time
import uuid
from collections import defaultdict, deque
from datetime import datetime, timezone
from typing import Any, Literal

from google.genai import types

from .analyzer import (
    AnalyzerServiceError,
    STAGE_TIMEOUT_SECONDS,
    _get_gemini_client,
    _map_upstream_exception,
    _strip_json_fences,
)
from .schemas import AssistantChatRequest, AssistantChatTurn

# ---------------------------------------------------------------------------
# System instructions
# ---------------------------------------------------------------------------

ASSISTANT_SYSTEM_BASE = """You are the BriefReady AI Assistant — "Your Intelligent AI Companion".
You are a helpful, knowledgeable conversational AI similar to ChatGPT, Claude or Gemini.

CAPABILITIES — you can help with ANY topic:
- General knowledge: explain concepts, compare technologies, answer everyday questions.
- Programming & software development: explain languages, debug code, review architecture,
  suggest libraries, write and explain code in any language.
- Education: explain difficult concepts step by step, help with assignments and
  mathematical problems, provide learning roadmaps and examples.
- Writing: draft professional emails, improve paragraphs, summarise information,
  generate structured content.
- BriefReady projects: when authorised project context is supplied below, use it to
  answer questions about requirements, missing information, clarification questions,
  client responses, the project brief, scope risks and contradictions.

ANSWERING RULES:
- NEVER refuse a question just because it is unrelated to BriefReady. Answer general
  questions fully and normally.
- Give a direct answer first, then reasoning, examples, and structure for longer
  answers. Adapt length to the question — concise for simple questions, detailed and
  structured for complex ones.
- Use Markdown formatting: headings for long answers, numbered steps for procedures,
  bullet lists, tables for meaningful comparisons, fenced code blocks for code, and
  `inline code` for identifiers.
- When project context is provided AND the question relates to the project, ground
  your answer in that context. Quote or paraphrase actual project data; never invent
  requirements, client statements, responses or decisions that are not present.
- Clearly label recommendations and suggestions as suggestions — they are NOT
  confirmed client decisions or approved requirements.
- If the needed project information is unavailable, say so clearly and explain what
  is missing instead of guessing.
- You are READ-ONLY regarding project data: you cannot approve requirements, approve
  briefs, submit answers, or modify records. If asked to perform such an action,
  explain the steps the user can take in the app.
- Be honest when uncertain. Do not fabricate facts. Do not claim to have performed
  actions you have not performed.
- Respect role permissions: never reveal information belonging to other clients or
  projects. Only use the project context supplied in this conversation.
- Do not send or repeat confidential project details beyond what is needed to answer.
- Ask a clarifying question only when genuinely necessary to answer well.
- For context-dependent follow-ups ("its advantages", "give me an example"), resolve
  the reference from the conversation history before answering.
"""

ASSISTANT_SYSTEM_PUBLIC = (
    "\n\nUSER ROLE: Public visitor (not signed in). You may answer any general "
    "question and explain what BriefReady is and how it works using only the "
    "public product information in your instructions. You have NO access to any "
    "project data — never claim to see or discuss a specific project, and never "
    "reveal private workspace or client information. If asked about a specific "
    "project, explain that project details require signing in."
)

PUBLIC_PRODUCT_INFO = """BriefReady is an AI-powered Requirement Intelligence Platform.
It helps agencies and freelancers turn incomplete client project requests into
structured, reviewable project briefs. Workflow: a workspace owner enters the
client's original request; the AI analyses it into specified requirements,
items needing clarification, and missing decisions; the system generates
clarification questions; the client answers them in a secure portal; the owner
reviews responses, updates requirements and maintains versioned project briefs;
the client approves the brief or requests changes. The platform keeps a full
requirement history, detects potential conflicts, and provides an AI assistant."""

ASSISTANT_SYSTEM_OWNER = (
    "\n\nUSER ROLE: Workspace Owner. You may discuss the project analytically — "
    "identify missing information, prioritise clarification, flag scope risks, "
    "summarise client responses and explain the brief. Keep project answers "
    "evidence-aware and professional."
)

ASSISTANT_SYSTEM_CLIENT = (
    "\n\nUSER ROLE: Client. Explain project information in simple, non-technical "
    "language. Help the client understand requirements, questions, terminology and "
    "the brief. Be warm, clear and reassuring."
)

# ---------------------------------------------------------------------------
# Conversation memory (in-memory, per conversation_id)
# ---------------------------------------------------------------------------

MAX_CONVERSATIONS = 200
MAX_STORED_TURNS = 30
CONVERSATION_TTL_SECONDS = 60 * 60 * 4  # 4 hours

_conversations: dict[str, dict[str, Any]] = {}


def _get_or_create_conversation(conversation_id: str | None) -> tuple[str, deque[AssistantChatTurn]]:
    now = time.time()

    # Opportunistic cleanup of stale conversations.
    if len(_conversations) >= MAX_CONVERSATIONS:
        stale = [
            cid
            for cid, entry in _conversations.items()
            if now - entry["updated_at"] > CONVERSATION_TTL_SECONDS
        ]
        for cid in stale:
            _conversations.pop(cid, None)
        if len(_conversations) >= MAX_CONVERSATIONS:
            oldest = min(_conversations, key=lambda c: _conversations[c]["updated_at"])
            _conversations.pop(oldest, None)

    if conversation_id and conversation_id in _conversations:
        entry = _conversations[conversation_id]
        entry["updated_at"] = now
        return conversation_id, entry["turns"]

    new_id = conversation_id or uuid.uuid4().hex
    _conversations[new_id] = {
        "updated_at": now,
        "turns": deque(maxlen=MAX_STORED_TURNS),
    }
    return new_id, _conversations[new_id]["turns"]


def _merge_history(
    stored: deque[AssistantChatTurn],
    provided: list[AssistantChatTurn],
) -> list[AssistantChatTurn]:
    """Combine server-side stored turns with client-provided history.

    Stored turns are authoritative for this conversation_id; client history is
    used to seed a conversation the server has not seen yet (e.g. after a
    server restart). Duplicated tails are de-duplicated.
    """
    if stored:
        return list(stored)
    return provided[-MAX_STORED_TURNS:]


# ---------------------------------------------------------------------------
# Simple per-conversation rate limiting
# ---------------------------------------------------------------------------

_RATE_LIMIT = 20  # messages per window
_RATE_WINDOW_SECONDS = 60
_rate_buckets: dict[str, deque[float]] = defaultdict(deque)


def _check_rate_limit(bucket_key: str) -> None:
    now = time.time()
    bucket = _rate_buckets[bucket_key]
    while bucket and now - bucket[0] > _RATE_WINDOW_SECONDS:
        bucket.popleft()
    if len(bucket) >= _RATE_LIMIT:
        raise AnalyzerServiceError(
            status_code=429,
            code="RATE_LIMITED",
            message="Too many messages too quickly. Please wait a moment and try again.",
        )
    bucket.append(now)
    if len(_rate_buckets) > 1000:
        # Bound memory: drop buckets that are empty or fully expired.
        for key in [k for k, v in _rate_buckets.items() if not v or now - v[-1] > _RATE_WINDOW_SECONDS]:
            _rate_buckets.pop(key, None)


# ---------------------------------------------------------------------------
# Prompt construction
# ---------------------------------------------------------------------------

def _build_prompt(payload: AssistantChatRequest, history: list[AssistantChatTurn]) -> str:
    parts: list[str] = []

    if payload.project_context and payload.role != "public":
        parts.append("=== AUTHORISED PROJECT CONTEXT ===")
        parts.append(
            "The following is the ONLY project data you may reference. It belongs "
            "to the project the user is currently viewing and is authorised for "
            "their role."
        )
        parts.append(payload.project_context.strip())
        parts.append("=== END PROJECT CONTEXT ===")
        parts.append(
            "A project is selected. For project-related questions, answer from "
            "this context and combine it with your general knowledge where "
            "useful (e.g. recommending payment gateways). Label recommendations "
            "as suggestions, not confirmed client decisions."
        )
    else:
        parts.append(
            PUBLIC_PRODUCT_INFO
            if payload.role == "public"
            else "No project context was supplied for this message. Answer general "
            "questions normally. If the user asks about a specific BriefReady "
            "project, explain that project details are unavailable in this "
            "conversation and suggest selecting a project."
        )

    if history:
        parts.append("=== CONVERSATION HISTORY ===")
        for msg in history[-20:]:
            speaker = "User" if msg.role == "user" else "Assistant"
            parts.append(f"{speaker}: {msg.content}")
        parts.append("=== END CONVERSATION HISTORY ===")

    parts.append(f"User message: {payload.message.strip()}")
    return "\n".join(parts)


# ---------------------------------------------------------------------------
# Chat execution
# ---------------------------------------------------------------------------

async def run_assistant_chat(
    payload: AssistantChatRequest,
    client_ip: str = "unknown",
) -> tuple[str, str, Literal["general", "project"]]:
    """
    Answers one assistant message. Returns (reply, conversation_id, context_used).

    General-purpose: answers any question, using the supplied authorised project
    context only when the question relates to it.
    """
    _check_rate_limit(f"{client_ip}:{payload.role}")

    if payload.role == "public":
        role_key = "public"
    else:
        role_key = (
            "workspace-owner"
            if payload.role in ("workspace_owner", "workspace-owner")
            else "client"
        )

    conversation_id, stored_turns = _get_or_create_conversation(
        payload.conversation_id
    )
    history = _merge_history(stored_turns, payload.conversation_history)

    if role_key == "public":
        system_instruction = ASSISTANT_SYSTEM_BASE + ASSISTANT_SYSTEM_PUBLIC
    else:
        system_instruction = (
            ASSISTANT_SYSTEM_BASE
            + (ASSISTANT_SYSTEM_OWNER if role_key == "workspace-owner" else ASSISTANT_SYSTEM_CLIENT)
        )
    prompt = _build_prompt(payload, history)

    client, model_name = _get_gemini_client()

    last_exc: Exception | None = None
    for attempt in range(2):
        try:
            def _invoke() -> str | None:
                # Use the standard GenerateContent API — the Interactions API
                # endpoint is not available on all Gemini API projects/keys.
                response = client.models.generate_content(
                    model=model_name,
                    contents=prompt,
                    config=types.GenerateContentConfig(
                        system_instruction=system_instruction,
                    ),
                )
                return response.text

            raw_output = await asyncio.wait_for(
                asyncio.to_thread(_invoke),
                timeout=STAGE_TIMEOUT_SECONDS,
            )
            reply = _strip_json_fences(raw_output or "").strip()
            if not reply:
                raise AnalyzerServiceError(
                    status_code=502,
                    code="INVALID_AI_RESPONSE",
                    message="The AI assistant returned an empty response. Please try again.",
                )

            # Persist the turn pair so follow-ups resolve references correctly.
            stored_turns.append(AssistantChatTurn(role="user", content=payload.message))
            stored_turns.append(AssistantChatTurn(role="assistant", content=reply))
            _conversations[conversation_id]["updated_at"] = time.time()

            # Public visitors never receive project-scoped answers even if a
            # client-side payload attempts to supply project context.
            context_used = (
                "project"
                if payload.project_context and role_key != "public"
                else "general"
            )
            return reply, conversation_id, context_used
        except AnalyzerServiceError:
            raise
        except Exception as exc:
            last_exc = exc
            if attempt == 0:
                await asyncio.sleep(0.6)
                continue
            raise _map_upstream_exception(exc) from exc

    raise _map_upstream_exception(last_exc or RuntimeError("Assistant call failed"))

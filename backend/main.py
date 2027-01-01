from __future__ import annotations

import logging
import os
import time
from collections import defaultdict, deque
from datetime import datetime, timezone

from dotenv import load_dotenv
from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from .analyzer import AnalyzerServiceError, run_requirement_analysis
from .assistant import run_assistant_chat
from .project_store import (
    ProjectStoreError,
    apply_client_action,
    import_projects_for_owner,
    is_configured as project_store_configured,
    save_project_for_owner,
)
from .schemas import (
    AnalyzeRequest,
    AnalyzeResponse,
    AssistantChatRequest,
    AssistantChatResponse,
    ErrorResponse,
    ProjectActionRequest,
    ProjectImportRequest,
    ProjectSaveRequest,
)

load_dotenv(override=False)

# Configure minimal service logging without recording confidential client request payloads.
logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(message)s")
logger = logging.getLogger("briefready.api")

app = FastAPI(
    title="BriefReady Requirement Intelligence API",
    version="1.0.0",
    docs_url=None,
    redoc_url=None,
)

# CORS: only the configured frontend origins may call the API directly.
# Set CORS_ORIGINS in production to your deployed frontend origin(s),
# e.g. CORS_ORIGINS="https://briefready.vercel.app". Same-origin deployments
# (server.ts proxy) do not need CORS at all.
_cors_origins = [
    o.strip()
    for o in os.environ.get(
        "CORS_ORIGINS",
        "http://localhost:3000,http://localhost:5173,http://127.0.0.1:3000",
    ).split(",")
    if o.strip()
]
app.add_middleware(
    CORSMiddleware,
    allow_origins=_cors_origins,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["Content-Type", "Accept"],
    max_age=600,
)

# Lightweight per-IP rate limit for the AI endpoints (in-memory, per process).
_RATE_LIMIT = 20
_RATE_WINDOW_SECONDS = 60
_rate_buckets: dict[str, deque[float]] = defaultdict(deque)


def _check_rate_limit(bucket_key: str) -> bool:
    now = time.monotonic()
    bucket = _rate_buckets[bucket_key]
    while bucket and now - bucket[0] > _RATE_WINDOW_SECONDS:
        bucket.popleft()
    if len(bucket) >= _RATE_LIMIT:
        return False
    bucket.append(now)
    return True


def _client_ip(request: Request) -> str:
    return request.client.host if request.client else "unknown"


@app.exception_handler(RequestValidationError)
async def validation_exception_handler(
    _request: Request, exc: RequestValidationError
) -> JSONResponse:
    errors = exc.errors()
    first = errors[0] if errors else {}
    err_type = str(first.get("type", ""))
    raw_msg = str(first.get("msg", "Invalid request payload."))
    clean_msg = raw_msg.removeprefix("Value error, ").strip()

    if err_type == "json_invalid":
        return JSONResponse(
            status_code=400,
            content=ErrorResponse(
                error="Invalid JSON request body.",
                code="INVALID_JSON",
            ).model_dump(),
        )

    is_empty = "empty" in clean_msg.lower() or "missing" in err_type.lower()
    return JSONResponse(
        status_code=400,
        content=ErrorResponse(
            error=clean_msg or "Validation failed for analysis request.",
            code="EMPTY_INPUT" if is_empty else "VALIDATION_ERROR",
        ).model_dump(),
    )


@app.exception_handler(AnalyzerServiceError)
async def analyzer_exception_handler(
    _request: Request, exc: AnalyzerServiceError
) -> JSONResponse:
    logger.warning("Analysis error code=%s status=%d", exc.code, exc.status_code)
    return JSONResponse(
        status_code=exc.status_code,
        content=ErrorResponse(error=exc.message, code=exc.code).model_dump(),
    )


@app.exception_handler(ProjectStoreError)
async def project_store_exception_handler(
    _request: Request, exc: ProjectStoreError
) -> JSONResponse:
    logger.warning("Project store error code=%s status=%d", exc.code, exc.status_code)
    return JSONResponse(
        status_code=exc.status_code,
        content=ErrorResponse(error=exc.message, code=exc.code).model_dump(),
    )


@app.exception_handler(Exception)
async def unhandled_exception_handler(
    _request: Request, _exc: Exception
) -> JSONResponse:
    logger.error("Unhandled backend exception during request processing")
    return JSONResponse(
        status_code=500,
        content=ErrorResponse(
            error="An unexpected backend error occurred while analyzing requirements.",
            code="INTERNAL_ERROR",
        ).model_dump(),
    )


@app.get("/api/health")
async def health_check() -> dict[str, str]:
    api_key = (os.environ.get("GEMINI_API_KEY") or "").strip()
    configured = bool(api_key and api_key != "MY_GEMINI_API_KEY")
    return {
        "status": "ok",
        "ai_configured": "true" if configured else "false",
    }


@app.post("/api/analyze", response_model=AnalyzeResponse)
async def analyze_requirements(
    payload: AnalyzeRequest, request: Request
) -> AnalyzeResponse:
    # Do not log client request text or context to protect confidential project details.
    ip = _client_ip(request)
    if not _check_rate_limit(f"analyze:{ip}"):
        return JSONResponse(
            status_code=429,
            content=ErrorResponse(
                error="Too many analysis requests. Please wait a moment and try again.",
                code="RATE_LIMITED",
            ).model_dump(),
        )
    logger.info("Processing requirement analysis request category=%s", payload.project_category)
    return await run_requirement_analysis(payload)


@app.post("/api/assistant/chat", response_model=AssistantChatResponse)
async def assistant_chat(
    payload: AssistantChatRequest, request: Request
) -> AssistantChatResponse:
    # Project context is supplied by the client app for the currently authorised
    # project only; the assistant never accesses other projects' data. The
    # endpoint is fully independent of POST /api/analyze.
    client_ip = _client_ip(request)
    if not _check_rate_limit(f"chat:{client_ip}"):
        return JSONResponse(
            status_code=429,
            content={
                "success": False,
                "error": "Too many messages. Please wait a moment and try again.",
                "code": "RATE_LIMITED",
            },
        )
    logger.info("Processing assistant chat role=%s", payload.role)
    reply, conversation_id, context_used = await run_assistant_chat(
        payload, client_ip=client_ip
    )
    return AssistantChatResponse(
        success=True,
        conversation_id=conversation_id,
        reply=reply,
        context_used=context_used,
        timestamp=datetime.now(timezone.utc).isoformat(),
    )


# ---------------------------------------------------------------------------
# Persistent project storage (Supabase). All writes are authorized server-side:
# owners upsert whole documents; clients submit documents that are merged
# through a strict whitelist of client-owned fields only.
# ---------------------------------------------------------------------------


@app.get("/api/project-store/status")
async def project_store_status() -> dict[str, str]:
    return {"configured": "true" if project_store_configured() else "false"}


@app.post("/api/project/save")
async def project_save(
    payload: ProjectSaveRequest, request: Request
) -> dict:
    ip = _client_ip(request)
    if not _check_rate_limit(f"project-save:{ip}"):
        return JSONResponse(
            status_code=429,
            content=ErrorResponse(
                error="Too many save requests. Please wait and try again.",
                code="RATE_LIMITED",
            ).model_dump(),
        )
    return await save_project_for_owner(
        payload.analysis, request.headers.get("authorization")
    )


@app.post("/api/project/action")
async def project_action(
    payload: ProjectActionRequest, request: Request
) -> dict:
    ip = _client_ip(request)
    if not _check_rate_limit(f"project-action:{ip}"):
        return JSONResponse(
            status_code=429,
            content=ErrorResponse(
                error="Too many update requests. Please wait and try again.",
                code="RATE_LIMITED",
            ).model_dump(),
        )
    return await apply_client_action(
        payload.project_id,
        payload.analysis,
        request.headers.get("authorization"),
    )


@app.post("/api/project/import")
async def project_import(
    payload: ProjectImportRequest, request: Request
) -> dict:
    return await import_projects_for_owner(
        payload.analyses, request.headers.get("authorization")
    )

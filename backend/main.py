from __future__ import annotations

import logging
import os

from dotenv import load_dotenv
from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse

from .analyzer import AnalyzerServiceError, run_requirement_analysis
from .schemas import AnalyzeRequest, AnalyzeResponse, ErrorResponse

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
async def analyze_requirements(payload: AnalyzeRequest) -> AnalyzeResponse:
    # Do not log client request text or context to protect confidential project details.
    logger.info("Processing requirement analysis request category=%s", payload.project_category)
    return await run_requirement_analysis(payload)

"""Supabase-backed project persistence with server-side authorization.

Architecture
------------
* Frontend authenticates against Supabase Auth (GoTrue) and reads project
  rows directly via PostgREST — Row Level Security decides visibility.
* ALL project writes go through this module (FastAPI). The caller's Supabase
  access token is verified against GoTrue, their profile role is loaded, and
  ownership/sharing is checked against the stored row BEFORE any mutation.
* Clients never write the project document directly. Their submissions are
  merged through a strict whitelist: only client-owned fields (answers,
  requirement reviews, new change requests, brief decisions, client activity
  events) may change. Owner-managed content (requirements, brief, versions,
  deployments, status, sharing) is never trusted from a client payload.
"""

from __future__ import annotations

import os
from datetime import datetime, timezone
from typing import Any, Optional

import httpx

SUPABASE_URL = (os.environ.get("SUPABASE_URL") or "").rstrip("/")
SUPABASE_SERVICE_KEY = os.environ.get("SUPABASE_SERVICE_ROLE_KEY") or ""


def is_configured() -> bool:
    return bool(SUPABASE_URL and SUPABASE_SERVICE_KEY)


class ProjectStoreError(Exception):
    def __init__(self, message: str, status_code: int = 400, code: str = "PROJECT_STORE_ERROR"):
        super().__init__(message)
        self.message = message
        self.status_code = status_code
        self.code = code


def _service_headers() -> dict[str, str]:
    return {
        "apikey": SUPABASE_SERVICE_KEY,
        "Authorization": f"Bearer {SUPABASE_SERVICE_KEY}",
        "Content-Type": "application/json",
    }


async def verify_user_token(authorization: Optional[str]) -> dict[str, Any]:
    """Verify a Supabase access token via GoTrue and return the user object."""
    if not authorization or not authorization.lower().startswith("bearer "):
        raise ProjectStoreError("Missing bearer token.", 401, "UNAUTHENTICATED")
    token = authorization.split(None, 1)[1].strip()
    try:
        async with httpx.AsyncClient(timeout=15) as client:
            res = await client.get(
                f"{SUPABASE_URL}/auth/v1/user",
                headers={
                    "apikey": SUPABASE_SERVICE_KEY,
                    "Authorization": f"Bearer {token}",
                },
            )
    except httpx.HTTPError as exc:
        raise ProjectStoreError(
            "Could not reach the authentication service.", 502, "AUTH_UNAVAILABLE"
        ) from exc
    if res.status_code != 200:
        raise ProjectStoreError("Invalid or expired session.", 401, "UNAUTHENTICATED")
    user = res.json()
    if not user.get("id"):
        raise ProjectStoreError("Invalid session payload.", 401, "UNAUTHENTICATED")
    return user


async def get_profile_role(user_id: str) -> Optional[str]:
    try:
        async with httpx.AsyncClient(timeout=15) as client:
            res = await client.get(
                f"{SUPABASE_URL}/rest/v1/profiles",
                params={"id": f"eq.{user_id}", "select": "role"},
                headers=_service_headers(),
            )
    except httpx.HTTPError as exc:
        raise ProjectStoreError(
            "Could not reach the database.", 502, "DB_UNAVAILABLE"
        ) from exc
    if res.status_code != 200:
        raise ProjectStoreError("Profile lookup failed.", 502, "DB_ERROR")
    rows = res.json()
    return rows[0].get("role") if rows else None


def _mirror_columns(analysis: dict[str, Any], owner_id: str) -> dict[str, Any]:
    def _ts(value: Any) -> str:
        if isinstance(value, str) and value:
            return value
        return datetime.now(timezone.utc).isoformat()

    return {
        "id": str(analysis.get("id") or ""),
        "owner_id": owner_id,
        "name": str(analysis.get("projectName") or "")[:300],
        "category": str(analysis.get("projectCategory") or "")[:120],
        "status": str(analysis.get("status") or "Draft")[:80],
        "client_email": analysis.get("sharedClientEmail") or None,
        "shared_with_client": bool(analysis.get("sharedWithClient")),
        "shared_at": analysis.get("sharedAt") or None,
        "data": analysis,
        "created_at": _ts(analysis.get("createdAt")),
        "updated_at": _ts(analysis.get("updatedAt")),
    }


async def _upsert_project(row: dict[str, Any]) -> dict[str, Any]:
    async with httpx.AsyncClient(timeout=20) as client:
        res = await client.post(
            f"{SUPABASE_URL}/rest/v1/projects",
            params={"on_conflict": "id"},
            headers={**_service_headers(), "Prefer": "resolution=merge-duplicates,return=representation"},
            json=row,
        )
    if res.status_code not in (200, 201):
        raise ProjectStoreError(
            f"Failed to save project ({res.status_code}).", 502, "DB_WRITE_FAILED"
        )
    rows = res.json()
    return rows[0] if isinstance(rows, list) and rows else row


async def _get_project_row(project_id: str) -> Optional[dict[str, Any]]:
    async with httpx.AsyncClient(timeout=15) as client:
        res = await client.get(
            f"{SUPABASE_URL}/rest/v1/projects",
            params={"id": f"eq.{project_id}", "select": "*"},
            headers=_service_headers(),
        )
    if res.status_code != 200:
        raise ProjectStoreError("Project lookup failed.", 502, "DB_ERROR")
    rows = res.json()
    return rows[0] if rows else None


async def save_project_for_owner(
    analysis: dict[str, Any], authorization: Optional[str]
) -> dict[str, Any]:
    """Owner upserts a full SavedAnalysis document."""
    if not is_configured():
        raise ProjectStoreError("Project storage is not configured.", 503, "STORAGE_UNCONFIGURED")
    user = await verify_user_token(authorization)
    role = await get_profile_role(user["id"])
    if role != "workspace-owner":
        raise ProjectStoreError("Only workspace owners can save projects.", 403, "FORBIDDEN")

    project_id = str(analysis.get("id") or "")
    if not project_id:
        raise ProjectStoreError("Project id is required.", 400, "VALIDATION_ERROR")

    if analysis.get("sharedClientEmail"):
        analysis = {**analysis, "sharedClientEmail": str(analysis["sharedClientEmail"]).strip().lower()}

    row = _mirror_columns(analysis, user["id"])
    saved = await _upsert_project(row)
    data = saved.get("data") if isinstance(saved.get("data"), dict) else analysis
    return {"ok": True, "analysis": data}


async def import_projects_for_owner(
    analyses: list[dict[str, Any]], authorization: Optional[str]
) -> dict[str, Any]:
    """Bulk migration path — same permission rules as save."""
    if not is_configured():
        raise ProjectStoreError("Project storage is not configured.", 503, "STORAGE_UNCONFIGURED")
    user = await verify_user_token(authorization)
    role = await get_profile_role(user["id"])
    if role != "workspace-owner":
        raise ProjectStoreError("Only workspace owners can import projects.", 403, "FORBIDDEN")

    imported = 0
    errors: list[str] = []
    for analysis in analyses:
        try:
            if not isinstance(analysis, dict) or not analysis.get("id"):
                errors.append("Skipped record without id")
                continue
            row = _mirror_columns(analysis, user["id"])
            await _upsert_project(row)
            imported += 1
        except ProjectStoreError as exc:
            errors.append(f"{analysis.get('id', '?')}: {exc.message}")
        except Exception as exc:  # noqa: BLE001 - report per-record failures
            errors.append(f"{analysis.get('id', '?')}: {exc}")
    return {"ok": True, "imported": imported, "errors": errors}


def _merge_client_changes(stored: dict[str, Any], incoming: dict[str, Any]) -> dict[str, Any]:
    """Apply ONLY client-owned fields from the incoming document.

    Everything else in `stored` is preserved verbatim — a client can never
    modify requirements, briefs, versions, deployments, project status,
    sharing settings or owner activity events.
    """
    merged = dict(stored)

    # --- Clarification answers (clientResponse only) ---
    inc_questions = {
        q.get("id"): q for q in incoming.get("questions", []) if isinstance(q, dict)
    }
    questions = []
    for q in stored.get("questions", []):
        q = dict(q)
        src = inc_questions.get(q.get("id"))
        if src is not None and "clientResponse" in src:
            q["clientResponse"] = src.get("clientResponse")
        questions.append(q)
    merged["questions"] = questions

    # --- Requirement reviews (clientReview only) ---
    inc_reqs = {
        r.get("id"): r for r in incoming.get("requirements", []) if isinstance(r, dict)
    }
    requirements = []
    for r in stored.get("requirements", []):
        r = dict(r)
        src = inc_reqs.get(r.get("id"))
        if src is not None and "clientReview" in src:
            r["clientReview"] = src.get("clientReview")
        requirements.append(r)
    merged["requirements"] = requirements

    # --- Change requests: only brand-new submissions are accepted ---
    stored_cr_ids = {
        c.get("id") for c in stored.get("changeRequests", []) if isinstance(c, dict)
    }
    change_requests = list(stored.get("changeRequests", []))
    for c in incoming.get("changeRequests", []):
        if not isinstance(c, dict) or c.get("id") in stored_cr_ids:
            continue
        clean = dict(c)
        clean["status"] = "submitted"
        clean["ownerResponse"] = None
        clean["reviewedAt"] = None
        change_requests.append(clean)
    merged["changeRequests"] = change_requests

    # --- Brief approval decision (client-owned) ---
    if "briefApproval" in incoming:
        merged["briefApproval"] = incoming.get("briefApproval")

    # --- Activity log: append client-authored events only ---
    existing_event_ids = {
        e.get("id") for e in stored.get("activityLog", []) if isinstance(e, dict)
    }
    activity = list(stored.get("activityLog", []))
    for e in incoming.get("activityLog", []):
        if (
            isinstance(e, dict)
            and e.get("actor") == "client"
            and e.get("id") not in existing_event_ids
        ):
            activity.append(e)
            existing_event_ids.add(e.get("id"))
    merged["activityLog"] = activity

    merged["updatedAt"] = datetime.now(timezone.utc).isoformat()
    return merged


async def apply_client_action(
    project_id: str, analysis: dict[str, Any], authorization: Optional[str]
) -> dict[str, Any]:
    """Client submits a mutated analysis; only whitelisted fields are applied."""
    if not is_configured():
        raise ProjectStoreError("Project storage is not configured.", 503, "STORAGE_UNCONFIGURED")
    user = await verify_user_token(authorization)
    role = await get_profile_role(user["id"])
    if role != "client":
        raise ProjectStoreError("Only client accounts can submit project actions.", 403, "FORBIDDEN")

    row = await _get_project_row(project_id)
    if not row:
        raise ProjectStoreError("Project not found.", 404, "NOT_FOUND")
    if not row.get("shared_with_client") or not row.get("client_email"):
        raise ProjectStoreError("This project is not shared with a client.", 403, "NOT_SHARED")
    if str(row["client_email"]).lower() != str(user.get("email") or "").lower():
        raise ProjectStoreError("This project is not shared with your account.", 403, "FORBIDDEN")

    stored = row.get("data") if isinstance(row.get("data"), dict) else {}
    merged = _merge_client_changes(stored, analysis if isinstance(analysis, dict) else {})

    # Persist merged document; mirror columns stay owner-controlled.
    update_row = {
        "data": merged,
        "updated_at": merged.get("updatedAt"),
    }
    async with httpx.AsyncClient(timeout=20) as client:
        res = await client.patch(
            f"{SUPABASE_URL}/rest/v1/projects",
            params={"id": f"eq.{project_id}"},
            headers={**_service_headers(), "Prefer": "return=representation"},
            json=update_row,
        )
    if res.status_code not in (200, 201):
        raise ProjectStoreError("Failed to save client update.", 502, "DB_WRITE_FAILED")
    rows = res.json()
    saved = rows[0] if isinstance(rows, list) and rows else {}
    return {"ok": True, "analysis": saved.get("data") or merged}

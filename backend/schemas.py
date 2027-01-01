from __future__ import annotations

from typing import Any, Literal, Optional
from pydantic import BaseModel, ConfigDict, Field, field_validator


class AnalyzeRequest(BaseModel):
    """Incoming payload for POST /api/analyze."""

    model_config = ConfigDict(extra="forbid")

    project_name: str = Field(..., max_length=160)
    project_category: str = Field(..., max_length=80)
    original_request: str = Field(..., max_length=30000)
    additional_context: Optional[str] = Field(default=None, max_length=8000)

    @field_validator("project_name")
    @classmethod
    def validate_project_name(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Project name cannot be empty.")
        return cleaned

    @field_validator("project_category")
    @classmethod
    def validate_project_category(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Project category cannot be empty.")
        return cleaned

    @field_validator("original_request")
    @classmethod
    def validate_original_request(cls, value: str) -> str:
        # Preserve original_request verbatim when valid so substring evidence matching
        # checks against the client's exact input.
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Original client request cannot be empty.")
        if len(cleaned) < 10:
            raise ValueError(
                "Original client request must be at least 10 characters long."
            )
        return value

    @field_validator("additional_context")
    @classmethod
    def validate_additional_context(cls, value: Optional[str]) -> Optional[str]:
        if value is None:
            return None
        cleaned = value.strip()
        return cleaned or None


class ConfirmedRequirement(BaseModel):
    id: str
    title: str
    description: str
    evidence_phrase: str
    evidence_verified: bool = True
    needs_review: bool = False
    review_reason: Optional[str] = None
    impact_area: Optional[str] = None


class UnclearRequirement(BaseModel):
    id: str
    title: str
    evidence_phrase: str
    why_unclear: str
    what_needs_clarification: str
    evidence_verified: bool = True
    needs_review: bool = False
    review_reason: Optional[str] = None


class MissingDecision(BaseModel):
    id: str
    decision: str
    why_it_matters: str
    suggested_question: str


class ClarificationQuestionItem(BaseModel):
    id: str
    question: str
    related_requirement: str
    reason_for_asking: str
    priority: Literal["critical", "important", "optional"] = "important"
    target_category: Literal["unclear", "missing"] = "missing"


class ProjectBriefOutput(BaseModel):
    project_overview: str
    project_objectives: str
    confirmed_features: str
    deliverables: str
    project_constraints: str
    client_responsibilities: str
    developer_responsibilities: str
    unresolved_decisions: str
    clarification_questions: str
    acceptance_criteria: str


class AnalyzeResponse(BaseModel):
    """Strict structured output returned by POST /api/analyze."""

    project_name: str
    project_category: str
    summary: str
    confirmed: list[ConfirmedRequirement]
    unclear: list[UnclearRequirement]
    missing: list[MissingDecision]
    clarification_questions: list[ClarificationQuestionItem]
    project_brief: ProjectBriefOutput


class ErrorResponse(BaseModel):
    error: str
    code: str


class AssistantChatTurn(BaseModel):
    """A single prior turn in an assistant conversation."""

    model_config = ConfigDict(extra="forbid")

    role: Literal["user", "assistant"]
    content: str = Field(..., min_length=1, max_length=8000)


class AssistantChatRequest(BaseModel):
    """Incoming payload for POST /api/assistant/chat (BriefReady AI Assistant)."""

    model_config = ConfigDict(extra="forbid")

    message: str = Field(..., min_length=1, max_length=8000)
    conversation_id: Optional[str] = Field(default=None, max_length=80)
    project_id: Optional[str] = Field(default=None, max_length=120)
    role: Literal["public", "workspace_owner", "workspace-owner", "client"]
    project_context: Optional[str] = Field(default=None, max_length=30000)
    conversation_history: list[AssistantChatTurn] = Field(
        default_factory=list, max_length=40
    )

    @field_validator("message")
    @classmethod
    def validate_message(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Message cannot be empty.")
        return cleaned

    @field_validator("conversation_id")
    @classmethod
    def validate_conversation_id(cls, value: Optional[str]) -> Optional[str]:
        if value is None:
            return None
        cleaned = value.strip()
        return cleaned or None

    @field_validator("project_context")
    @classmethod
    def validate_project_context(cls, value: Optional[str]) -> Optional[str]:
        if value is None:
            return None
        cleaned = value.strip()
        return cleaned or None


class AssistantChatResponse(BaseModel):
    """Response returned by POST /api/assistant/chat."""

    success: bool
    conversation_id: str
    reply: str
    context_used: Literal["general", "project"]
    timestamp: str


class ProjectSaveRequest(BaseModel):
    """Owner upserts a full SavedAnalysis document (POST /api/project/save)."""

    analysis: dict[str, Any]


class ProjectActionRequest(BaseModel):
    """Client submits a mutated analysis for whitelist-merge
    (POST /api/project/action)."""

    project_id: str = Field(..., max_length=120)
    analysis: dict[str, Any]


class ProjectImportRequest(BaseModel):
    """Bulk migration of localStorage analyses (POST /api/project/import)."""

    analyses: list[dict[str, Any]] = Field(default_factory=list, max_length=500)


# Internal AI stage intermediate schemas validated by Pydantic before final assembly
class RawStage1to4Output(BaseModel):
    summary: str
    confirmed: list[ConfirmedRequirement] = Field(default_factory=list)
    unclear: list[UnclearRequirement] = Field(default_factory=list)
    missing: list[MissingDecision] = Field(default_factory=list)


class RawStage5to6Output(BaseModel):
    clarification_questions: list[ClarificationQuestionItem] = Field(
        default_factory=list
    )
    project_brief: ProjectBriefOutput

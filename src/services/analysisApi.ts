import type {
  AmbiguousStatement,
  AnalysisRequestPayload,
  AnalysisResponseData,
  ClarificationQuestion,
  QuestionPriority,
  RequirementItem,
  StructuredProjectBrief,
} from '../types/brief';
import { apiUrl } from './apiBase';

export type AnalyzeRequirementsOutcome =
  | {
      ok: true;
      data: AnalysisResponseData;
    }
  | {
      ok: false;
      reason: 'endpoint_unavailable' | 'server_error' | 'network_error';
      message: string;
      code?: string;
      statusCode?: number;
    };

interface BackendSpecifiedItem {
  id: string;
  title: string;
  description: string;
  evidence_phrase: string;
  evidence_verified?: boolean;
  needs_review?: boolean;
  review_reason?: string | null;
  impact_area?: string | null;
}

interface BackendNeedsClarificationItem {
  id: string;
  title: string;
  evidence_phrase: string;
  why_unclear: string;
  what_needs_clarification: string;
  evidence_verified?: boolean;
  needs_review?: boolean;
  review_reason?: string | null;
}

interface BackendNotProvidedItem {
  id: string;
  decision: string;
  why_it_matters: string;
  suggested_question: string;
}

interface BackendQuestionItem {
  id: string;
  question: string;
  related_requirement: string;
  reason_for_asking: string;
  priority?: QuestionPriority;
  target_category?: 'unclear' | 'missing';
}

interface BackendProjectBrief {
  project_overview?: string;
  project_objectives?: string;
  confirmed_features?: string;
  deliverables?: string;
  project_constraints?: string;
  client_responsibilities?: string;
  developer_responsibilities?: string;
  unresolved_decisions?: string;
  clarification_questions?: string;
  acceptance_criteria?: string;
}

interface BackendAnalyzeResponse {
  project_name: string;
  project_category: string;
  summary: string;
  confirmed: BackendSpecifiedItem[];
  unclear: BackendNeedsClarificationItem[];
  missing: BackendNotProvidedItem[];
  clarification_questions: BackendQuestionItem[];
  project_brief: BackendProjectBrief;
}

const ANALYZE_ENDPOINT = apiUrl('/api/analyze');

function mapBackendResponseToFrontend(
  raw: BackendAnalyzeResponse
): AnalysisResponseData {
  const confirmedItems: RequirementItem[] = (raw.confirmed || []).map(
    (item, idx) => ({
      id: item.id || `conf-${idx + 1}`,
      category: 'confirmed',
      initialCategory: 'confirmed',
      title: item.title,
      detail: item.description,
      evidenceQuote: item.evidence_phrase,
      evidenceVerified: item.evidence_verified ?? true,
      needsReview: item.needs_review ?? false,
      reviewReason: item.review_reason ?? undefined,
      impactArea: item.impact_area ?? undefined,
      verificationSource: 'original_request',
    })
  );

  const unclearItems: RequirementItem[] = (raw.unclear || []).map(
    (item, idx) => ({
      id: item.id || `unc-${idx + 1}`,
      category: 'unclear',
      initialCategory: 'unclear',
      title: item.title,
      detail: item.why_unclear,
      evidenceQuote: item.evidence_phrase,
      whyUnclear: item.why_unclear,
      whatNeedsClarification: item.what_needs_clarification,
      evidenceVerified: item.evidence_verified ?? true,
      needsReview: item.needs_review ?? false,
      reviewReason: item.review_reason ?? undefined,
      verificationSource: 'original_request',
    })
  );

  const missingItems: RequirementItem[] = (raw.missing || []).map(
    (item, idx) => ({
      id: item.id || `miss-${idx + 1}`,
      category: 'missing',
      initialCategory: 'missing',
      title: item.decision,
      detail: item.why_it_matters,
      whyItMatters: item.why_it_matters,
      suggestedQuestion: item.suggested_question,
      verificationSource: 'original_request',
    })
  );

  const ambiguousStatements: AmbiguousStatement[] = (raw.unclear || []).map(
    (item, idx) => ({
      id: `amb-${item.id || idx + 1}`,
      phrase: item.evidence_phrase || item.title,
      reason: item.why_unclear,
      interpretationOptions: item.what_needs_clarification
        ? [item.what_needs_clarification]
        : [],
    })
  );

  const questions: ClarificationQuestion[] = (
    raw.clarification_questions || []
  ).map((q, idx) => ({
    id: q.id || `q-${idx + 1}`,
    question: q.question,
    relatedTo: q.related_requirement,
    reasonForAsking: q.reason_for_asking,
    priority: q.priority || 'important',
    targetCategory: q.target_category === 'unclear' ? 'unclear' : 'missing',
    answered: false,
  }));

  const pb = raw.project_brief || {};
  const structuredBrief: StructuredProjectBrief = {
    projectOverview: pb.project_overview || raw.summary || 'To be specified',
    projectObjectives: pb.project_objectives || 'To be specified',
    confirmedFeatures: pb.confirmed_features || 'To be specified',
    deliverables: pb.deliverables || 'To be specified',
    projectConstraints: pb.project_constraints || 'To be specified',
    clientResponsibilities: pb.client_responsibilities || 'To be specified',
    developerResponsibilities:
      pb.developer_responsibilities || 'To be specified',
    unresolvedDecisions: pb.unresolved_decisions || 'To be specified',
    clarificationQuestions: pb.clarification_questions || 'To be specified',
    acceptanceCriteria: pb.acceptance_criteria || 'To be specified',
  };

  return {
    analysisSummary: raw.summary,
    requirements: [...confirmedItems, ...unclearItems, ...missingItems],
    ambiguousStatements,
    questions,
    structuredBrief,
    brief: {
      projectTitle: raw.project_name,
      summary: raw.summary || structuredBrief.projectOverview,
      confirmedScope: structuredBrief.confirmedFeatures,
      openDecisions: structuredBrief.unresolvedDecisions,
      timelineAndConstraints: structuredBrief.projectConstraints,
      nextSteps:
        questions.length > 0
          ? 'Review clarification questions with the client before locking final scope.'
          : 'Confirm remaining project constraints and acceptance criteria with the client.',
    },
  };
}

/**
 * Sends a validated client request payload to POST /api/analyze (FastAPI + Gemini).
 * Never synthesizes or falls back to fake AI results when an error occurs.
 */
export async function analyzeProjectRequirements(
  payload: AnalysisRequestPayload,
  signal?: AbortSignal
): Promise<AnalyzeRequirementsOutcome> {
  try {
    const response = await fetch(ANALYZE_ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        project_name: payload.projectName,
        project_category: payload.projectCategory,
        original_request: payload.originalRequest,
        additional_context: payload.optionalContext ?? null,
      }),
      signal,
    });

    const contentType = response.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) {
      return {
        ok: false,
        reason: 'endpoint_unavailable',
        statusCode: response.status,
        message:
          'The backend requirement analysis API returned an unexpected non-JSON response. Your exact original request has been preserved.',
      };
    }

    const body = await response.json().catch(() => null);

    if (!response.ok) {
      const serverMsg =
        body && typeof body.error === 'string'
          ? body.error
          : `Analysis request failed with status ${response.status}.`;
      const serverCode =
        body && typeof body.code === 'string' ? body.code : undefined;
      return {
        ok: false,
        reason:
          response.status === 503 && serverCode === 'BACKEND_UNAVAILABLE'
            ? 'endpoint_unavailable'
            : 'server_error',
        code: serverCode,
        statusCode: response.status,
        message: serverMsg,
      };
    }

    if (
      !body ||
      typeof body !== 'object' ||
      !Array.isArray(body.confirmed) ||
      !Array.isArray(body.unclear) ||
      !Array.isArray(body.missing) ||
      !Array.isArray(body.clarification_questions) ||
      typeof body.project_brief !== 'object'
    ) {
      return {
        ok: false,
        reason: 'server_error',
        code: 'INVALID_RESPONSE_SHAPE',
        statusCode: response.status,
        message:
          'The analysis backend returned an incomplete response structure. Your exact original request has been preserved.',
      };
    }

    return {
      ok: true,
      data: mapBackendResponseToFrontend(body as BackendAnalyzeResponse),
    };
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      return {
        ok: false,
        reason: 'network_error',
        message: 'Analysis request was cancelled.',
      };
    }

    return {
      ok: false,
      reason: 'network_error',
      message:
        'Unable to reach the analysis service. Your exact original request has been preserved.',
    };
  }
}

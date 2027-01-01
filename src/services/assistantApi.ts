import type { SavedAnalysis } from '../types/brief';
import type { UserRole } from './auth';
import { apiUrl } from './apiBase';

export interface AssistantChatTurn {
  role: 'user' | 'assistant';
  content: string;
}

export type AssistantErrorKind =
  | 'endpoint_unavailable'
  | 'missing_credentials'
  | 'rate_limited'
  | 'timeout'
  | 'server_error'
  | 'network_error'
  | 'cancelled';

export type AssistantOutcome =
  | {
      ok: true;
      reply: string;
      conversationId: string;
      contextUsed: 'general' | 'project';
    }
  | { ok: false; kind: AssistantErrorKind; message: string };

export type AssistantHealthState =
  | 'checking'
  | 'connected'
  | 'ai_not_configured'
  | 'unavailable';

export interface AssistantHealth {
  state: AssistantHealthState;
  aiConfigured: boolean | null;
}

const ASSISTANT_ENDPOINT = apiUrl('/api/assistant/chat');
const HEALTH_ENDPOINT = apiUrl('/api/health');

/**
 * Builds a compact, evidence-aware text snapshot of the authorised project
 * to send as assistant context. Contains only data the role is permitted to
 * see — the backend never receives other projects.
 */
export function buildProjectContext(
  analysis: SavedAnalysis,
  role: UserRole
): string {
  const lines: string[] = [];
  lines.push(`Project: ${analysis.projectName}`);
  lines.push(`Category: ${analysis.projectCategory}`);
  lines.push(`Status: ${analysis.status}`);
  if (analysis.description) lines.push(`Description: ${analysis.description}`);
  lines.push('');
  lines.push('ORIGINAL CLIENT REQUEST (verbatim):');
  lines.push(analysis.rawRequest);
  if (analysis.optionalContext) {
    lines.push('');
    lines.push('ADDITIONAL CONTEXT:');
    lines.push(analysis.optionalContext);
  }
  lines.push('');
  lines.push('REQUIREMENTS:');
  for (const r of analysis.requirements) {
    const cat =
      r.category === 'confirmed'
        ? 'specified'
        : r.category === 'unclear'
        ? 'needs clarification'
        : 'not provided';
    lines.push(`- [${cat}] ${r.title}: ${r.detail}`);
    if (r.evidenceQuote) lines.push(`  evidence: "${r.evidenceQuote}"`);
    if (r.whyUnclear) lines.push(`  why unclear: ${r.whyUnclear}`);
    if (r.whatNeedsClarification)
      lines.push(`  needs: ${r.whatNeedsClarification}`);
    if (r.whyItMatters) lines.push(`  why it matters: ${r.whyItMatters}`);
    if (r.clarificationResponse)
      lines.push(`  client clarification: "${r.clarificationResponse}"`);
  }
  lines.push('');
  lines.push('CLARIFICATION QUESTIONS:');
  for (const q of analysis.questions) {
    const state = q.clientResponse
      ? `answered: "${q.clientResponse.answer}"`
      : 'awaiting client response';
    lines.push(`- ${q.question} (${q.priority ?? 'important'}) — ${state}`);
  }
  const brief = analysis.structuredBrief;
  if (brief) {
    lines.push('');
    lines.push('PROJECT BRIEF:');
    lines.push(`Overview: ${brief.projectOverview}`);
    lines.push(`Objectives: ${brief.projectObjectives}`);
    lines.push(`Confirmed scope: ${brief.confirmedFeatures}`);
    lines.push(`Unresolved decisions: ${brief.unresolvedDecisions}`);
  }
  if (analysis.briefApproval) {
    lines.push('');
    lines.push(
      `Brief approval status: ${analysis.briefApproval.status}${analysis.briefApproval.note ? ` — note: ${analysis.briefApproval.note}` : ''}`
    );
  }
  const deployments = (analysis.deployments ?? []).filter(
    (d) => role !== 'client' || d.sharedWithClient
  );
  if (deployments.length > 0) {
    lines.push('');
    lines.push('DEPLOYMENT & LIVE LINKS (shared with client):');
    for (const d of deployments) {
      lines.push(
        `- ${d.name}: ${d.url} — platform: ${d.platform}, environment: ${d.environment}${d.isPrimary ? ' (primary)' : ''}`
      );
      if (d.repoUrl) lines.push(`  repository: ${d.repoUrl}`);
      if (d.docsUrl) lines.push(`  documentation: ${d.docsUrl}`);
      if (d.accessInstructions)
        lines.push(`  access note: ${d.accessInstructions}`);
    }
  }
  if ((analysis.changeRequests ?? []).length > 0) {
    lines.push('');
    lines.push('CHANGE REQUESTS:');
    for (const cr of analysis.changeRequests ?? []) {
      lines.push(
        `- ${cr.requirementTitle ?? 'Requirement'}: "${cr.explanation}" — status: ${cr.status}${cr.ownerResponse ? `, owner response: "${cr.ownerResponse}"` : ''}`
      );
    }
  }
  // Client role only receives links the owner marked sharedWithClient.
  return lines.join('\n').slice(0, 29000);
}

/**
 * Checks backend + AI configuration via GET /api/health.
 * Returns an accurate connection state — never assumes health.
 */
export async function checkAssistantHealth(
  signal?: AbortSignal
): Promise<AssistantHealth> {
  try {
    const response = await fetch(HEALTH_ENDPOINT, {
      headers: { Accept: 'application/json' },
      signal: signal ?? AbortSignal.timeout(8000),
    });
    if (!response.ok) {
      return { state: 'unavailable', aiConfigured: null };
    }
    const body = (await response.json().catch(() => null)) as {
      status?: string;
      ai_configured?: string;
    } | null;
    if (body?.status !== 'ok') {
      return { state: 'unavailable', aiConfigured: null };
    }
    const configured = body.ai_configured === 'true';
    return {
      state: configured ? 'connected' : 'ai_not_configured',
      aiConfigured: configured,
    };
  } catch {
    return { state: 'unavailable', aiConfigured: null };
  }
}

function errorMessageFor(
  status: number,
  body: { error?: string; code?: string } | null
): { kind: AssistantErrorKind; message: string } {
  const code = body?.code ?? '';
  const serverMessage =
    body && typeof body.error === 'string' ? body.error : '';

  if (status === 503 || code === 'BACKEND_UNAVAILABLE') {
    return {
      kind: 'endpoint_unavailable',
      message:
        'The BriefReady AI service is starting or unavailable. Please try again in a moment.',
    };
  }
  if (code === 'MISSING_CREDENTIALS') {
    return {
      kind: 'missing_credentials',
      message:
        serverMessage ||
        'AI configuration is incomplete. Please contact the administrator.',
    };
  }
  if (status === 429 || code === 'RATE_LIMITED') {
    return {
      kind: 'rate_limited',
      message:
        serverMessage ||
        'Too many messages too quickly. Please wait a moment and try again.',
    };
  }
  if (status === 504 || code === 'AI_TIMEOUT') {
    return {
      kind: 'timeout',
      message:
        serverMessage ||
        'The AI took too long to respond. Please try again.',
    };
  }
  if (status === 400 || code === 'VALIDATION_ERROR' || code === 'EMPTY_INPUT') {
    return {
      kind: 'server_error',
      message: serverMessage || 'That message could not be processed.',
    };
  }
  return {
    kind: 'server_error',
    message:
      serverMessage ||
      'The AI service is temporarily unavailable. Please try again.',
  };
}

export type AssistantApiRole = UserRole | 'public';

export interface AskAssistantParams {
  role: AssistantApiRole;
  message: string;
  conversationId?: string;
  projectId?: string;
  projectContext?: string;
  history: AssistantChatTurn[];
  signal?: AbortSignal;
}

export async function askAssistant(
  params: AskAssistantParams
): Promise<AssistantOutcome> {
  const { role, message, conversationId, projectId, projectContext, history, signal } =
    params;
  try {
    const response = await fetch(ASSISTANT_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({
        message,
        conversation_id: conversationId ?? null,
        project_id: projectId ?? null,
        role,
        project_context: projectContext ?? null,
        conversation_history: history.slice(-20),
      }),
      signal,
    });

    const contentType = response.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) {
      return {
        ok: false,
        kind: 'endpoint_unavailable',
        message:
          'The BriefReady AI service is not reachable. Please try again in a moment.',
      };
    }

    const body = await response.json().catch(() => null);
    if (!response.ok) {
      const mapped = errorMessageFor(response.status, body);
      return { ok: false, ...mapped };
    }

    const reply =
      body && typeof body.reply === 'string' ? body.reply.trim() : '';
    if (!reply || !body?.success) {
      return {
        ok: false,
        kind: 'server_error',
        message: 'The assistant returned an empty response. Please try again.',
      };
    }
    return {
      ok: true,
      reply,
      conversationId:
        typeof body.conversation_id === 'string' && body.conversation_id
          ? body.conversation_id
          : (conversationId ?? ''),
      contextUsed: body.context_used === 'project' ? 'project' : 'general',
    };
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      return { ok: false, kind: 'cancelled', message: 'Request cancelled.' };
    }
    return {
      ok: false,
      kind: 'network_error',
      message:
        'Unable to reach the AI assistant service. Check that the backend is running.',
    };
  }
}

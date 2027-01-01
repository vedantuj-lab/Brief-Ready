import type { SavedAnalysis } from '../types/brief';

export interface StatementSource {
  text: string;
  origin: string;
}

export interface RequirementConflict {
  id: string;
  projectId: string;
  projectName: string;
  statementA: string;
  statementB: string;
  sourceA: string;
  sourceB: string;
  explanation: string;
  suggestedQuestion: string;
}

interface ConflictRule {
  topic: string;
  a: RegExp;
  b: RegExp;
  explanation: string;
  suggestedQuestion: string;
}

/**
 * Heuristic contradiction rules. Each rule pairs a "positive" pattern with a
 * "restrictive/negative" pattern on the same topic. Detection is advisory
 * only — every finding requires Workspace Owner review and is never
 * auto-resolved.
 */
const CONFLICT_RULES: ConflictRule[] = [
  {
    topic: 'Device support',
    a: /mobile[-\s]?friendly|responsive|mobile[-\s]?first|works on (phones|mobile)/i,
    b: /desktop[-\s]?only|only (support|desktop|web on desktop)|no mobile|desktop devices only/i,
    explanation:
      'One statement asks for mobile-friendly/responsive support while another restricts the product to desktop only.',
    suggestedQuestion:
      'Should the website support mobile devices, or is desktop-only acceptable?',
  },
  {
    topic: 'Delivery timeline',
    a: /asap|as soon as possible|immediately|right away|urgent|as fast as possible/i,
    b: /no rush|flexible (timeline|deadline)|whenever|no fixed deadline|take (our|its) time/i,
    explanation:
      'One statement requests urgent/immediate delivery while another indicates the timeline is flexible with no fixed deadline.',
    suggestedQuestion:
      'What is the real delivery deadline — is urgency a firm requirement or just a preference?',
  },
  {
    topic: 'Budget / cost',
    a: /low[-\s]?cost|cheap|budget[-\s]?friendly|cost[-\s]?effective|inexpensive/i,
    b: /premium|highest[-\s]?quality|no budget (constraint|limit)|money is no object|best[-\s]?in[-\s]?class/i,
    explanation:
      'One statement emphasises low cost while another demands premium quality with no budget constraint.',
    suggestedQuestion:
      'Which matters more — minimising cost or maximising quality within a defined budget?',
  },
  {
    topic: 'Scope of launch',
    a: /launch (with|including)|must include|all features|everything/i,
    b: /mvp|minimum viable|phase\s?1|later phase|not in (the )?first (version|release)|defer/i,
    explanation:
      'One statement expects a feature at launch while another defers it to a later phase or MVP.',
    suggestedQuestion:
      'Is this feature required in the first release, or can it be deferred to a later phase?',
  },
  {
    topic: 'User authentication',
    a: /customer login|required login|users? (must|should) (log ?in|sign ?in|register)/i,
    b: /no (login|accounts?|registration)|guest checkout|without (an? )?(account|login)|no sign[-\s]?up/i,
    explanation:
      'One statement requires customer accounts/login while another removes or forbids them.',
    suggestedQuestion:
      'Should customers be required to create accounts, or should guest checkout be supported?',
  },
];

function splitStatements(text: string): string[] {
  return text
    .split(/(?<=[.!?])\s+|\n+/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 12 && s.length <= 400);
}

function collectStatements(analysis: SavedAnalysis): StatementSource[] {
  const sources: StatementSource[] = [];
  const push = (text: string | undefined, origin: string) => {
    if (!text) return;
    for (const sentence of splitStatements(text)) {
      sources.push({ text: sentence, origin });
    }
  };

  push(analysis.rawRequest, 'Original client request');
  push(analysis.optionalContext, 'Additional project context');
  for (const q of analysis.questions) {
    if (q.clientResponse?.answer) {
      push(q.clientResponse.answer, `Client answer: ${q.question.slice(0, 60)}`);
    }
  }
  for (const r of analysis.requirements) {
    if (r.clarificationResponse) {
      push(r.clarificationResponse, `Clarification on: ${r.title}`);
    }
  }
  for (const cr of analysis.changeRequests ?? []) {
    push(cr.explanation, `Change request on: ${cr.requirementTitle ?? 'requirement'}`);
  }
  return sources;
}

/**
 * Detects potential contradictory statements within a single project's
 * recorded statements. Purely heuristic — results are advisory and always
 * require Workspace Owner review.
 */
export function detectRequirementConflicts(
  analysis: SavedAnalysis
): RequirementConflict[] {
  const statements = collectStatements(analysis);
  const conflicts: RequirementConflict[] = [];
  const seen = new Set<string>();

  for (let i = 0; i < statements.length; i++) {
    for (let j = i + 1; j < statements.length; j++) {
      const s1 = statements[i];
      const s2 = statements[j];
      for (const rule of CONFLICT_RULES) {
        // Conflict when one statement matches side A and the other side B.
        const direct =
          (rule.a.test(s1.text) && rule.b.test(s2.text)) ||
          (rule.b.test(s1.text) && rule.a.test(s2.text));
        if (!direct) continue;

        const key = `${analysis.id}|${rule.topic}|${Math.min(i, j)}-${Math.max(i, j)}`;
        if (seen.has(key)) continue;
        seen.add(key);

        conflicts.push({
          id: `conflict-${analysis.id}-${conflicts.length + 1}`,
          projectId: analysis.id,
          projectName: analysis.projectName,
          statementA: s1.text,
          statementB: s2.text,
          sourceA: s1.origin,
          sourceB: s2.origin,
          explanation: `${rule.topic}: ${rule.explanation}`,
          suggestedQuestion: rule.suggestedQuestion,
        });
        break; // one rule per statement pair is enough
      }
    }
  }
  return conflicts;
}

export function detectAllConflicts(
  analyses: SavedAnalysis[]
): RequirementConflict[] {
  return analyses.flatMap((a) => detectRequirementConflicts(a));
}

import { compileQuestionsFromAnalysis } from './questionsHelper';
import type { SavedAnalysis, StructuredProjectBrief } from '../types/brief';

/**
 * Generates the 10-section Project Brief strictly from verified analysis data.
 * Only Confirmed requirements are placed into confirmed scope.
 * Unresolved or unstated sections explicitly display "To be confirmed" — never
 * inventing deadlines, budgets, technologies, features, responsibilities, or
 * unsupported acceptance criteria.
 */
export function buildStructuredBriefFromAnalysis(
  analysis: SavedAnalysis
): StructuredProjectBrief {
  const confirmed = analysis.requirements.filter(
    (r) => r.category === 'confirmed'
  );
  const unclear = analysis.requirements.filter((r) => r.category === 'unclear');
  const missing = analysis.requirements.filter((r) => r.category === 'missing');

  const questions =
    analysis.questions.length > 0
      ? analysis.questions
      : compileQuestionsFromAnalysis(analysis);

  const overviewParts = [
    `Project Name: ${analysis.projectName}`,
    `Category: ${analysis.projectCategory}`,
  ];
  if (analysis.analysisSummary?.trim()) {
    overviewParts.push('', analysis.analysisSummary.trim());
  } else if (analysis.optionalContext?.trim()) {
    overviewParts.push('', `Provided Context: ${analysis.optionalContext.trim()}`);
  }

  const confirmedFeaturesText =
    confirmed.length > 0
      ? confirmed
          .map((item) => {
            const sourceTag =
              item.verificationSource === 'client_clarification'
                ? ' [Confirmed via client clarification]'
                : ' [Stated in original request]';
            return `- ${item.title}: ${item.detail}${sourceTag}`;
          })
          .join('\n')
      : 'To be confirmed';

  const deliverablesText =
    confirmed.length > 0
      ? confirmed
          .map((item) => {
            const sourceTag =
              item.verificationSource === 'client_clarification'
                ? ' (Confirmed via client clarification)'
                : '';
            return `- ${item.title}${sourceTag}`;
          })
          .join('\n')
      : 'To be confirmed';

  const unresolvedLines: string[] = [];
  unclear.forEach((item) => {
    unresolvedLines.push(
      `- [Unclear] ${item.title}: ${item.whatNeedsClarification || item.whyUnclear || item.detail}`
    );
  });
  missing.forEach((item) => {
    unresolvedLines.push(
      `- [Missing] ${item.title}: ${item.whyItMatters || item.detail}`
    );
  });

  const unresolvedText =
    unresolvedLines.length > 0
      ? unresolvedLines.join('\n')
      : 'To be confirmed';

  const questionsText =
    questions.length > 0
      ? questions
          .map(
            (q, idx) =>
              `${idx + 1}. ${q.question}${q.answered ? ' [Answered]' : ''}`
          )
          .join('\n')
      : 'To be confirmed';

  // Acceptance criteria only if explicitly supported by confirmed requirements
  const supportedCriteria = confirmed.filter(
    (item) =>
      item.impactArea?.toLowerCase().includes('acceptance') ||
      item.detail.toLowerCase().includes('must ')
  );

  const acceptanceText =
    supportedCriteria.length > 0
      ? supportedCriteria
          .map((item) => `- ${item.title}: ${item.detail}`)
          .join('\n')
      : 'To be confirmed';

  return {
    projectOverview: overviewParts.join('\n'),
    projectObjectives: 'To be confirmed',
    confirmedFeatures: confirmedFeaturesText,
    deliverables: deliverablesText,
    projectConstraints: 'To be confirmed',
    clientResponsibilities: 'To be confirmed',
    developerResponsibilities: 'To be confirmed',
    unresolvedDecisions: unresolvedText,
    clarificationQuestions: questionsText,
    acceptanceCriteria: acceptanceText,
  };
}

export function formatBriefAsMarkdown(
  analysis: SavedAnalysis,
  brief: StructuredProjectBrief
): string {
  return [
    `# Project Brief: ${analysis.projectName}`,
    `Category: ${analysis.projectCategory}`,
    `Status: ${analysis.status}`,
    '',
    '## 1. Project Overview',
    brief.projectOverview || 'To be confirmed',
    '',
    '## 2. Project Objectives',
    brief.projectObjectives || 'To be confirmed',
    '',
    '## 3. Confirmed Features',
    brief.confirmedFeatures || 'To be confirmed',
    '',
    '## 4. Deliverables',
    brief.deliverables || 'To be confirmed',
    '',
    '## 5. Project Constraints',
    brief.projectConstraints || 'To be confirmed',
    '',
    '## 6. Client Responsibilities',
    brief.clientResponsibilities || 'To be confirmed',
    '',
    '## 7. Developer Responsibilities',
    brief.developerResponsibilities || 'To be confirmed',
    '',
    '## 8. Unresolved Decisions',
    brief.unresolvedDecisions || 'To be confirmed',
    '',
    '## 9. Clarification Questions',
    brief.clarificationQuestions || 'To be confirmed',
    '',
    '## 10. Acceptance Criteria',
    brief.acceptanceCriteria || 'To be confirmed',
    '',
    '---',
    '## Original Client Request (Preserved)',
    analysis.rawRequest || 'Not provided.',
  ].join('\n');
}

export function formatChecklistAsMarkdown(
  analysis: SavedAnalysis,
  brief: StructuredProjectBrief
): string {
  const confirmed = analysis.requirements.filter(
    (r) => r.category === 'confirmed'
  );
  const unclear = analysis.requirements.filter((r) => r.category === 'unclear');
  const missing = analysis.requirements.filter((r) => r.category === 'missing');
  const openQuestions = analysis.questions.filter((q) => !q.answered);

  const lines: string[] = [
    `# Project Readiness Checklist — ${analysis.projectName}`,
    '',
    '## Confirmed Features Scope',
  ];

  if (confirmed.length > 0) {
    confirmed.forEach((item) => {
      lines.push(`- [ ] ${item.title}`);
    });
  } else {
    lines.push(`- [ ] Confirm initial features (${brief.confirmedFeatures || 'To be confirmed'})`);
  }

  lines.push('', '## Unresolved Decisions to Close');
  if (unclear.length > 0 || missing.length > 0) {
    unclear.forEach((item) => {
      lines.push(`- [ ] Clarify: ${item.title}`);
    });
    missing.forEach((item) => {
      lines.push(`- [ ] Decide: ${item.title}`);
    });
  } else {
    lines.push('- [ ] Confirm project constraints and responsibilities');
  }

  lines.push('', '## Client Clarification Questions');
  if (openQuestions.length > 0) {
    openQuestions.forEach((q) => {
      lines.push(`- [ ] ${q.question}`);
    });
  } else {
    lines.push('- [ ] Confirm no remaining client questions');
  }

  return lines.join('\n');
}

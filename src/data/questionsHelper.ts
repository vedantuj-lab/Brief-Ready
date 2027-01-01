import type {
  ClarificationQuestion,
  QuestionPriority,
  SavedAnalysis,
} from '../types/brief';

function inferPriority(
  targetCategory: 'unclear' | 'missing' | 'confirmed',
  title: string
): QuestionPriority {
  if (targetCategory === 'missing') {
    return 'critical';
  }
  const lower = title.toLowerCase();
  if (
    lower.includes('payment') ||
    lower.includes('security') ||
    lower.includes('auth') ||
    lower.includes('deadline') ||
    lower.includes('integration') ||
    lower.includes('budget')
  ) {
    return 'critical';
  }
  if (
    lower.includes('nice to have') ||
    lower.includes('optional') ||
    lower.includes('theme') ||
    lower.includes('animation')
  ) {
    return 'optional';
  }
  return 'important';
}

function findMatchingExistingQuestion(
  existingQuestions: ClarificationQuestion[],
  usedIds: Set<string>,
  itemId: string,
  itemTitle: string
): ClarificationQuestion | undefined {
  const byClarifyId = existingQuestions.find(
    (q) => !usedIds.has(q.id) && q.id === `clarify-${itemId}`
  );
  if (byClarifyId) return byClarifyId;

  const normalizedTitle = itemTitle.trim().toLowerCase();
  if (!normalizedTitle) return undefined;

  return existingQuestions.find((q) => {
    if (usedIds.has(q.id)) return false;
    const related = q.relatedTo.trim().toLowerCase();
    return (
      related === normalizedTitle ||
      related.includes(normalizedTitle) ||
      normalizedTitle.includes(related)
    );
  });
}

/**
 * Compiles clarification questions strictly from actual Needs Clarification and Not Provided
 * findings and any backend-returned questions on the analysis record.
 * Deduplicates matching backend questions by related requirement and never
 * fabricates unrelated questions.
 */
export function compileQuestionsFromAnalysis(
  analysis: SavedAnalysis
): ClarificationQuestion[] {
  const compiled: ClarificationQuestion[] = [];
  const usedExistingIds = new Set<string>();

  const unclearItems = analysis.requirements.filter(
    (item) => item.category === 'unclear'
  );
  const missingItems = analysis.requirements.filter(
    (item) => item.category === 'missing'
  );

  missingItems.forEach((item) => {
    const existing = findMatchingExistingQuestion(
      analysis.questions,
      usedExistingIds,
      item.id,
      item.title
    );
    if (existing) {
      usedExistingIds.add(existing.id);
      compiled.push({
        ...existing,
        priority: existing.priority ?? inferPriority('missing', item.title),
        reasonForAsking:
          existing.reasonForAsking || item.whyItMatters || item.detail,
      });
      return;
    }

    const questionText =
      item.suggestedQuestion?.trim() ||
      `What decision or specification is required for ${item.title}?`;

    compiled.push({
      id: `clarify-${item.id}`,
      question: questionText,
      relatedTo: item.title,
      reasonForAsking: item.whyItMatters || item.detail,
      priority: inferPriority('missing', item.title),
      targetCategory: 'missing',
      answered: false,
    });
  });

  unclearItems.forEach((item) => {
    const existing = findMatchingExistingQuestion(
      analysis.questions,
      usedExistingIds,
      item.id,
      item.title
    );
    if (existing) {
      usedExistingIds.add(existing.id);
      compiled.push({
        ...existing,
        priority: existing.priority ?? inferPriority('unclear', item.title),
        reasonForAsking:
          existing.reasonForAsking || item.whyUnclear || item.detail,
      });
      return;
    }

    const questionText =
      item.whatNeedsClarification?.trim() ||
      `Could you clarify your expectations for "${item.title}"?`;

    compiled.push({
      id: `clarify-${item.id}`,
      question: questionText,
      relatedTo: item.title,
      reasonForAsking: item.whyUnclear || item.detail,
      priority: inferPriority('unclear', item.title),
      targetCategory: 'unclear',
      answered: false,
    });
  });

  // Preserve any remaining non-clarify backend or user-edited questions (e.g. answered history)
  analysis.questions.forEach((q) => {
    if (usedExistingIds.has(q.id) || q.id.startsWith('clarify-')) return;
    const duplicate = compiled.some(
      (c) => c.question.toLowerCase() === q.question.toLowerCase()
    );
    if (!duplicate) {
      compiled.push({
        ...q,
        priority:
          q.priority ??
          inferPriority(
            q.targetCategory === 'confirmed' ? 'unclear' : q.targetCategory,
            q.relatedTo
          ),
        reasonForAsking:
          q.reasonForAsking ||
          `Needed to resolve ${q.relatedTo || 'this requirement'} before implementation.`,
      });
    }
  });

  return compiled;
}

import React, { useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Check,
  CheckCircle2,
  Copy,
  Edit3,
  FileText,
  HelpCircle,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import { compileQuestionsFromAnalysis } from '../data/questionsHelper';
import type {
  ClarificationQuestion,
  QuestionPriority,
  SavedAnalysis,
} from '../types/brief';

interface ClarificationQuestionsViewProps {
  analysis?: SavedAnalysis;
  onUpdateAnalysis: (updated: SavedAnalysis) => void;
  onBackToResults: (analysisId: string) => void;
  onOpenBriefPage: (analysisId: string) => void;
  onStartNewAnalysis: () => void;
}

const PRIORITY_SECTIONS: Array<{
  key: QuestionPriority;
  heading: string;
  description: string;
  headerBg: string;
  borderClass: string;
  titleColor: string;
  badgeLabel: string;
}> = [
  {
    key: 'critical',
    heading: '1. Critical Questions',
    description:
      'Must be answered before quoting, committing timelines, or starting architecture.',
    headerBg: 'bg-[#F06435]/8 border-b border-[#F06435]/20',
    borderClass: 'border-[#F06435]/30',
    titleColor: 'text-[#D64F22]',
    badgeLabel: 'Critical',
  },
  {
    key: 'important',
    heading: '2. Important Questions',
    description:
      'Clarify subjective expectations, design references, and workflow behavior.',
    headerBg: 'bg-[#FCF8EC] border-b border-[#D4AF5A]/35',
    borderClass: 'border-[#D4AF5A]/55',
    titleColor: 'text-[#8A6510]',
    badgeLabel: 'Important',
  },
  {
    key: 'optional',
    heading: '3. Optional Questions',
    description:
      'Helpful context that refines polish or future phases without blocking kickoff.',
    headerBg: 'bg-[#2F7864]/8 border-b border-[#2F7864]/20',
    borderClass: 'border-[#2F7864]/30',
    titleColor: 'text-[#2F7864]',
    badgeLabel: 'Optional',
  },
];

export const ClarificationQuestionsView: React.FC<
  ClarificationQuestionsViewProps
> = ({
  analysis,
  onUpdateAnalysis,
  onBackToResults,
  onOpenBriefPage,
  onStartNewAnalysis,
}) => {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editQuestion, setEditQuestion] = useState('');
  const [editRelatedTo, setEditRelatedTo] = useState('');
  const [editReason, setEditReason] = useState('');
  const [editPriority, setEditPriority] =
    useState<QuestionPriority>('important');

  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [copiedAll, setCopiedAll] = useState(false);

  if (!analysis) {
    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="bg-white rounded-xl border border-[#18211F]/12 p-8 sm:p-10 text-center space-y-4">
          <h1 className="text-2xl sm:text-3xl font-bold text-[#18211F]">
            Let&apos;s clear things up.
          </h1>
          <p className="text-sm text-[#18211F]/70 max-w-md mx-auto leading-relaxed">
            No project analysis is currently selected. Run a requirement analysis
            or open a saved project first so BriefReady can derive clarification
            questions from actual findings.
          </p>
          <button
            type="button"
            onClick={onStartNewAnalysis}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#F06435] hover:bg-[#DC5629] rounded-lg transition-colors cursor-pointer"
          >
            <span>Start New Analysis</span>
          </button>
        </div>
      </div>
    );
  }

  const normalizedQuestions: ClarificationQuestion[] = analysis.questions.map(
    (q) => ({
      ...q,
      priority:
        q.priority ??
        (q.targetCategory === 'missing' ? 'critical' : 'important'),
      reasonForAsking:
        q.reasonForAsking ||
        'Needed to clarify ambiguity or confirm missing scope before development.',
    })
  );

  const openCount = normalizedQuestions.filter((q) => !q.answered).length;
  const answeredCount = normalizedQuestions.filter((q) => q.answered).length;
  const hasAnalysisFindings = analysis.requirements.some(
    (r) => r.category === 'unclear' || r.category === 'missing'
  );

  const handleSyncFromFindings = () => {
    const synced = compileQuestionsFromAnalysis(analysis);
    onUpdateAnalysis({
      ...analysis,
      questions: synced,
      updatedAt: new Date().toISOString(),
    });
  };

  const handleToggleAnswered = (id: string) => {
    const updated = normalizedQuestions.map((q) =>
      q.id === id ? { ...q, answered: !q.answered } : q
    );
    onUpdateAnalysis({
      ...analysis,
      questions: updated,
      updatedAt: new Date().toISOString(),
    });
  };

  const handleRemoveQuestion = (id: string) => {
    if (editingId === id) setEditingId(null);
    const updated = normalizedQuestions.filter((q) => q.id !== id);
    onUpdateAnalysis({
      ...analysis,
      questions: updated,
      updatedAt: new Date().toISOString(),
    });
  };

  const startEditing = (q: ClarificationQuestion) => {
    setEditingId(q.id);
    setEditQuestion(q.question);
    setEditRelatedTo(q.relatedTo);
    setEditReason(q.reasonForAsking || '');
    setEditPriority(q.priority || 'important');
  };

  const saveEdit = (id: string, e: React.FormEvent) => {
    e.preventDefault();
    if (!editQuestion.trim()) return;

    const updated = normalizedQuestions.map((q) =>
      q.id === id
        ? {
            ...q,
            question: editQuestion.trim(),
            relatedTo: editRelatedTo.trim() || q.relatedTo,
            reasonForAsking: editReason.trim() || q.reasonForAsking,
            priority: editPriority,
          }
        : q
    );

    onUpdateAnalysis({
      ...analysis,
      questions: updated,
      updatedAt: new Date().toISOString(),
    });
    setEditingId(null);
  };

  const handleCopySingle = async (q: ClarificationQuestion) => {
    try {
      await navigator.clipboard.writeText(q.question);
      setCopiedId(q.id);
      setTimeout(() => setCopiedId((prev) => (prev === q.id ? null : prev)), 1800);
    } catch {
      setCopiedId(null);
    }
  };

  const handleCopyAll = async () => {
    if (normalizedQuestions.length === 0) return;

    const openQuestions = normalizedQuestions.filter((q) => !q.answered);
    const listToCopy =
      openQuestions.length > 0 ? openQuestions : normalizedQuestions;

    const sections: string[] = [
      `Clarification Questions — ${analysis.projectName}`,
      '',
    ];

    PRIORITY_SECTIONS.forEach((sec) => {
      const group = listToCopy.filter((q) => q.priority === sec.key);
      if (group.length > 0) {
        sections.push(`${sec.badgeLabel} Questions:`);
        group.forEach((q, idx) => {
          sections.push(`${idx + 1}. ${q.question}`);
        });
        sections.push('');
      }
    });

    try {
      await navigator.clipboard.writeText(sections.join('\n').trim());
      setCopiedAll(true);
      setTimeout(() => setCopiedAll(false), 2200);
    } catch {
      setCopiedAll(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-8">
      {/* Page Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5 pb-6 border-b border-[#18211F]/10">
        <div>
          <button
            type="button"
            onClick={() => onBackToResults(analysis.id)}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#18211F]/65 hover:text-[#18211F] transition-colors mb-2.5 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Requirement Analysis</span>
          </button>

          <div className="text-xs text-[#18211F]/60 mb-1.5">
            <span className="font-semibold text-[#18211F]">
              {analysis.projectName}
            </span>{' '}
            · {analysis.projectCategory}
          </div>

          <h1 className="text-2xl sm:text-4xl font-bold tracking-tight text-[#18211F]">
            Let&apos;s clear things up.
          </h1>
          <p className="mt-2 text-sm sm:text-base text-[#18211F]/75">
            Ask the right questions before development begins.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {hasAnalysisFindings && (
            <button
              type="button"
              onClick={handleSyncFromFindings}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-semibold text-[#18211F] bg-white hover:bg-[#18211F]/5 border border-[#18211F]/15 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Sync from Analysis</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => onOpenBriefPage(analysis.id)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-semibold text-[#18211F] bg-white hover:bg-[#18211F]/5 border border-[#18211F]/15 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <FileText className="w-3.5 h-3.5 text-[#2F7864]" />
            <span>Open Project Brief</span>
          </button>

          <button
            type="button"
            disabled={normalizedQuestions.length === 0}
            onClick={handleCopyAll}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-white bg-[#F06435] hover:bg-[#DC5629] disabled:opacity-45 disabled:pointer-events-none rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {copiedAll ? (
              <>
                <Check className="w-3.5 h-3.5" />
                <span>Copied All Questions</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                <span>Copy All Questions</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Overview Counters */}
      <div className="bg-white rounded-xl border border-[#18211F]/10 p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-6 text-sm">
          <div>
            <span className="text-xs text-[#18211F]/55 block">
              Total Questions
            </span>
            <span className="text-lg font-bold font-mono tabular-nums text-[#18211F]">
              {normalizedQuestions.length}
            </span>
          </div>
          <div className="h-8 w-px bg-[#18211F]/10 hidden sm:block" />
          <div>
            <span className="text-xs text-[#18211F]/55 block">Open</span>
            <span className="text-lg font-bold font-mono tabular-nums text-[#D64F22]">
              {openCount}
            </span>
          </div>
          <div className="h-8 w-px bg-[#18211F]/10 hidden sm:block" />
          <div>
            <span className="text-xs text-[#18211F]/55 block">Answered</span>
            <span className="text-lg font-bold font-mono tabular-nums text-[#2F7864]">
              {answeredCount}
            </span>
          </div>
        </div>

        <div className="text-xs text-[#18211F]/60">
          Questions are derived directly from unclear and missing requirements.
        </div>
      </div>

      {/* Empty State when no questions exist */}
      {normalizedQuestions.length === 0 ? (
        <div className="bg-white rounded-xl border border-[#18211F]/12 p-8 sm:p-10 text-center space-y-4">
          <p className="text-base font-semibold text-[#18211F]">
            No clarification questions available for this project yet.
          </p>
          <p className="text-sm text-[#18211F]/65 max-w-lg mx-auto leading-relaxed">
            {hasAnalysisFindings
              ? 'This analysis has unclear or missing findings ready to be converted into client questions.'
              : 'Questions appear here once the backend analysis returns unclear statements or missing decisions.'}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            {hasAnalysisFindings ? (
              <button
                type="button"
                onClick={handleSyncFromFindings}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-[#F06435] hover:bg-[#DC5629] rounded-lg transition-colors cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Compile Questions from Findings</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onBackToResults(analysis.id)}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-[#18211F] hover:bg-[#24312E] rounded-lg transition-colors cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Return to Requirement Analysis</span>
              </button>
            )}
          </div>
        </div>
      ) : (
        /* Three Question Category Sections */
        <div className="space-y-6">
          {PRIORITY_SECTIONS.map((section) => {
            const group = normalizedQuestions.filter(
              (q) => q.priority === section.key
            );

            return (
              <section
                key={section.key}
                aria-labelledby={`section-${section.key}`}
                className={`bg-white rounded-xl border ${section.borderClass} overflow-hidden`}
              >
                <div
                  className={`px-6 py-4 ${section.headerBg} flex flex-wrap items-center justify-between gap-3`}
                >
                  <div className="flex items-center gap-2.5">
                    {section.key === 'critical' && (
                      <AlertCircle className="w-4 h-4 text-[#D64F22] shrink-0" />
                    )}
                    {section.key === 'important' && (
                      <HelpCircle className="w-4 h-4 text-[#8A6510] shrink-0" />
                    )}
                    {section.key === 'optional' && (
                      <CheckCircle2 className="w-4 h-4 text-[#2F7864] shrink-0" />
                    )}
                    <div>
                      <h2
                        id={`section-${section.key}`}
                        className={`text-sm font-bold ${section.titleColor}`}
                      >
                        {section.heading}
                      </h2>
                      <p className="text-xs text-[#18211F]/65">
                        {section.description}
                      </p>
                    </div>
                  </div>
                  <span
                    className={`text-xs font-mono font-semibold tabular-nums ${section.titleColor}`}
                  >
                    {group.length}{' '}
                    {group.length === 1 ? 'question' : 'questions'}
                  </span>
                </div>

                {group.length === 0 ? (
                  <div className="px-6 py-5 text-xs text-[#18211F]/55">
                    No {section.badgeLabel.toLowerCase()} questions in this
                    category.
                  </div>
                ) : (
                  <div className="divide-y divide-[#18211F]/10">
                    {group.map((q) => {
                      const isEditing = editingId === q.id;
                      const isCopied = copiedId === q.id;

                      return (
                        <div key={q.id} className="p-6">
                          {isEditing ? (
                            <form
                              onSubmit={(e) => saveEdit(q.id, e)}
                              className="space-y-3"
                            >
                              <div>
                                <label className="block text-xs font-semibold text-[#18211F]/70 mb-1">
                                  Question Text
                                </label>
                                <textarea
                                  rows={2}
                                  value={editQuestion}
                                  onChange={(e) =>
                                    setEditQuestion(e.target.value)
                                  }
                                  className="w-full rounded-lg border border-[#18211F]/15 bg-[#FAF9F6] px-3 py-2 text-sm text-[#18211F] focus:outline-none focus:ring-2 focus:ring-[#F06435]"
                                />
                              </div>

                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <div>
                                  <label className="block text-xs font-semibold text-[#18211F]/70 mb-1">
                                    Related Requirement
                                  </label>
                                  <input
                                    type="text"
                                    value={editRelatedTo}
                                    onChange={(e) =>
                                      setEditRelatedTo(e.target.value)
                                    }
                                    className="w-full rounded-lg border border-[#18211F]/15 bg-[#FAF9F6] px-3 py-2 text-sm text-[#18211F] focus:outline-none focus:ring-2 focus:ring-[#F06435]"
                                  />
                                </div>
                                <div>
                                  <label className="block text-xs font-semibold text-[#18211F]/70 mb-1">
                                    Priority
                                  </label>
                                  <select
                                    value={editPriority}
                                    onChange={(e) =>
                                      setEditPriority(
                                        e.target.value as QuestionPriority
                                      )
                                    }
                                    className="w-full rounded-lg border border-[#18211F]/15 bg-[#FAF9F6] px-3 py-2 text-sm text-[#18211F] focus:outline-none focus:ring-2 focus:ring-[#F06435]"
                                  >
                                    <option value="critical">Critical</option>
                                    <option value="important">Important</option>
                                    <option value="optional">Optional</option>
                                  </select>
                                </div>
                              </div>

                              <div>
                                <label className="block text-xs font-semibold text-[#18211F]/70 mb-1">
                                  Reason for Asking
                                </label>
                                <input
                                  type="text"
                                  value={editReason}
                                  onChange={(e) =>
                                    setEditReason(e.target.value)
                                  }
                                  className="w-full rounded-lg border border-[#18211F]/15 bg-[#FAF9F6] px-3 py-2 text-sm text-[#18211F] focus:outline-none focus:ring-2 focus:ring-[#F06435]"
                                />
                              </div>

                              <div className="flex items-center justify-end gap-2">
                                <button
                                  type="button"
                                  onClick={() => setEditingId(null)}
                                  className="px-3 py-1.5 text-xs font-medium text-[#18211F]/75 hover:text-[#18211F] cursor-pointer"
                                >
                                  Cancel
                                </button>
                                <button
                                  type="submit"
                                  className="px-3.5 py-1.5 text-xs font-semibold text-white bg-[#18211F] hover:bg-[#24312E] rounded-md cursor-pointer"
                                >
                                  Save Question
                                </button>
                              </div>
                            </form>
                          ) : (
                            <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                              <div className="flex items-start gap-3.5 min-w-0 flex-1">
                                <input
                                  type="checkbox"
                                  checked={Boolean(q.answered)}
                                  onChange={() => handleToggleAnswered(q.id)}
                                  aria-label={`Mark "${q.question}" as answered`}
                                  className="mt-1 h-4 w-4 rounded border-[#18211F]/30 text-[#2F7864] focus:ring-[#F06435] cursor-pointer shrink-0"
                                />

                                <div className="space-y-2 min-w-0">
                                  <p
                                    className={`text-base font-semibold leading-snug ${
                                      q.answered
                                        ? 'line-through text-[#18211F]/45'
                                        : 'text-[#18211F]'
                                    }`}
                                  >
                                    {q.question}
                                  </p>

                                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#18211F]/65">
                                    <span>
                                      <strong className="text-[#18211F]/80">
                                        Related requirement:
                                      </strong>{' '}
                                      {q.relatedTo}
                                    </span>
                                    <span aria-hidden="true">·</span>
                                    <span>
                                      <strong className="text-[#18211F]/80">
                                        Priority:
                                      </strong>{' '}
                                      <span className={section.titleColor}>
                                        {section.badgeLabel}
                                      </span>
                                    </span>
                                    {q.answered && (
                                      <>
                                        <span aria-hidden="true">·</span>
                                        <span className="font-semibold text-[#2F7864]">
                                          Answered
                                        </span>
                                      </>
                                    )}
                                  </div>

                                  {q.reasonForAsking && (
                                    <p className="text-xs text-[#18211F]/70 leading-relaxed">
                                      <strong className="text-[#18211F]/80">
                                        Reason for asking:
                                      </strong>{' '}
                                      {q.reasonForAsking}
                                    </p>
                                  )}
                                </div>
                              </div>

                              {/* Row Action Controls */}
                              <div className="flex flex-wrap items-center gap-2 pl-7 lg:pl-0 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => handleToggleAnswered(q.id)}
                                  className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                                    q.answered
                                      ? 'bg-[#2F7864]/10 text-[#2F7864]'
                                      : 'bg-[#F7F5F0] text-[#18211F]/75 hover:text-[#18211F]'
                                  }`}
                                >
                                  {q.answered ? 'Answered' : 'Mark Answered'}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => startEditing(q)}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#18211F]/75 hover:text-[#18211F] bg-[#F7F5F0] rounded-md transition-colors cursor-pointer"
                                >
                                  <Edit3 className="w-3.5 h-3.5" />
                                  <span>Edit</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleCopySingle(q)}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#18211F]/75 hover:text-[#18211F] bg-[#F7F5F0] rounded-md transition-colors cursor-pointer"
                                >
                                  {isCopied ? (
                                    <>
                                      <Check className="w-3.5 h-3.5 text-[#2F7864]" />
                                      <span className="text-[#2F7864]">
                                        Copied
                                      </span>
                                    </>
                                  ) : (
                                    <>
                                      <Copy className="w-3.5 h-3.5" />
                                      <span>Copy</span>
                                    </>
                                  )}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleRemoveQuestion(q.id)}
                                  aria-label={`Remove question: ${q.question}`}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#18211F]/55 hover:text-[#D64F22] bg-[#F7F5F0] rounded-md transition-colors cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                  <span>Remove</span>
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
};

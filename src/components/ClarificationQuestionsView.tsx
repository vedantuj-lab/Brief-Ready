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
  iconColor: string;
  badgeLabel: string;
}> = [
  {
    key: 'critical',
    heading: 'Critical Questions',
    description:
      'Block important project decisions — answer before quoting, committing timelines, or starting architecture.',
    headerBg: 'bg-[#E78BA5]/20 border-b border-[#E78BA5]/45',
    borderClass: 'border-[#E78BA5]/50',
    titleColor: 'text-[#8E3A55]',
    iconColor: '#A83A55',
    badgeLabel: 'Critical',
  },
  {
    key: 'important',
    heading: 'Important Questions',
    description:
      'Define implementation scope — clarify subjective expectations, design references, and workflow behavior.',
    headerBg: 'bg-[#F3D8A7]/30 border-b border-[#E3C88F]/45',
    borderClass: 'border-[#E3C88F]/55',
    titleColor: 'text-[#7A5A1E]',
    iconColor: '#8A6510',
    badgeLabel: 'Important',
  },
  {
    key: 'optional',
    heading: 'Optional Questions',
    description:
      'Improve clarity and polish without blocking initial planning.',
    headerBg: 'bg-[#F8E9EF] border-b border-[#D9B7C4]/40',
    borderClass: 'border-[#D9B7C4]/50',
    titleColor: 'text-[#632B45]',
    iconColor: '#632B45',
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
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#632B45] hover:bg-[#4E2036] rounded-lg transition-colors cursor-pointer"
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
        'Needed to clarify ambiguity or confirm scope that was not provided.',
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

  const handleMarkClientResponseReviewed = (id: string) => {
    const updated = normalizedQuestions.map((q) =>
      q.id === id && q.clientResponse
        ? {
            ...q,
            clientResponse: {
              ...q.clientResponse,
              reviewedAt: new Date().toISOString(),
            },
          }
        : q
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
      {/* Page Header — Editorial band */}
      <div className="rounded-2xl overflow-hidden shadow-[0_18px_40px_-18px_rgba(99,43,69,0.5)]">
        <div
          className="px-6 py-7 sm:px-8"
          style={{
            backgroundImage:
              'linear-gradient(120deg, #632B45 0%, #8A3E5C 55%, #E78BA5 155%)',
          }}
        >
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5">
            <div className="text-white">
              <button
                type="button"
                onClick={() => onBackToResults(analysis.id)}
                className="mb-3 inline-flex items-center gap-1.5 text-xs font-medium text-white/75 transition-colors hover:text-white cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back to Requirement Analysis</span>
              </button>

              <div className="text-xs text-white/70 mb-1.5">
                <span className="font-semibold text-white">
                  {analysis.projectName}
                </span>{' '}
                · {analysis.projectCategory}
              </div>

              <h1 className="text-2xl sm:text-4xl font-bold tracking-tight text-white">
                Let&apos;s clear things up.
              </h1>
              <p className="mt-2 max-w-xl text-sm sm:text-base text-[#F8E9EF]/85">
                Ask the right questions before development begins.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {hasAnalysisFindings && (
                <button
                  type="button"
                  onClick={handleSyncFromFindings}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-semibold text-white bg-white/10 hover:bg-white/20 border border-white/25 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer backdrop-blur-sm"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Sync from Analysis</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => onOpenBriefPage(analysis.id)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-semibold text-white bg-white/10 hover:bg-white/20 border border-white/25 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer backdrop-blur-sm"
              >
                <FileText className="w-3.5 h-3.5 text-[#F3D8A7]" />
                <span>Project Brief</span>
              </button>

              <button
                type="button"
                disabled={normalizedQuestions.length === 0}
                onClick={handleCopyAll}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-bold text-white bg-[#F3D8A7] hover:bg-[#E7C684] disabled:opacity-45 disabled:pointer-events-none rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-[0_8px_20px_-8px_rgba(243,216,167,0.6)]"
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
            <span className="text-lg font-bold font-mono tabular-nums text-[#A83A55]">
              {openCount}
            </span>
          </div>
          <div className="h-8 w-px bg-[#18211F]/10 hidden sm:block" />
          <div>
            <span className="text-xs text-[#18211F]/55 block">Answered</span>
            <span className="text-lg font-bold font-mono tabular-nums text-[#632B45]">
              {answeredCount}
            </span>
          </div>
        </div>

        <div className="text-xs text-[#18211F]/60">
          Questions are derived directly from requirements needing clarification and decisions not provided.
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
              ? 'This analysis has findings needing clarification or not provided, ready to be converted into client questions.'
              : 'Questions appear here once the backend analysis returns statements needing clarification or decisions not provided.'}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            {hasAnalysisFindings ? (
              <button
                type="button"
                onClick={handleSyncFromFindings}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-[#632B45] hover:bg-[#4E2036] rounded-lg transition-colors cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Compile Questions from Findings</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onBackToResults(analysis.id)}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-[#20263E] hover:bg-[#2E3A5C] rounded-lg transition-colors cursor-pointer"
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
                      <AlertCircle className="w-4 h-4 text-[#A83A55] shrink-0" />
                    )}
                    {section.key === 'important' && (
                      <HelpCircle className="w-4 h-4 text-[#8A6510] shrink-0" />
                    )}
                    {section.key === 'optional' && (
                      <CheckCircle2 className="w-4 h-4 text-[#632B45] shrink-0" />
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
                                  className="w-full rounded-lg border border-[#18211F]/15 bg-[#FAF9F6] px-3 py-2 text-sm text-[#18211F] focus:outline-none focus:ring-2 focus:ring-[#632B45]"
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
                                    className="w-full rounded-lg border border-[#18211F]/15 bg-[#FAF9F6] px-3 py-2 text-sm text-[#18211F] focus:outline-none focus:ring-2 focus:ring-[#632B45]"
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
                                    className="w-full rounded-lg border border-[#18211F]/15 bg-[#FAF9F6] px-3 py-2 text-sm text-[#18211F] focus:outline-none focus:ring-2 focus:ring-[#632B45]"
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
                                  className="w-full rounded-lg border border-[#18211F]/15 bg-[#FAF9F6] px-3 py-2 text-sm text-[#18211F] focus:outline-none focus:ring-2 focus:ring-[#632B45]"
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
                                  className="px-3.5 py-1.5 text-xs font-semibold text-white bg-[#20263E] hover:bg-[#2E3A5C] rounded-md cursor-pointer"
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
                                  className="mt-1 h-4 w-4 rounded border-[#18211F]/30 text-[#632B45] focus:ring-[#632B45] cursor-pointer shrink-0"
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
                                        <span className="font-semibold text-[#632B45]">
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

                                  {q.clientResponse && (
                                    <div className="mt-1 rounded-lg border border-[#1E7A55]/25 bg-[#EDF7F1] px-3 py-2">
                                      <div className="flex flex-wrap items-center gap-2">
                                        <span className="text-[10px] font-bold uppercase tracking-wide text-[#1E7A55]">
                                          Client response
                                        </span>
                                        <span className="text-[10px] text-[#18211F]/45">
                                          {new Date(
                                            q.clientResponse.submittedAt
                                          ).toLocaleString('en-US', {
                                            month: 'short',
                                            day: 'numeric',
                                            hour: '2-digit',
                                            minute: '2-digit',
                                          })}
                                        </span>
                                        {q.clientResponse.reviewedAt ? (
                                          <span className="rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200 px-2 py-px text-[10px] font-bold">
                                            Reviewed
                                          </span>
                                        ) : (
                                          <button
                                            type="button"
                                            onClick={() =>
                                              handleMarkClientResponseReviewed(
                                                q.id
                                              )
                                            }
                                            className="rounded-full bg-amber-100 text-amber-900 border border-amber-300 px-2 py-px text-[10px] font-bold hover:bg-amber-200 transition-colors cursor-pointer"
                                          >
                                            Awaiting your review · Mark reviewed
                                          </button>
                                        )}
                                      </div>
                                      <p className="mt-1 text-xs text-[#18211F]/80 leading-relaxed">
                                        {q.clientResponse.answer}
                                      </p>
                                    </div>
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
                                      ? 'bg-[#632B45]/10 text-[#632B45]'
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
                                      <Check className="w-3.5 h-3.5 text-[#632B45]" />
                                      <span className="text-[#632B45]">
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
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#18211F]/55 hover:text-[#A83A55] bg-[#F7F5F0] rounded-md transition-colors cursor-pointer"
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

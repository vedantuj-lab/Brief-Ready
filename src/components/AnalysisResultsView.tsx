import React, { useState, useRef } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Check,
  CheckCircle2,
  Copy,
  Edit3,
  FileText,
  Flag,
  HelpCircle,
  History,
  ListChecks,
  Trash2,
  X,
} from 'lucide-react';
import { compileQuestionsFromAnalysis } from '../data/questionsHelper';
import { DeploymentManager } from './DeploymentManager';
import type {
  AnalysisStatus,
  RequirementCategory,
  RequirementItem,
  SavedAnalysis,
} from '../types/brief';

interface AnalysisResultsViewProps {
  analysis?: SavedAnalysis;
  onUpdateAnalysis: (updated: SavedAnalysis) => void;
  onReturnToOriginalRequest: (analysis: SavedAnalysis) => void;
  onOpenQuestionsPage: (analysisId: string) => void;
  onOpenBriefPage: (analysisId: string) => void;
  onOpenHistoryPage: (analysisId: string) => void;
  onStartNewAnalysis: () => void;
}

function stripOuterQuotes(value?: string): string {
  if (!value) return '';
  return value.trim().replace(/^["'“”]+|["'“”]+$/g, '').trim();
}

function renderHighlightedRequest(
  rawText: string,
  evidencePhrase: string | undefined,
  category: RequirementCategory | undefined
): { nodes: React.ReactNode; matched: boolean } {
  const cleanPhrase = stripOuterQuotes(evidencePhrase);
  if (!cleanPhrase || !rawText) {
    return { nodes: rawText, matched: false };
  }

  // Support exact phrase or ellipsis-separated fragments (e.g. "Build a ... website")
  const tokens = cleanPhrase
    .split(/\s*\.\.\.\s*|\s*…\s*/)
    .map((t) => t.trim())
    .filter((t) => t.length >= 2);

  if (tokens.length === 0) {
    return { nodes: rawText, matched: false };
  }

  const escaped = tokens.map((t) =>
    t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  );
  const regex = new RegExp(`(${escaped.join('|')})`, 'gi');
  const parts = rawText.split(regex);

  if (parts.length <= 1) {
    return { nodes: rawText, matched: false };
  }

  const highlightClass =
    category === 'confirmed'
      ? 'bg-[#2F7864]/18 text-[#164A3B] ring-1 ring-[#2F7864]/35'
      : category === 'unclear'
      ? 'bg-[#F06435]/18 text-[#9E3512] ring-1 ring-[#F06435]/40'
      : 'bg-[#E5C158]/28 text-[#6E500A] ring-1 ring-[#C79C2E]/40';

  let foundMatch = false;
  const nodes = parts.map((part, idx) => {
    const isMatch = tokens.some(
      (token) => token.toLowerCase() === part.toLowerCase()
    );
    if (isMatch) {
      foundMatch = true;
      return (
        <mark
          key={`hl-${idx}`}
          className={`${highlightClass} px-1 py-0.5 rounded font-medium`}
        >
          {part}
        </mark>
      );
    }
    return <React.Fragment key={`txt-${idx}`}>{part}</React.Fragment>;
  });

  return { nodes, matched: foundMatch };
}

const STATUS_OPTIONS: AnalysisStatus[] = [
  'Draft',
  'Clarification Needed',
  'Brief Ready',
];

export const AnalysisResultsView: React.FC<AnalysisResultsViewProps> = ({
  analysis,
  onUpdateAnalysis,
  onReturnToOriginalRequest,
  onOpenQuestionsPage,
  onOpenBriefPage,
  onOpenHistoryPage,
  onStartNewAnalysis,
}) => {
  const [selectedFindingId, setSelectedFindingId] = useState<string | null>(
    null
  );
  const [editingFindingId, setEditingFindingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editEvidence, setEditEvidence] = useState('');
  const [editPrimaryText, setEditPrimaryText] = useState('');
  const [editSecondaryText, setEditSecondaryText] = useState('');

  const [questionsPanelOpen, setQuestionsPanelOpen] = useState(false);
  const [copiedQuestions, setCopiedQuestions] = useState(false);

  const requestSectionRef = useRef<HTMLDivElement | null>(null);

  if (!analysis) {
    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="bg-white rounded-xl border border-[#18211F]/12 p-8 sm:p-10 text-center space-y-4">
          <h1 className="text-2xl font-bold text-[#18211F]">
            Requirement Analysis
          </h1>
          <p className="text-sm text-[#18211F]/70 max-w-md mx-auto leading-relaxed">
            No analysis result is currently selected. Submit a client request to
            the backend API or open a saved project from My Projects.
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

  const confirmedItems = analysis.requirements.filter(
    (item) => item.category === 'confirmed'
  );
  const unclearItems = analysis.requirements.filter(
    (item) => item.category === 'unclear'
  );
  const missingItems = analysis.requirements.filter(
    (item) => item.category === 'missing'
  );
  const reviewCount = analysis.requirements.filter(
    (item) => item.needsReview
  ).length;

  const selectedFinding = analysis.requirements.find(
    (item) => item.id === selectedFindingId
  );

  const { nodes: highlightedRequestNodes, matched: evidenceMatched } =
    renderHighlightedRequest(
      analysis.rawRequest,
      selectedFinding?.evidenceQuote,
      selectedFinding?.category
    );

  const handleSelectFinding = (item: RequirementItem) => {
    setSelectedFindingId((prev) => (prev === item.id ? null : item.id));
    if (item.evidenceQuote && requestSectionRef.current) {
      requestSectionRef.current.scrollIntoView({
        behavior: 'smooth',
        block: 'nearest',
      });
    }
  };

  const startEditingFinding = (
    item: RequirementItem,
    e: React.MouseEvent
  ) => {
    e.stopPropagation();
    setEditingFindingId(item.id);
    setEditTitle(item.title);
    setEditEvidence(item.evidenceQuote || '');
    if (item.category === 'confirmed') {
      setEditPrimaryText(item.detail);
      setEditSecondaryText('');
    } else if (item.category === 'unclear') {
      setEditPrimaryText(item.whyUnclear || item.detail);
      setEditSecondaryText(item.whatNeedsClarification || '');
    } else {
      setEditPrimaryText(item.whyItMatters || item.detail);
      setEditSecondaryText(item.suggestedQuestion || '');
    }
  };

  const saveEditedFinding = (
    item: RequirementItem,
    e: React.FormEvent
  ) => {
    e.preventDefault();
    e.stopPropagation();
    if (!editTitle.trim()) return;

    const updatedRequirements = analysis.requirements.map((req) => {
      if (req.id !== item.id) return req;
      if (req.category === 'confirmed') {
        return {
          ...req,
          title: editTitle.trim(),
          evidenceQuote: req.evidenceQuote,
          detail: editPrimaryText.trim() || req.detail,
        };
      }
      if (req.category === 'unclear') {
        return {
          ...req,
          title: editTitle.trim(),
          evidenceQuote: req.evidenceQuote,
          detail: editPrimaryText.trim() || req.detail,
          whyUnclear: editPrimaryText.trim() || req.whyUnclear,
          whatNeedsClarification: editSecondaryText.trim() || undefined,
        };
      }
      return {
        ...req,
        title: editTitle.trim(),
        detail: editPrimaryText.trim() || req.detail,
        whyItMatters: editPrimaryText.trim() || req.whyItMatters,
        suggestedQuestion: editSecondaryText.trim() || undefined,
      };
    });

    onUpdateAnalysis({
      ...analysis,
      requirements: updatedRequirements,
      updatedAt: new Date().toISOString(),
    });
    setEditingFindingId(null);
  };

  const toggleMarkForReview = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const updatedRequirements = analysis.requirements.map((item) =>
      item.id === id ? { ...item, needsReview: !item.needsReview } : item
    );
    onUpdateAnalysis({
      ...analysis,
      requirements: updatedRequirements,
      updatedAt: new Date().toISOString(),
    });
  };

  const removeFinding = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (selectedFindingId === id) {
      setSelectedFindingId(null);
    }
    if (editingFindingId === id) {
      setEditingFindingId(null);
    }
    const updatedRequirements = analysis.requirements.filter(
      (item) => item.id !== id
    );
    onUpdateAnalysis({
      ...analysis,
      requirements: updatedRequirements,
      updatedAt: new Date().toISOString(),
    });
  };

  const handleStatusChange = (nextStatus: AnalysisStatus) => {
    onUpdateAnalysis({
      ...analysis,
      status: nextStatus,
      updatedAt: new Date().toISOString(),
    });
  };

  const handleGenerateClarificationQuestions = () => {
    const compiled = compileQuestionsFromAnalysis(analysis);

    onUpdateAnalysis({
      ...analysis,
      questions: compiled,
      updatedAt: new Date().toISOString(),
    });
    onOpenQuestionsPage(analysis.id);
  };

  const handleCopyQuestions = async () => {
    if (analysis.questions.length === 0) return;
    const text = analysis.questions
      .map((q, idx) => `${idx + 1}. ${q.question} (${q.relatedTo})`)
      .join('\n');
    try {
      await navigator.clipboard.writeText(text);
      setCopiedQuestions(true);
      setTimeout(() => setCopiedQuestions(false), 2000);
    } catch {
      setCopiedQuestions(false);
    }
  };

  const hasFindings = analysis.requirements.length > 0;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-8">
      {/* 1. Header — Evidence Intelligence band */}
      <div className="rounded-2xl overflow-hidden shadow-[0_18px_40px_-18px_rgba(18,60,53,0.45)]">
        <div
          className="px-6 py-7 sm:px-8"
          style={{
            backgroundImage:
              'linear-gradient(120deg, #123C35 0%, #1E5C50 55%, #F28C45 150%)',
          }}
        >
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
            <div className="text-white">
              <div className="flex flex-wrap items-center gap-2 text-xs mb-2.5">
                <span className="rounded-full bg-white/15 px-2.5 py-1 font-semibold text-[#D9F5EC] backdrop-blur-sm">
                  {analysis.projectName}
                </span>
                <span className="rounded-full bg-white/10 px-2.5 py-1 font-semibold text-white/80">
                  {analysis.projectCategory}
                </span>
                <label htmlFor="results-status-select" className="sr-only">
                  Analysis status
                </label>
                <select
                  id="results-status-select"
                  value={analysis.status}
                  onChange={(e) =>
                    handleStatusChange(e.target.value as AnalysisStatus)
                  }
                  className="rounded-full border border-white/25 bg-white/10 px-2.5 py-1 text-xs font-semibold text-white focus:outline-none focus:ring-2 focus:ring-[#55D6BE] cursor-pointer"
                >
                  {STATUS_OPTIONS.map((status) => (
                    <option key={status} value={status} className="text-[#18211F]">
                      {status}
                    </option>
                  ))}
                </select>
              </div>

              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
                Requirement Analysis
              </h1>
              <p className="mt-1.5 max-w-xl text-sm text-[#D9F5EC]/85">
                Evidence-linked findings verified against the original client
                request.
              </p>
            </div>

            {/* Additional Top Controls */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => onReturnToOriginalRequest(analysis)}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-white bg-white/10 hover:bg-white/20 border border-white/25 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer backdrop-blur-sm"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Original Request</span>
              </button>

              <button
                type="button"
                onClick={() => onOpenHistoryPage(analysis.id)}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-white bg-white/10 hover:bg-white/20 border border-white/25 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer backdrop-blur-sm"
              >
                <History className="w-3.5 h-3.5" />
                <span>Verification History</span>
              </button>

              <button
                type="button"
                onClick={() => onOpenBriefPage(analysis.id)}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-white bg-white/10 hover:bg-white/20 border border-white/25 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer backdrop-blur-sm"
              >
                <FileText className="w-3.5 h-3.5 text-[#55D6BE]" />
                <span>Project Brief</span>
              </button>

              <button
                type="button"
                onClick={handleGenerateClarificationQuestions}
                disabled={!hasFindings}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-bold text-[#123C35] bg-gradient-to-r from-[#55D6BE] to-[#F4D58D] hover:brightness-110 disabled:opacity-45 disabled:pointer-events-none rounded-lg transition-all whitespace-nowrap shrink-0 cursor-pointer shadow-[0_8px_20px_-8px_rgba(85,214,190,0.7)]"
              >
                <ListChecks className="w-3.5 h-3.5" />
                <span>Generate Questions</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* 2. Original Client Request & 3. Analysis Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Original Client Request */}
        <div
          ref={requestSectionRef}
          className="lg:col-span-7 bg-white rounded-xl border border-[#18211F]/12 p-6 flex flex-col justify-between"
        >
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <h2 className="text-sm font-bold text-[#18211F]">
                Original Client Request
              </h2>
              {selectedFinding ? (
                <div className="flex items-center gap-2 text-xs">
                  <span className="text-[#18211F]/65">
                    Evidence for{' '}
                    <strong className="text-[#18211F]">
                      {selectedFinding.title}
                    </strong>
                  </span>
                  <button
                    type="button"
                    onClick={() => setSelectedFindingId(null)}
                    className="text-[#F06435] font-semibold hover:underline cursor-pointer"
                  >
                    Clear
                  </button>
                </div>
              ) : (
                <span className="text-xs text-[#18211F]/50">
                  Click any finding below to highlight its evidence phrase
                </span>
              )}
            </div>

            <div className="rounded-lg bg-[#FAF9F6] border border-[#18211F]/10 p-4 text-sm leading-relaxed text-[#18211F] whitespace-pre-wrap">
              {analysis.rawRequest ? (
                highlightedRequestNodes
              ) : (
                <span className="text-[#18211F]/45">
                  No original request text stored.
                </span>
              )}
            </div>

            {selectedFinding && selectedFinding.evidenceQuote && !evidenceMatched && (
              <p className="mt-2.5 text-xs text-[#18211F]/65">
                Referenced phrase:{' '}
                <span className="font-mono text-[#18211F]">
                  {selectedFinding.evidenceQuote}
                </span>
              </p>
            )}

            {analysis.optionalContext && (
              <div className="mt-4 pt-4 border-t border-[#18211F]/10">
                <div className="text-xs font-semibold text-[#18211F]/55 mb-1">
                  Provided Project Context
                </div>
                <p className="text-xs leading-relaxed text-[#18211F]/75 whitespace-pre-wrap">
                  {analysis.optionalContext}
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Analysis Summary */}
        <div className="lg:col-span-5 bg-white rounded-xl border border-[#18211F]/12 p-6 flex flex-col justify-between space-y-5">
          <div>
            <h2 className="text-sm font-bold text-[#18211F]">
              Analysis Summary
            </h2>
            <p className="mt-2 text-sm text-[#18211F]/75 leading-relaxed">
              {analysis.analysisSummary
                ? analysis.analysisSummary
                : hasFindings
                ? `${confirmedItems.length} explicitly specified ${
                    confirmedItems.length === 1 ? 'requirement' : 'requirements'
                  }, ${unclearItems.length} needs clarification ${
                    unclearItems.length === 1 ? 'statement' : 'statements'
                  } needing definition, and ${missingItems.length} not provided ${
                    missingItems.length === 1 ? 'decision' : 'decisions'
                  }.`
                : 'No backend analysis findings have been returned for this project yet.'}
            </p>

            <div className="mt-5 grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-2 gap-3">
              <div className="rounded-lg bg-[#2F7864]/8 border border-[#2F7864]/20 p-3">
                <div className="text-xl font-bold font-mono tabular-nums text-[#2F7864]">
                  {confirmedItems.length}
                </div>
                <div className="text-xs font-semibold text-[#2F7864]">
                  Specified
                </div>
              </div>
              <div className="rounded-lg bg-[#F06435]/10 border border-[#F06435]/20 p-3">
                <div className="text-xl font-bold font-mono tabular-nums text-[#D64F22]">
                  {unclearItems.length}
                </div>
                <div className="text-xs font-semibold text-[#D64F22]">
                  Needs Clarification
                </div>
              </div>
              <div className="rounded-lg bg-[#FCF8EC] border border-[#D4AF5A]/45 p-3">
                <div className="text-xl font-bold font-mono tabular-nums text-[#8A6510]">
                  {missingItems.length}
                </div>
                <div className="text-xs font-semibold text-[#8A6510]">
                  Not Provided
                </div>
              </div>
              <div className="rounded-lg bg-[#F7F5F0] border border-[#18211F]/12 p-3">
                <div className="text-xl font-bold font-mono tabular-nums text-[#18211F]">
                  {reviewCount}
                </div>
                <div className="text-xs font-semibold text-[#18211F]/70">
                  For Review
                </div>
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-[#18211F]/10 text-xs text-[#18211F]/65 leading-relaxed space-y-1">
            <div>
              <strong className="text-[#18211F]">Classification standard:</strong>{' '}
              Specified includes only explicitly stated items; assumptions are
              never promoted to Specified.
            </div>
          </div>
        </div>
      </div>

      {/* Empty Backend Response Notice if Draft has 0 findings */}
      {!hasFindings && (
        <div className="bg-white rounded-xl border border-[#18211F]/12 p-8 text-center space-y-3">
          <p className="text-base font-semibold text-[#18211F]">
            No extracted findings in this record yet.
          </p>
          <p className="text-sm text-[#18211F]/65 max-w-lg mx-auto leading-relaxed">
            Once the backend analysis API returns Specified, Needs Clarification, and Not Provided
            items for this request, they will populate the three sections below.
          </p>
          <div className="pt-2">
            <button
              type="button"
              onClick={() => onReturnToOriginalRequest(analysis)}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#F06435] hover:bg-[#DC5629] rounded-lg transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Return to Original Request</span>
            </button>
          </div>
        </div>
      )}

      {/* 4. Three Main Analysis Sections */}
      {hasFindings && (
        <div className="space-y-8">
          {/* A. SPECIFIED (Forest-green visual styling) */}
          <section
            aria-labelledby="confirmed-heading"
            className="rounded-xl border border-[#2F7864]/30 bg-white overflow-hidden"
          >
            <div className="px-6 py-4 bg-[#2F7864]/8 border-b border-[#2F7864]/20 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <CheckCircle2 className="w-5 h-5 text-[#2F7864] shrink-0" />
                <div>
                  <h2
                    id="confirmed-heading"
                    className="text-sm font-bold tracking-wide text-[#2F7864]"
                  >
                    A. SPECIFIED
                  </h2>
                  <p className="text-xs text-[#18211F]/65">
                    Only explicitly stated requirements supported by client wording.
                  </p>
                </div>
              </div>
              <span className="text-xs font-mono font-semibold text-[#2F7864] tabular-nums">
                {confirmedItems.length}{' '}
                {confirmedItems.length === 1 ? 'requirement' : 'requirements'}
              </span>
            </div>

            {confirmedItems.length === 0 ? (
              <div className="p-6 text-sm text-[#18211F]/60">
                No explicitly specified requirements were returned.
              </div>
            ) : (
              <div className="divide-y divide-[#2F7864]/15">
                {confirmedItems.map((item) => {
                  const isSelected = selectedFindingId === item.id;
                  const isEditing = editingFindingId === item.id;
                  return (
                    <div
                      key={item.id}
                      tabIndex={isEditing ? undefined : 0}
                      onClick={() => !isEditing && handleSelectFinding(item)}
                      onKeyDown={(e) => {
                        if (
                          !isEditing &&
                          e.target === e.currentTarget &&
                          (e.key === 'Enter' || e.key === ' ')
                        ) {
                          e.preventDefault();
                          handleSelectFinding(item);
                        }
                      }}
                      className={`p-6 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#2F7864] ${
                        isEditing ? '' : 'cursor-pointer hover:bg-[#2F7864]/4'
                      } ${isSelected ? 'bg-[#2F7864]/6' : ''}`}
                    >
                      {isEditing ? (
                        <form
                          onSubmit={(e) => saveEditedFinding(item, e)}
                          onClick={(e) => e.stopPropagation()}
                          className="space-y-3"
                        >
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div>
                              <label className="block text-xs font-semibold text-[#18211F]/70 mb-1">
                                Requirement Title
                              </label>
                              <input
                                type="text"
                                value={editTitle}
                                onChange={(e) => setEditTitle(e.target.value)}
                                className="w-full rounded-lg border border-[#18211F]/15 bg-[#FAF9F6] px-3 py-2 text-sm text-[#18211F] focus:outline-none focus:ring-2 focus:ring-[#2F7864]"
                              />
                            </div>
                            <div>
                              <label className="block text-xs font-semibold text-[#18211F]/70 mb-1">
                                Original Evidence Phrase (Preserved)
                              </label>
                              <input
                                type="text"
                                value={editEvidence || 'No verbatim evidence recorded'}
                                readOnly
                                aria-readonly="true"
                                className="w-full rounded-lg border border-[#18211F]/10 bg-[#EFEEE8] px-3 py-2 text-sm font-mono text-[#18211F]/70 cursor-not-allowed"
                              />
                            </div>
                          </div>
                          <div>
                            <label className="block text-xs font-semibold text-[#18211F]/70 mb-1">
                              Requirement Description
                            </label>
                            <textarea
                              rows={2}
                              value={editPrimaryText}
                              onChange={(e) =>
                                setEditPrimaryText(e.target.value)
                              }
                              className="w-full rounded-lg border border-[#18211F]/15 bg-[#FAF9F6] px-3 py-2 text-sm text-[#18211F] focus:outline-none focus:ring-2 focus:ring-[#2F7864]"
                            />
                          </div>
                          <div className="flex items-center justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => setEditingFindingId(null)}
                              className="px-3 py-1.5 text-xs font-medium text-[#18211F]/75 hover:text-[#18211F] cursor-pointer"
                            >
                              Cancel
                            </button>
                            <button
                              type="submit"
                              className="px-3.5 py-1.5 text-xs font-semibold text-white bg-[#2F7864] hover:bg-[#246150] rounded-md cursor-pointer"
                            >
                              Save Finding
                            </button>
                          </div>
                        </form>
                      ) : (
                        <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                          <div className="space-y-2 min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2.5">
                              <h3 className="text-base font-bold text-[#18211F]">
                                {item.title}
                              </h3>
                              {item.clientReview && (
                                <span
                                  title={item.clientReview.note}
                                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                                    item.clientReview.action === 'confirm'
                                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                      : item.clientReview.action ===
                                        'request-change'
                                      ? 'bg-amber-50 text-amber-900 border-amber-300'
                                      : 'bg-sky-50 text-sky-800 border-sky-200'
                                  }`}
                                >
                                  Client:{' '}
                                  {item.clientReview.action === 'confirm'
                                    ? 'Specified'
                                    : item.clientReview.action ===
                                      'request-change'
                                    ? 'Change requested'
                                    : 'Asked clarification'}
                                </span>
                              )}
                              <span className="text-xs text-[#18211F]/55">
                                {item.verificationSource ===
                                'client_clarification'
                                  ? '· Specified via later client clarification'
                                  : '· Stated in original request'}
                              </span>
                              {item.needsReview && (
                                <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#946B13]">
                                  <Flag className="w-3 h-3" />
                                  <span>Marked for review</span>
                                </span>
                              )}
                            </div>

                            {item.evidenceQuote && (
                              <div className="text-xs font-mono text-[#2F7864]">
                                Original evidence: {item.evidenceQuote}
                              </div>
                            )}

                            {item.clarificationResponse && (
                              <div className="text-xs font-mono text-[#18211F]/75 bg-[#F7F5F0] border border-[#18211F]/10 rounded px-2.5 py-1.5">
                                Client clarification: &ldquo;
                                {item.clarificationResponse}&rdquo;
                              </div>
                            )}

                            {item.needsReview && item.reviewReason && (
                              <div className="text-xs text-[#8A6510] bg-[#FCF8EC] border border-[#D4AF5A]/45 rounded px-2.5 py-1.5">
                                Human review note: {item.reviewReason}
                              </div>
                            )}

                            <p className="text-sm text-[#18211F]/80 leading-relaxed">
                              {item.detail}
                            </p>
                          </div>

                          <div className="flex flex-wrap items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={(e) => startEditingFinding(item, e)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#18211F]/75 hover:text-[#18211F] bg-[#F7F5F0] rounded-md transition-colors cursor-pointer"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                              <span>Edit finding</span>
                            </button>
                            <button
                              type="button"
                              onClick={(e) => toggleMarkForReview(item.id, e)}
                              className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                                item.needsReview
                                  ? 'bg-[#FCF8EC] text-[#8A6510] border border-[#D4AF5A]/45'
                                  : 'bg-[#F7F5F0] text-[#18211F]/75 hover:text-[#18211F]'
                              }`}
                            >
                              <Flag className="w-3.5 h-3.5" />
                              <span>
                                {item.needsReview
                                  ? 'In Review'
                                  : 'Mark for review'}
                              </span>
                            </button>
                            <button
                              type="button"
                              onClick={(e) => removeFinding(item.id, e)}
                              aria-label={`Remove ${item.title}`}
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

          {/* B. NEEDS CLARIFICATION (Burnt-orange visual styling) */}
          <section
            aria-labelledby="unclear-heading"
            className="rounded-xl border border-[#F06435]/30 bg-white overflow-hidden"
          >
            <div className="px-6 py-4 bg-[#F06435]/8 border-b border-[#F06435]/20 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <HelpCircle className="w-5 h-5 text-[#D64F22] shrink-0" />
                <div>
                  <h2
                    id="unclear-heading"
                    className="text-sm font-bold tracking-wide text-[#D64F22]"
                  >
                    B. NEEDS CLARIFICATION
                  </h2>
                  <p className="text-xs text-[#18211F]/65">
                    Information mentioned in the request but not defined
                    sufficiently to scope or build.
                  </p>
                </div>
              </div>
              <span className="text-xs font-mono font-semibold text-[#D64F22] tabular-nums">
                {unclearItems.length}{' '}
                {unclearItems.length === 1 ? 'statement' : 'statements'}
              </span>
            </div>

            {unclearItems.length === 0 ? (
              <div className="p-6 text-sm text-[#18211F]/60">
                No statements needing clarification flagged.
              </div>
            ) : (
              <div className="divide-y divide-[#F06435]/15">
                {unclearItems.map((item) => {
                  const isSelected = selectedFindingId === item.id;
                  const isEditing = editingFindingId === item.id;
                  const whyUnclearText = item.whyUnclear || item.detail;
                  const clarificationText =
                    item.whatNeedsClarification ||
                    'Define concrete acceptance criteria, references, or technical bounds with the client.';

                  return (
                    <div
                      key={item.id}
                      tabIndex={isEditing ? undefined : 0}
                      onClick={() => !isEditing && handleSelectFinding(item)}
                      onKeyDown={(e) => {
                        if (
                          !isEditing &&
                          e.target === e.currentTarget &&
                          (e.key === 'Enter' || e.key === ' ')
                        ) {
                          e.preventDefault();
                          handleSelectFinding(item);
                        }
                      }}
                      className={`p-6 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#F06435] ${
                        isEditing ? '' : 'cursor-pointer hover:bg-[#F06435]/4'
                      } ${isSelected ? 'bg-[#F06435]/6' : ''}`}
                    >
                      {isEditing ? (
                        <form
                          onSubmit={(e) => saveEditedFinding(item, e)}
                          onClick={(e) => e.stopPropagation()}
                          className="space-y-3"
                        >
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div>
                              <label className="block text-xs font-semibold text-[#18211F]/70 mb-1">
                                Requirement Title
                              </label>
                              <input
                                type="text"
                                value={editTitle}
                                onChange={(e) => setEditTitle(e.target.value)}
                                className="w-full rounded-lg border border-[#18211F]/15 bg-[#FAF9F6] px-3 py-2 text-sm text-[#18211F] focus:outline-none focus:ring-2 focus:ring-[#F06435]"
                              />
                            </div>
                            <div>
                              <label className="block text-xs font-semibold text-[#18211F]/70 mb-1">
                                Original Evidence Phrase (Preserved)
                              </label>
                              <input
                                type="text"
                                value={editEvidence || 'No verbatim evidence recorded'}
                                readOnly
                                aria-readonly="true"
                                className="w-full rounded-lg border border-[#18211F]/10 bg-[#EFEEE8] px-3 py-2 text-sm font-mono text-[#18211F]/70 cursor-not-allowed"
                              />
                            </div>
                          </div>
                          <div>
                            <label className="block text-xs font-semibold text-[#18211F]/70 mb-1">
                              Why It Is Needs Clarification
                            </label>
                            <textarea
                              rows={2}
                              value={editPrimaryText}
                              onChange={(e) =>
                                setEditPrimaryText(e.target.value)
                              }
                              className="w-full rounded-lg border border-[#18211F]/15 bg-[#FAF9F6] px-3 py-2 text-sm text-[#18211F] focus:outline-none focus:ring-2 focus:ring-[#F06435]"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-semibold text-[#18211F]/70 mb-1">
                              What Needs Clarification
                            </label>
                            <textarea
                              rows={2}
                              value={editSecondaryText}
                              onChange={(e) =>
                                setEditSecondaryText(e.target.value)
                              }
                              className="w-full rounded-lg border border-[#18211F]/15 bg-[#FAF9F6] px-3 py-2 text-sm text-[#18211F] focus:outline-none focus:ring-2 focus:ring-[#F06435]"
                            />
                          </div>
                          <div className="flex items-center justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => setEditingFindingId(null)}
                              className="px-3 py-1.5 text-xs font-medium text-[#18211F]/75 hover:text-[#18211F] cursor-pointer"
                            >
                              Cancel
                            </button>
                            <button
                              type="submit"
                              className="px-3.5 py-1.5 text-xs font-semibold text-white bg-[#F06435] hover:bg-[#DC5629] rounded-md cursor-pointer"
                            >
                              Save Finding
                            </button>
                          </div>
                        </form>
                      ) : (
                        <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                          <div className="space-y-2.5 min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2.5">
                              <h3 className="text-base font-bold text-[#18211F]">
                                {item.title}
                              </h3>
                              {item.clientReview && (
                                <span
                                  title={item.clientReview.note}
                                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                                    item.clientReview.action === 'confirm'
                                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                      : item.clientReview.action ===
                                        'request-change'
                                      ? 'bg-amber-50 text-amber-900 border-amber-300'
                                      : 'bg-sky-50 text-sky-800 border-sky-200'
                                  }`}
                                >
                                  Client:{' '}
                                  {item.clientReview.action === 'confirm'
                                    ? 'Specified'
                                    : item.clientReview.action ===
                                      'request-change'
                                    ? 'Change requested'
                                    : 'Asked clarification'}
                                </span>
                              )}
                              {item.needsReview && (
                                <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#946B13]">
                                  <Flag className="w-3 h-3" />
                                  <span>Marked for review</span>
                                </span>
                              )}
                            </div>

                            {item.evidenceQuote && (
                              <div className="text-xs font-mono text-[#D64F22]">
                                Evidence: {item.evidenceQuote}
                              </div>
                            )}

                            {item.needsReview && item.reviewReason && (
                              <div className="text-xs text-[#8A6510] bg-[#FCF8EC] border border-[#D4AF5A]/45 rounded px-2.5 py-1.5">
                                Human review note: {item.reviewReason}
                              </div>
                            )}

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                              <div>
                                <div className="text-xs font-semibold text-[#18211F]/55 mb-1">
                                  Why it needs clarification
                                </div>
                                <p className="text-sm text-[#18211F]/80 leading-relaxed">
                                  {whyUnclearText}
                                </p>
                              </div>
                              <div>
                                <div className="text-xs font-semibold text-[#D64F22] mb-1">
                                  What needs to be clarified
                                </div>
                                <p className="text-sm text-[#18211F]/85 leading-relaxed">
                                  {clarificationText}
                                </p>
                              </div>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={(e) => startEditingFinding(item, e)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#18211F]/75 hover:text-[#18211F] bg-[#F7F5F0] rounded-md transition-colors cursor-pointer"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                              <span>Edit finding</span>
                            </button>
                            <button
                              type="button"
                              onClick={(e) => toggleMarkForReview(item.id, e)}
                              className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                                item.needsReview
                                  ? 'bg-[#FCF8EC] text-[#8A6510] border border-[#D4AF5A]/45'
                                  : 'bg-[#F7F5F0] text-[#18211F]/75 hover:text-[#18211F]'
                              }`}
                            >
                              <Flag className="w-3.5 h-3.5" />
                              <span>
                                {item.needsReview
                                  ? 'In Review'
                                  : 'Mark for review'}
                              </span>
                            </button>
                            <button
                              type="button"
                              onClick={(e) => removeFinding(item.id, e)}
                              aria-label={`Remove ${item.title}`}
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

          {/* C. NOT PROVIDED (Muted yellow visual styling) */}
          <section
            aria-labelledby="missing-heading"
            className="rounded-xl border border-[#D4AF5A]/55 bg-white overflow-hidden"
          >
            <div className="px-6 py-4 bg-[#FCF8EC] border-b border-[#D4AF5A]/35 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <AlertCircle className="w-5 h-5 text-[#8A6510] shrink-0" />
                <div>
                  <h2
                    id="missing-heading"
                    className="text-sm font-bold tracking-wide text-[#8A6510]"
                  >
                    C. NOT PROVIDED
                  </h2>
                  <p className="text-xs text-[#18211F]/65">
                    Important decisions and implementation details not specified
                    in the request.
                  </p>
                </div>
              </div>
              <span className="text-xs font-mono font-semibold text-[#8A6510] tabular-nums">
                {missingItems.length}{' '}
                {missingItems.length === 1 ? 'decision' : 'decisions'}
              </span>
            </div>

            {missingItems.length === 0 ? (
              <div className="p-6 text-sm text-[#18211F]/60">
                No unprovided decisions identified.
              </div>
            ) : (
              <div className="divide-y divide-[#D4AF5A]/25">
                {missingItems.map((item) => {
                  const isEditing = editingFindingId === item.id;
                  const whyMattersText = item.whyItMatters || item.detail;
                  const suggestedQuestionText =
                    item.suggestedQuestion ||
                    `Can you confirm the required decision regarding ${item.title.toLowerCase()}?`;

                  return (
                    <div key={item.id} className="p-6">
                      {isEditing ? (
                        <form
                          onSubmit={(e) => saveEditedFinding(item, e)}
                          className="space-y-3"
                        >
                          <div>
                            <label className="block text-xs font-semibold text-[#18211F]/70 mb-1">
                              Not Provided Decision
                            </label>
                            <input
                              type="text"
                              value={editTitle}
                              onChange={(e) => setEditTitle(e.target.value)}
                              className="w-full rounded-lg border border-[#18211F]/15 bg-[#FAF9F6] px-3 py-2 text-sm text-[#18211F] focus:outline-none focus:ring-2 focus:ring-[#C79C2E]"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-semibold text-[#18211F]/70 mb-1">
                              Why the Information Matters
                            </label>
                            <textarea
                              rows={2}
                              value={editPrimaryText}
                              onChange={(e) =>
                                setEditPrimaryText(e.target.value)
                              }
                              className="w-full rounded-lg border border-[#18211F]/15 bg-[#FAF9F6] px-3 py-2 text-sm text-[#18211F] focus:outline-none focus:ring-2 focus:ring-[#C79C2E]"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-semibold text-[#18211F]/70 mb-1">
                              Suggested Client Question
                            </label>
                            <textarea
                              rows={2}
                              value={editSecondaryText}
                              onChange={(e) =>
                                setEditSecondaryText(e.target.value)
                              }
                              className="w-full rounded-lg border border-[#18211F]/15 bg-[#FAF9F6] px-3 py-2 text-sm text-[#18211F] focus:outline-none focus:ring-2 focus:ring-[#C79C2E]"
                            />
                          </div>
                          <div className="flex items-center justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => setEditingFindingId(null)}
                              className="px-3 py-1.5 text-xs font-medium text-[#18211F]/75 hover:text-[#18211F] cursor-pointer"
                            >
                              Cancel
                            </button>
                            <button
                              type="submit"
                              className="px-3.5 py-1.5 text-xs font-semibold text-white bg-[#8A6510] hover:bg-[#70510B] rounded-md cursor-pointer"
                            >
                              Save Finding
                            </button>
                          </div>
                        </form>
                      ) : (
                        <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                          <div className="space-y-2.5 min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2.5">
                              <h3 className="text-base font-bold text-[#18211F]">
                                {item.title}
                              </h3>
                              {item.clientReview && (
                                <span
                                  title={item.clientReview.note}
                                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                                    item.clientReview.action === 'confirm'
                                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                      : item.clientReview.action ===
                                        'request-change'
                                      ? 'bg-amber-50 text-amber-900 border-amber-300'
                                      : 'bg-sky-50 text-sky-800 border-sky-200'
                                  }`}
                                >
                                  Client:{' '}
                                  {item.clientReview.action === 'confirm'
                                    ? 'Specified'
                                    : item.clientReview.action ===
                                      'request-change'
                                    ? 'Change requested'
                                    : 'Asked clarification'}
                                </span>
                              )}
                              {item.needsReview && (
                                <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#8A6510]">
                                  <Flag className="w-3 h-3" />
                                  <span>Marked for review</span>
                                </span>
                              )}
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                              <div>
                                <div className="text-xs font-semibold text-[#18211F]/55 mb-1">
                                  Why the information matters
                                </div>
                                <p className="text-sm text-[#18211F]/80 leading-relaxed">
                                  {whyMattersText}
                                </p>
                              </div>
                              <div>
                                <div className="text-xs font-semibold text-[#8A6510] mb-1">
                                  Suggested client question
                                </div>
                                <p className="text-sm text-[#18211F]/85 leading-relaxed">
                                  {suggestedQuestionText}
                                </p>
                              </div>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={(e) => startEditingFinding(item, e)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#18211F]/75 hover:text-[#18211F] bg-[#F7F5F0] rounded-md transition-colors cursor-pointer"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                              <span>Edit finding</span>
                            </button>
                            <button
                              type="button"
                              onClick={(e) => toggleMarkForReview(item.id, e)}
                              className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                                item.needsReview
                                  ? 'bg-[#FCF8EC] text-[#8A6510] border border-[#D4AF5A]/45'
                                  : 'bg-[#F7F5F0] text-[#18211F]/75 hover:text-[#18211F]'
                              }`}
                            >
                              <Flag className="w-3.5 h-3.5" />
                              <span>
                                {item.needsReview
                                  ? 'In Review'
                                  : 'Mark for review'}
                              </span>
                            </button>
                            <button
                              type="button"
                              onClick={(e) => removeFinding(item.id, e)}
                              aria-label={`Remove ${item.title}`}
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
        </div>
      )}

      {/* Generated Clarification Questions Drawer / Panel */}
      {(questionsPanelOpen || analysis.questions.length > 0) && (
        <section
          aria-label="Client Clarification Questions"
          className="bg-white rounded-xl border border-[#18211F]/12 overflow-hidden"
        >
          <div className="px-6 py-4 bg-[#FAF9F6] border-b border-[#18211F]/10 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-[#18211F]">
                Client Clarification Questions
              </h2>
              <p className="text-xs text-[#18211F]/65 mt-0.5">
                Compiled directly from active Needs Clarification and Not Provided findings.
              </p>
            </div>

            <div className="flex items-center gap-2">
              {analysis.questions.length > 0 && (
                <button
                  type="button"
                  onClick={handleCopyQuestions}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#18211F] bg-white border border-[#18211F]/15 hover:bg-[#18211F]/5 rounded-md transition-colors cursor-pointer"
                >
                  {copiedQuestions ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-[#2F7864]" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copy Questions</span>
                    </>
                  )}
                </button>
              )}
              {questionsPanelOpen && (
                <button
                  type="button"
                  onClick={() => setQuestionsPanelOpen(false)}
                  aria-label="Collapse questions panel"
                  className="p-1.5 text-[#18211F]/50 hover:text-[#18211F] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          {analysis.questions.length === 0 ? (
            <div className="p-6 text-sm text-[#18211F]/65">
              Click &ldquo;Generate Clarification Questions&rdquo; above once
              Needs Clarification or Not Provided items are present.
            </div>
          ) : (
            <div className="divide-y divide-[#18211F]/10">
              {analysis.questions.map((q, index) => (
                <div
                  key={q.id}
                  className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="text-sm text-[#18211F] leading-relaxed">
                      <span className="font-mono text-xs text-[#F06435] mr-2 tabular-nums">
                        Q{index + 1}.
                      </span>
                      {q.question}
                    </div>
                    {q.clientResponse && (
                      <div className="mt-1.5 text-xs text-[#1E7A55]">
                        <span className="font-bold">Client answer:</span>{' '}
                        {q.clientResponse.answer}
                        {q.clientResponse.reviewedAt
                          ? ' · reviewed'
                          : ' · awaiting your review'}
                      </div>
                    )}
                  </div>
                  <span className="text-xs text-[#18211F]/55 whitespace-nowrap shrink-0">
                    {q.relatedTo}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Deployment & Live Project Links — shared with the client portal */}
      <DeploymentManager
        analysis={analysis}
        onUpdateAnalysis={onUpdateAnalysis}
      />
    </div>
  );
};

import React, { useState, useEffect } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  FileText,
  HelpCircle,
  History,
  ListChecks,
  RotateCcw,
} from 'lucide-react';
import { buildStructuredBriefFromAnalysis } from '../data/briefBuilder';
import { formatShortDate } from '../data/storage';
import {
  assessmentDescription,
  requirementCategoryLabel,
} from '../utils/labels';
import type {
  AnalysisStatus,
  RequirementCategory,
  RequirementHistoryEntry,
  RequirementItem,
  SavedAnalysis,
} from '../types/brief';

interface HistoryViewProps {
  analyses: SavedAnalysis[];
  selectedProjectId?: string;
  onUpdateAnalysis: (updated: SavedAnalysis) => void;
  onStartNewAnalysis: () => void;
  onOpenAnalysis: (id: string) => void;
  onOpenQuestions: (id: string) => void;
  onOpenBrief: (id: string) => void;
}

function formatDateTime(iso: string): string {
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '—';
    return `${d.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    })} · ${d.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
    })}`;
  } catch {
    return '—';
  }
}

function CategoryLabel({ category }: { category: RequirementCategory }) {
  if (category === 'confirmed') {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#2F7864]">
        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
        <span>Specified</span>
      </span>
    );
  }
  if (category === 'unclear') {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#D64F22]">
        <HelpCircle className="w-3.5 h-3.5 shrink-0" />
        <span>Needs Clarification</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#8A6510]">
      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
      <span>Not Provided</span>
    </span>
  );
}

export const HistoryView: React.FC<HistoryViewProps> = ({
  analyses,
  selectedProjectId,
  onUpdateAnalysis,
  onStartNewAnalysis,
  onOpenAnalysis,
  onOpenQuestions,
  onOpenBrief,
}) => {
  const sortedAnalyses = [...analyses].sort(
    (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
  );

  const [activeProjectId, setActiveProjectId] = useState<string>(
    selectedProjectId && analyses.some((a) => a.id === selectedProjectId)
      ? selectedProjectId
      : sortedAnalyses[0]?.id ?? ''
  );

  useEffect(() => {
    if (
      selectedProjectId &&
      analyses.some((a) => a.id === selectedProjectId)
    ) {
      setActiveProjectId(selectedProjectId);
    } else if (
      !analyses.some((a) => a.id === activeProjectId) &&
      sortedAnalyses[0]
    ) {
      setActiveProjectId(sortedAnalyses[0].id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedProjectId, analyses]);

  const activeAnalysis = analyses.find((a) => a.id === activeProjectId);

  const [targetRequirementId, setTargetRequirementId] = useState<string>('');
  const [newReqTitle, setNewReqTitle] = useState('');
  const [clientResponse, setClientResponse] = useState('');
  const [updatedCategory, setUpdatedCategory] =
    useState<RequirementCategory>('confirmed');
  const [updatedDetail, setUpdatedDetail] = useState('');
  const [reasonForChange, setReasonForChange] = useState('');
  const [updatedProjectStatus, setUpdatedProjectStatus] =
    useState<AnalysisStatus>('Clarification Needed');
  const [formError, setFormError] = useState('');
  const [savedToast, setSavedToast] = useState(false);

  const [sortOrder, setSortOrder] = useState<'newest' | 'oldest'>('newest');
  const [expandedSnapshots, setExpandedSnapshots] = useState<
    Record<string, boolean>
  >({});

  // Sync selected requirement defaults when project changes
  useEffect(() => {
    if (!activeAnalysis) return;
    const defaultReq =
      activeAnalysis.requirements.find(
        (r) => r.category === 'missing' || r.category === 'unclear'
      ) ?? activeAnalysis.requirements[0];

    if (defaultReq) {
      setTargetRequirementId(defaultReq.id);
      setUpdatedDetail(defaultReq.detail);
      setUpdatedCategory('confirmed');
    } else {
      setTargetRequirementId('__new__');
      setUpdatedDetail('');
      setUpdatedCategory('confirmed');
    }
    setUpdatedProjectStatus(activeAnalysis.status);
    setClientResponse('');
    setReasonForChange('');
    setFormError('');
  }, [activeAnalysis?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleSelectRequirement = (reqId: string) => {
    setTargetRequirementId(reqId);
    setFormError('');
    if (reqId === '__new__' || !activeAnalysis) {
      setNewReqTitle('');
      setUpdatedDetail('');
      return;
    }
    const found = activeAnalysis.requirements.find((r) => r.id === reqId);
    if (found) {
      setUpdatedDetail(found.detail);
      setUpdatedCategory(
        found.category === 'confirmed' ? 'confirmed' : 'confirmed'
      );
    }
  };

  if (sortedAnalyses.length === 0) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-8">
        <div className="ws-page-card rounded-2xl px-6 sm:px-8 py-7 relative overflow-hidden">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-20 -right-16 w-72 h-72 rounded-full opacity-30 blur-3xl"
            style={{ background: '#29336E' }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-24 right-32 w-56 h-56 rounded-full opacity-25 blur-3xl"
            style={{ background: '#B9A7F5' }}
          />
          <div className="relative max-w-3xl">
            <span
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-[0.16em] mb-3"
              style={{
                background: 'rgba(41,51,110,0.1)',
                color: '#29336E',
                border: '1px solid rgba(41,51,110,0.3)',
              }}
            >
              <History className="w-3 h-3" />
              Verification Audit
            </span>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#18211F]">
              Requirement History &amp; Continuous Verification
            </h1>
            <p className="mt-1.5 text-sm text-[#18211F]/70">
              Record client clarification responses, update requirement status,
              and review every historical change without altering the original
              request.
            </p>
          </div>
        </div>

        <div className="ws-page-card rounded-2xl px-6 py-16 text-center">
          <div
            className="w-14 h-14 rounded-2xl flex items-center justify-center mx-auto mb-5 text-white shadow-lg"
            style={{
              background:
                'linear-gradient(135deg, #29336E 0%, #B9A7F5 140%)',
            }}
          >
            <History className="w-6 h-6" />
          </div>
          <p className="text-base font-semibold text-[#18211F]">
            No requirement history recorded yet.
          </p>
          <p className="mt-2 text-sm text-[#18211F]/65 max-w-md mx-auto">
            Save a project analysis first. You can then record client
            clarification responses and track every requirement update here.
          </p>
          <button
            type="button"
            onClick={onStartNewAnalysis}
                            className="mt-6 inline-flex items-center gap-2 px-5 py-3 text-sm font-bold text-white rounded-xl transition-all cursor-pointer hover:brightness-110"
            style={{
              background:
                'linear-gradient(120deg, #29336E 0%, #3A4A8F 55%, #F07870 145%)',
            }}
          >
            <span>Start New Analysis</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    );
  }

  if (!activeAnalysis) return null;

  const selectedRequirement = activeAnalysis.requirements.find(
    (r) => r.id === targetRequirementId
  );

  const handleRecordClarification = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (!clientResponse.trim()) {
      setFormError(
        'Enter the client clarification response before updating the requirement.'
      );
      return;
    }

    if (targetRequirementId === '__new__' && !newReqTitle.trim()) {
      setFormError('Enter a title for the requirement being clarified.');
      return;
    }

    const now = new Date().toISOString();
    const isCreatingNew = targetRequirementId === '__new__' || !selectedRequirement;

    const reqId = isCreatingNew ? `req-${Date.now()}` : selectedRequirement.id;
    const originalTitle = isCreatingNew
      ? newReqTitle.trim()
      : selectedRequirement.title;
    const initialClassification: RequirementCategory = isCreatingNew
      ? 'missing'
      : selectedRequirement.initialCategory ?? selectedRequirement.category;
    const previousClassification: RequirementCategory = isCreatingNew
      ? 'missing'
      : selectedRequirement.category;
    const originalDetailSnapshot = isCreatingNew
      ? 'Not specified in original client request.'
      : selectedRequirement.detail;

    const nextDetail =
      updatedDetail.trim() ||
      `Clarified via client response: "${clientResponse.trim()}"`;

    const historyEntry: RequirementHistoryEntry = {
      id: `hist-${Date.now()}`,
      requirementId: reqId,
      originalRequirementTitle: originalTitle,
      originalDetailSnapshot,
      initialClassification,
      previousClassification,
      updatedClassification: updatedCategory,
      previousProjectStatus: activeAnalysis.status,
      updatedProjectStatus,
      clientResponse: clientResponse.trim(),
      reasonForChange:
        reasonForChange.trim() ||
        `Updated from ${requirementCategoryLabel(previousClassification)} to ${requirementCategoryLabel(updatedCategory)} following client clarification.`,
      updatedDetail: nextDetail,
      updatedAt: now,
    };

    let nextRequirements: RequirementItem[];
    if (isCreatingNew) {
      const added: RequirementItem = {
        id: reqId,
        category: updatedCategory,
        title: originalTitle,
        detail: nextDetail,
        verificationSource: 'client_clarification',
        initialCategory: 'missing',
        clarificationResponse: clientResponse.trim(),
        clarifiedAt: now,
      };
      nextRequirements = [...activeAnalysis.requirements, added];
    } else {
      nextRequirements = activeAnalysis.requirements.map((item) => {
        if (item.id !== reqId) return item;
        return {
          ...item,
          category: updatedCategory,
          detail: nextDetail,
          verificationSource: 'client_clarification',
          initialCategory: item.initialCategory ?? item.category,
          clarificationResponse: clientResponse.trim(),
          clarifiedAt: now,
        };
      });
    }

    // Mark matching clarification question as answered if updated to Specified
    const nextQuestions = activeAnalysis.questions.map((q) => {
      const matchesById = q.id === `clarify-${reqId}`;
      const matchesByTitle =
        q.relatedTo.toLowerCase().includes(originalTitle.toLowerCase());
      if ((matchesById || matchesByTitle) && updatedCategory === 'confirmed') {
        return { ...q, answered: true };
      }
      return q;
    });

    const nextHistory = [
      historyEntry,
      ...(activeAnalysis.requirementHistory ?? []),
    ];

    const draftUpdatedAnalysis: SavedAnalysis = {
      ...activeAnalysis,
      status: updatedProjectStatus,
      requirements: nextRequirements,
      questions: nextQuestions,
      requirementHistory: nextHistory,
      updatedAt: now,
    };

    // Keep Project Brief synced with newly verified requirements
    const syncedStructuredBrief =
      buildStructuredBriefFromAnalysis(draftUpdatedAnalysis);

    onUpdateAnalysis({
      ...draftUpdatedAnalysis,
      structuredBrief: activeAnalysis.structuredBrief
        ? {
            ...activeAnalysis.structuredBrief,
            confirmedFeatures: syncedStructuredBrief.confirmedFeatures,
            deliverables: syncedStructuredBrief.deliverables,
            unresolvedDecisions: syncedStructuredBrief.unresolvedDecisions,
            clarificationQuestions:
              syncedStructuredBrief.clarificationQuestions,
          }
        : syncedStructuredBrief,
    });

    setClientResponse('');
    setReasonForChange('');
    setNewReqTitle('');
    setTargetRequirementId(reqId);
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 2600);
  };

  const handleRevertToPrevious = (entry: RequirementHistoryEntry) => {
    const now = new Date().toISOString();
    const targetReq = activeAnalysis.requirements.find(
      (r) => r.id === entry.requirementId
    );
    if (!targetReq) return;

    const revertEntry: RequirementHistoryEntry = {
      id: `hist-${Date.now()}`,
      requirementId: entry.requirementId,
      originalRequirementTitle: entry.originalRequirementTitle,
      originalDetailSnapshot: targetReq.detail,
      initialClassification: entry.initialClassification,
      previousClassification: targetReq.category,
      updatedClassification: entry.previousClassification,
      previousProjectStatus: activeAnalysis.status,
      updatedProjectStatus: entry.previousProjectStatus,
      clientResponse: `Reverted classification after reviewing decision from ${formatShortDate(entry.updatedAt)}.`,
      reasonForChange: `Restored previous classification (${requirementCategoryLabel(entry.previousClassification)}) for review.`,
      updatedDetail: entry.originalDetailSnapshot,
      updatedAt: now,
    };

    const nextRequirements = activeAnalysis.requirements.map((item) => {
      if (item.id !== entry.requirementId) return item;
      const isRestoringInitial =
        entry.previousClassification === entry.initialClassification;
      return {
        ...item,
        category: entry.previousClassification,
        detail: entry.originalDetailSnapshot,
        verificationSource: isRestoringInitial
          ? 'original_request'
          : item.verificationSource,
        clarificationResponse: isRestoringInitial
          ? undefined
          : item.clarificationResponse,
        clarifiedAt: isRestoringInitial ? undefined : item.clarifiedAt,
      };
    });

    const draftUpdatedAnalysis: SavedAnalysis = {
      ...activeAnalysis,
      status: entry.previousProjectStatus,
      requirements: nextRequirements,
      requirementHistory: [
        revertEntry,
        ...(activeAnalysis.requirementHistory ?? []),
      ],
      updatedAt: now,
    };

    const syncedStructuredBrief =
      buildStructuredBriefFromAnalysis(draftUpdatedAnalysis);

    onUpdateAnalysis({
      ...draftUpdatedAnalysis,
      structuredBrief: activeAnalysis.structuredBrief
        ? {
            ...activeAnalysis.structuredBrief,
            confirmedFeatures: syncedStructuredBrief.confirmedFeatures,
            deliverables: syncedStructuredBrief.deliverables,
            unresolvedDecisions: syncedStructuredBrief.unresolvedDecisions,
            clarificationQuestions:
              syncedStructuredBrief.clarificationQuestions,
          }
        : syncedStructuredBrief,
    });
  };

  const rawHistory = activeAnalysis.requirementHistory ?? [];
  const timelineEntries =
    sortOrder === 'newest' ? [...rawHistory] : [...rawHistory].reverse();

  const originalSpecifiedCount = activeAnalysis.requirements.filter(
    (r) =>
      r.category === 'confirmed' &&
      r.verificationSource !== 'client_clarification'
  ).length;
  const laterClarifiedCount = activeAnalysis.requirements.filter(
    (r) =>
      r.category === 'confirmed' &&
      r.verificationSource === 'client_clarification'
  ).length;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-8">
      {/* Header + Project Switcher */}
      <div className="ws-page-card rounded-2xl px-6 sm:px-8 py-6 flex flex-col lg:flex-row lg:items-end justify-between gap-5 relative overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-20 -right-16 w-64 h-64 rounded-full opacity-25 blur-3xl"
          style={{ background: '#29336E' }}
        />
        <div className="relative">
          <span
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-[0.16em] mb-3"
            style={{
              background: 'rgba(41,51,110,0.1)',
              color: '#29336E',
              border: '1px solid rgba(41,51,110,0.3)',
            }}
          >
            <History className="w-3 h-3" />
            Verification Audit
          </span>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#18211F]">
            Requirement History &amp; Continuous Verification
          </h1>
          <p className="mt-1.5 text-sm text-[#18211F]/70">
            Record client clarification responses, update requirement status,
            and review every historical change without altering the original
            request.
          </p>
        </div>

        <div className="relative flex flex-wrap items-center gap-2.5">
          <div>
            <label htmlFor="history-project-select" className="sr-only">
              Select project
            </label>
            <select
              id="history-project-select"
              value={activeAnalysis.id}
              onChange={(e) => setActiveProjectId(e.target.value)}
              className="rounded-xl border px-3.5 py-2.5 text-xs font-semibold focus:outline-none focus:ring-2 cursor-pointer"
              style={{
                background: 'linear-gradient(135deg,#29336E,#3A4A8F)',
                color: '#F5F3E9',
                borderColor: 'rgba(185,167,245,0.4)',
              }}
            >
              {sortedAnalyses.map((proj) => (
                <option key={proj.id} value={proj.id} className="text-[#18211F]">
                  {proj.projectName} ({proj.projectCategory})
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={() => onOpenAnalysis(activeAnalysis.id)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-bold text-[#29336E] bg-[#E9E7F7] hover:bg-[#DCD8F2] border border-[#29336E]/20 rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>Analysis Results</span>
          </button>

          <button
            type="button"
            onClick={() => onOpenQuestions(activeAnalysis.id)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-bold text-[#29336E] bg-[#E9E7F7] hover:bg-[#DCD8F2] border border-[#29336E]/20 rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ListChecks className="w-3.5 h-3.5" />
            <span>Questions</span>
          </button>

          <button
            type="button"
            onClick={() => onOpenBrief(activeAnalysis.id)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-bold text-white rounded-xl transition-all whitespace-nowrap shrink-0 cursor-pointer hover:brightness-110"
            style={{
              background:
                'linear-gradient(120deg, #29336E 0%, #3A4A8F 55%, #F07870 145%)',
            }}
          >
            <FileText className="w-3.5 h-3.5 text-[#F5E9D8]" />
            <span>Project Brief</span>
          </button>
        </div>
      </div>

      {/* Main Split Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Column: Add Client Clarification Form */}
        <div className="lg:col-span-5 ws-page-card rounded-2xl p-6 space-y-5 shadow-[0_18px_44px_-30px_rgba(41,51,110,0.45)]">
          <div>
            <h2 className="text-base font-bold text-[#18211F]">
              Log Client Clarification
            </h2>
            <p className="mt-1 text-xs text-[#18211F]/65 leading-relaxed">
              Update a requirement that needs clarification or was not provided using a
              client response. The original request stays untouched.
            </p>
          </div>

          <form
            onSubmit={handleRecordClarification}
            noValidate
            className="space-y-4"
          >
            {formError && (
              <div
                role="alert"
                className="rounded-lg border border-[#F06435]/30 bg-[#F06435]/8 px-3.5 py-2.5 text-xs font-medium text-[#B8431D]"
              >
                {formError}
              </div>
            )}

            {savedToast && (
              <div
                role="status"
                className="rounded-lg border border-[#2F7864]/30 bg-[#2F7864]/8 px-3.5 py-2.5 text-xs font-semibold text-[#2F7864] flex items-center gap-2"
              >
                <Check className="w-4 h-4 shrink-0" />
                <span>
                  Requirement updated, history recorded, and brief synced.
                </span>
              </div>
            )}

            <div>
              <label
                htmlFor="clarify-requirement-select"
                className="block text-xs font-semibold text-[#18211F]/75 mb-1.5"
              >
                Requirement to Update
              </label>
              <select
                id="clarify-requirement-select"
                value={targetRequirementId}
                onChange={(e) => handleSelectRequirement(e.target.value)}
                className="ws-input w-full rounded-xl px-3.5 py-2.5 text-sm"
              >
                {activeAnalysis.requirements.map((req) => (
                  <option key={req.id} value={req.id}>
                    {req.title}
                  </option>
                ))}
                <option value="__new__">
                  + Log Newly Clarified Requirement
                </option>
              </select>
            </div>

            {targetRequirementId === '__new__' ? (
              <div>
                <label
                  htmlFor="new-clarified-req-title"
                  className="block text-xs font-semibold text-[#18211F]/75 mb-1.5"
                >
                  Requirement Name <span className="text-[#F06435]">*</span>
                </label>
                <input
                  id="new-clarified-req-title"
                  type="text"
                  value={newReqTitle}
                  onChange={(e) => setNewReqTitle(e.target.value)}
                  placeholder="e.g. Payment Provider"
                  className="ws-input w-full rounded-xl px-3.5 py-2.5 text-sm"
                />
              </div>
            ) : (
              selectedRequirement && (
                <div className="rounded-xl p-3.5 space-y-2" style={{ background: "rgba(41,51,110,0.06)", border: "1px solid rgba(41,51,110,0.18)" }}>
                  <div className="text-sm font-bold text-[#18211F]">
                    {selectedRequirement.title}
                  </div>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
                    <span className="text-[#18211F]/60">
                      Initial assessment:{' '}
                      <strong className="text-[#18211F]">
                        {assessmentDescription(
                          selectedRequirement.initialCategory ??
                            selectedRequirement.category
                        )}
                      </strong>
                    </span>
                    <span className="text-[#18211F]/60">
                      Current assessment:{' '}
                      <strong className="text-[#18211F]">
                        {assessmentDescription(selectedRequirement.category)}
                      </strong>
                    </span>
                  </div>
                  {selectedRequirement.evidenceQuote && (
                    <p className="text-xs font-mono text-[#2F7864]">
                      Original evidence: {selectedRequirement.evidenceQuote}
                    </p>
                  )}
                  <p className="text-xs text-[#18211F]/75 leading-relaxed">
                    {selectedRequirement.detail}
                  </p>
                  {(selectedRequirement.whyUnclear ||
                    selectedRequirement.whatNeedsClarification ||
                    selectedRequirement.whyItMatters) && (
                    <p className="text-xs text-[#18211F]/65 leading-relaxed">
                      {selectedRequirement.whyUnclear ||
                        selectedRequirement.whatNeedsClarification ||
                        selectedRequirement.whyItMatters}
                    </p>
                  )}
                  {selectedRequirement.clarificationResponse && (
                    <p className="text-xs text-[#18211F]/75 leading-relaxed rounded-md bg-[#83C9EA]/15 border border-[#83C9EA]/50 px-2.5 py-1.5">
                      <span className="font-semibold">Client clarification: </span>
                      &ldquo;{selectedRequirement.clarificationResponse}&rdquo;
                    </p>
                  )}
                </div>
              )
            )}

            <div>
              <label
                htmlFor="client-clarification-response"
                className="block text-xs font-semibold text-[#18211F]/75 mb-1.5"
              >
                Client Clarification Response{' '}
                <span className="text-[#F06435]">*</span>
              </label>
              <textarea
                id="client-clarification-response"
                rows={3}
                value={clientResponse}
                onChange={(e) => setClientResponse(e.target.value)}
                placeholder='Example: "We want to use Razorpay."'
                className="ws-input w-full rounded-xl px-3.5 py-2.5 text-sm leading-relaxed"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="updated-classification-select"
                  className="block text-xs font-semibold text-[#18211F]/75 mb-1.5"
                >
                  Updated Assessment
                </label>
                <select
                  id="updated-classification-select"
                  value={updatedCategory}
                  onChange={(e) =>
                    setUpdatedCategory(e.target.value as RequirementCategory)
                  }
                  className="ws-input w-full rounded-xl px-3 py-2 text-sm font-medium"
                >
                  <option value="confirmed">
                    Details provided by the client
                  </option>
                  <option value="unclear">Additional details required</option>
                  <option value="missing">Awaiting client information</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="updated-project-status-select"
                  className="block text-xs font-semibold text-[#18211F]/75 mb-1.5"
                >
                  Project Status
                </label>
                <select
                  id="updated-project-status-select"
                  value={updatedProjectStatus}
                  onChange={(e) =>
                    setUpdatedProjectStatus(e.target.value as AnalysisStatus)
                  }
                  className="ws-input w-full rounded-xl px-3 py-2 text-sm font-medium"
                >
                  <option value="Draft">Draft</option>
                  <option value="Clarification Needed">
                    Clarification Needed
                  </option>
                  <option value="Brief Ready">Brief Ready</option>
                </select>
              </div>
            </div>

            <div>
              <label
                htmlFor="updated-requirement-detail"
                className="block text-xs font-semibold text-[#18211F]/75 mb-1.5"
              >
                Updated Requirement Description
              </label>
              <textarea
                id="updated-requirement-detail"
                rows={2}
                value={updatedDetail}
                onChange={(e) => setUpdatedDetail(e.target.value)}
                placeholder="Describe the clarified scope (e.g. Integrate Razorpay as the primary payment gateway)."
                className="ws-input w-full rounded-xl px-3.5 py-2.5 text-sm leading-relaxed"
              />
            </div>

            <div>
              <label
                htmlFor="reason-for-change"
                className="block text-xs font-semibold text-[#18211F]/75 mb-1.5"
              >
                What Changed &amp; Why
              </label>
              <input
                id="reason-for-change"
                type="text"
                value={reasonForChange}
                onChange={(e) => setReasonForChange(e.target.value)}
                placeholder="e.g. Client specified payment provider on follow-up call"
                className="ws-input w-full rounded-xl px-3.5 py-2.5 text-sm"
              />
            </div>

            <button
              type="submit"
              className="w-full py-3 px-4 text-sm font-bold text-white rounded-xl transition-all cursor-pointer hover:brightness-110" style={{ background: "linear-gradient(120deg, #29336E 0%, #3A4A8F 55%, #F07870 145%)" }}
            >
              Record Clarification &amp; Update Requirement
            </button>
          </form>
        </div>

        {/* Right Column: Provenance Summary + Chronological Timeline */}
        <div className="lg:col-span-7 space-y-6">
          {/* Preserved Original Client Request Box */}
          <div className="rounded-2xl p-6 space-y-3 border" style={{ background: "linear-gradient(135deg, rgba(131,201,234,0.18) 0%, rgba(185,167,245,0.15) 100%)", borderColor: "rgba(41,51,110,0.2)" }}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-[#17213D]">
                Original Client Request – Never Overwritten
              </h2>
              <div className="text-xs font-mono tabular-nums text-[#18211F]/65">
                <span className="text-[#18211F] font-semibold">
                  {originalSpecifiedCount}
                </span>{' '}
                from original ·{' '}
                <span className="text-[#2F7864] font-semibold">
                  {laterClarifiedCount}
                </span>{' '}
                from later clarifications
              </div>
            </div>

            <p className="rounded-xl bg-white/70 border border-[#83C9EA]/50 p-4 text-sm leading-relaxed text-[#18211F] whitespace-pre-wrap">
              {activeAnalysis.rawRequest || 'No original request recorded.'}
            </p>
          </div>

          {/* Chronological Timeline */}
          <div className="ws-page-card rounded-2xl p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b" style={{ borderColor: "var(--ws-border)" }}>
              <div>
                <h2 className="text-base font-bold text-[#18211F]">
                  Verification Timeline
                </h2>
                <p className="text-xs text-[#18211F]/60 mt-0.5">
                  Chronological audit log of requirement clarifications and state
                  transitions.
                </p>
              </div>

              {rawHistory.length > 1 && (
                <button
                  type="button"
                  onClick={() =>
                    setSortOrder((prev) =>
                      prev === 'newest' ? 'oldest' : 'newest'
                    )
                  }
                  className="px-3 py-1.5 text-xs font-semibold text-[#18211F]/75 bg-[#F7F5F0] hover:text-[#18211F] rounded-md transition-colors cursor-pointer"
                >
                  {sortOrder === 'newest' ? 'Newest First' : 'Oldest First'}
                </button>
              )}
            </div>

            {timelineEntries.length === 0 ? (
              <div className="py-12 text-center space-y-2">
                <p className="text-sm font-semibold text-[#18211F]">
                  No clarification updates recorded for {activeAnalysis.projectName} yet.
                </p>
                <p className="text-xs text-[#18211F]/60 max-w-md mx-auto leading-relaxed">
                  Use the form on the left when the client replies to a question.
                  Each update preserves the initial classification, client
                  response, date, and previous state.
                </p>
              </div>
            ) : (
              <div className="relative pl-6 mt-6 space-y-6 before:content-[''] before:absolute before:left-[7px] before:top-2 before:bottom-2 before:w-px before:bg-[#29336E]/25">
                {timelineEntries.map((entry) => {
                  const isExpanded = Boolean(expandedSnapshots[entry.id]);

                  return (
                    <div key={entry.id} className="relative">
                      {/* Timeline Node */}
                      <span
                        aria-hidden="true"
                        className="absolute -left-6 top-1.5 w-3.5 h-3.5 rounded-full border-2" style={{ background: entry.updatedClassification === "confirmed" ? "#2F9B78" : entry.updatedClassification === "unclear" ? "#F07870" : "#E5B94F", borderColor: "#fff" }}
                      />

                      <div className="rounded-xl border p-5 space-y-3" style={{ background: "rgba(255,255,253,0.7)", borderColor: "rgba(41,51,110,0.15)" }}>
                        {/* Top Metadata Row */}
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-xs font-mono tabular-nums text-[#18211F]/60">
                            {formatDateTime(entry.updatedAt)}
                          </span>
                          <span className="text-xs text-[#18211F]/60">
                            Project status:{' '}
                            <strong className="text-[#18211F]">
                              {entry.previousProjectStatus}
                            </strong>{' '}
                            →{' '}
                            <strong className="text-[#18211F]">
                              {entry.updatedProjectStatus}
                            </strong>
                          </span>
                        </div>

                        {/* Requirement & Classification Transition */}
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <h3 className="text-base font-bold text-[#18211F]">
                            {entry.originalRequirementTitle}
                          </h3>

                          <div className="flex items-center gap-2 text-xs">
                            <CategoryLabel
                              category={entry.previousClassification}
                            />
                            <span
                              aria-hidden="true"
                              className="text-[#18211F]/40"
                            >
                              →
                            </span>
                            <CategoryLabel
                              category={entry.updatedClassification}
                            />
                          </div>
                        </div>

                        {/* Preserved Initial Classification Note */}
                        <div className="text-xs text-[#18211F]/65">
                          Initial classification at intake:{' '}
                          <span className="font-semibold capitalize text-[#18211F]">
                            {requirementCategoryLabel(entry.initialClassification)}
                          </span>{' '}
                          · Source: Specified via later client response
                        </div>

                        {/* Client Response Quote */}
                        <div className="rounded-xl bg-[#83C9EA]/15 border border-[#83C9EA]/50 p-3.5">
                          <div className="text-[11px] font-semibold text-[#2F7864] mb-1">
                            Client Clarification Response
                          </div>
                          <p className="text-sm text-[#18211F] leading-relaxed">
                            &ldquo;{entry.clientResponse}&rdquo;
                          </p>
                        </div>

                        {/* What Changed & Why */}
                        <p className="text-xs text-[#18211F]/75 leading-relaxed">
                          <strong className="text-[#18211F]">
                            What changed &amp; why:
                          </strong>{' '}
                          {entry.reasonForChange}
                        </p>

                        {/* Review Previous Decisions Controls */}
                        <div className="pt-2 flex flex-wrap items-center justify-between gap-3 border-t border-[#18211F]/10">
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedSnapshots((prev) => ({
                                ...prev,
                                [entry.id]: !prev[entry.id],
                              }))
                            }
                            className="inline-flex items-center gap-1 text-xs font-semibold text-[#18211F]/75 hover:text-[#18211F] cursor-pointer"
                          >
                            {isExpanded ? (
                              <>
                                <ChevronUp className="w-3.5 h-3.5" />
                                <span>Hide Previous State Snapshot</span>
                              </>
                            ) : (
                              <>
                                <ChevronDown className="w-3.5 h-3.5" />
                                <span>Review Previous Decision</span>
                              </>
                            )}
                          </button>

                          <button
                            type="button"
                            onClick={() => handleRevertToPrevious(entry)}
                            className="inline-flex items-center gap-1 text-xs font-medium text-[#18211F]/65 hover:text-[#D64F22] transition-colors cursor-pointer"
                          >
                            <RotateCcw className="w-3 h-3" />
                            <span>
                              Restore {requirementCategoryLabel(entry.previousClassification)} status
                            </span>
                          </button>
                        </div>

                        {isExpanded && (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                            <div className="rounded-lg bg-white border border-[#18211F]/10 p-3">
                              <div className="text-[11px] font-semibold text-[#18211F]/55 mb-1">
                                Previous State ({requirementCategoryLabel(entry.previousClassification)})
                              </div>
                              <p className="text-xs text-[#18211F]/75 leading-relaxed">
                                {entry.originalDetailSnapshot}
                              </p>
                            </div>
                            <div className="rounded-lg bg-white border border-[#2F7864]/25 p-3">
                              <div className="text-[11px] font-semibold text-[#2F7864] mb-1">
                                Updated State ({requirementCategoryLabel(entry.updatedClassification)})
                              </div>
                              <p className="text-xs text-[#18211F]/85 leading-relaxed">
                                {entry.updatedDetail}
                              </p>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

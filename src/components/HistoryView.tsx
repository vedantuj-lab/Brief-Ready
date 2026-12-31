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
        <span>Confirmed</span>
      </span>
    );
  }
  if (category === 'unclear') {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#D64F22]">
        <HelpCircle className="w-3.5 h-3.5 shrink-0" />
        <span>Unclear</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#8A6510]">
      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
      <span>Missing</span>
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
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-6">
        <div className="pb-6 border-b border-[#18211F]/10">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#18211F]">
            Requirement History &amp; Continuous Verification
          </h1>
          <p className="mt-1 text-sm text-[#18211F]/70">
            Update requirements after client clarifications while preserving
            every original statement and previous state.
          </p>
        </div>

        <div className="bg-white rounded-xl border border-[#18211F]/10 px-6 py-16 text-center">
          <div className="w-11 h-11 rounded-xl bg-[#F7F5F0] border border-[#18211F]/10 flex items-center justify-center mx-auto mb-4 text-[#18211F]/70">
            <History className="w-5 h-5" />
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
            className="mt-6 inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#F06435] hover:bg-[#DC5629] rounded-lg transition-colors cursor-pointer"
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
        `Updated from ${previousClassification} to ${updatedCategory} following client clarification.`,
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

    // Mark matching clarification question as answered if updated to Confirmed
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
      reasonForChange: `Restored previous classification (${entry.previousClassification}) for review.`,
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

  const originalConfirmedCount = activeAnalysis.requirements.filter(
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
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5 pb-6 border-b border-[#18211F]/10">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#18211F]">
            Requirement History &amp; Continuous Verification
          </h1>
          <p className="mt-1.5 text-sm text-[#18211F]/70">
            Record client clarification responses, update requirement status,
            and review every historical change without altering the original
            request.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div>
            <label htmlFor="history-project-select" className="sr-only">
              Select project
            </label>
            <select
              id="history-project-select"
              value={activeAnalysis.id}
              onChange={(e) => setActiveProjectId(e.target.value)}
              className="rounded-lg border border-[#18211F]/15 bg-white px-3.5 py-2 text-xs font-semibold text-[#18211F] focus:outline-none focus:ring-2 focus:ring-[#F06435] cursor-pointer"
            >
              {sortedAnalyses.map((proj) => (
                <option key={proj.id} value={proj.id}>
                  {proj.projectName} ({proj.projectCategory})
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={() => onOpenAnalysis(activeAnalysis.id)}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#18211F] bg-white hover:bg-[#18211F]/5 border border-[#18211F]/15 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>Analysis Results</span>
          </button>

          <button
            type="button"
            onClick={() => onOpenQuestions(activeAnalysis.id)}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#18211F] bg-white hover:bg-[#18211F]/5 border border-[#18211F]/15 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ListChecks className="w-3.5 h-3.5" />
            <span>Questions</span>
          </button>

          <button
            type="button"
            onClick={() => onOpenBrief(activeAnalysis.id)}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-[#18211F] hover:bg-[#24312E] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <FileText className="w-3.5 h-3.5 text-[#F06435]" />
            <span>Project Brief</span>
          </button>
        </div>
      </div>

      {/* Main Split Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Column: Add Client Clarification Form */}
        <div className="lg:col-span-5 bg-white rounded-xl border border-[#18211F]/12 p-6 space-y-5">
          <div>
            <h2 className="text-base font-bold text-[#18211F]">
              Log Client Clarification
            </h2>
            <p className="mt-1 text-xs text-[#18211F]/65 leading-relaxed">
              Update an unclear or missing requirement using a confirmed client
              response. The original request stays untouched.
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
                className="w-full rounded-lg border border-[#18211F]/15 bg-[#FAF9F6] px-3 py-2.5 text-sm text-[#18211F] focus:outline-none focus:ring-2 focus:ring-[#F06435] focus:bg-white"
              >
                {activeAnalysis.requirements.map((req) => (
                  <option key={req.id} value={req.id}>
                    [{req.category.toUpperCase()}] {req.title}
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
                  className="w-full rounded-lg border border-[#18211F]/15 bg-[#FAF9F6] px-3.5 py-2.5 text-sm text-[#18211F] focus:outline-none focus:ring-2 focus:ring-[#F06435] focus:bg-white"
                />
              </div>
            ) : (
              selectedRequirement && (
                <div className="rounded-lg bg-[#FAF9F6] border border-[#18211F]/10 p-3.5 space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="text-[#18211F]/60">
                      Initial classification:{' '}
                      <strong className="text-[#18211F] capitalize">
                        {selectedRequirement.initialCategory ??
                          selectedRequirement.category}
                      </strong>
                    </span>
                    <span className="text-[#18211F]/60">
                      Current:{' '}
                      <strong className="text-[#18211F] capitalize">
                        {selectedRequirement.category}
                      </strong>
                    </span>
                  </div>
                  <p className="text-xs text-[#18211F]/75 leading-relaxed">
                    {selectedRequirement.detail}
                  </p>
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
                className="w-full rounded-lg border border-[#18211F]/15 bg-[#FAF9F6] px-3.5 py-2.5 text-sm text-[#18211F] leading-relaxed placeholder:text-[#18211F]/40 focus:outline-none focus:ring-2 focus:ring-[#F06435] focus:bg-white"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="updated-classification-select"
                  className="block text-xs font-semibold text-[#18211F]/75 mb-1.5"
                >
                  Updated Classification
                </label>
                <select
                  id="updated-classification-select"
                  value={updatedCategory}
                  onChange={(e) =>
                    setUpdatedCategory(e.target.value as RequirementCategory)
                  }
                  className="w-full rounded-lg border border-[#18211F]/15 bg-[#FAF9F6] px-3 py-2 text-sm font-medium text-[#18211F] focus:outline-none focus:ring-2 focus:ring-[#F06435] focus:bg-white"
                >
                  <option value="confirmed">Confirmed</option>
                  <option value="unclear">Unclear</option>
                  <option value="missing">Missing</option>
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
                  className="w-full rounded-lg border border-[#18211F]/15 bg-[#FAF9F6] px-3 py-2 text-sm font-medium text-[#18211F] focus:outline-none focus:ring-2 focus:ring-[#F06435] focus:bg-white"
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
                className="w-full rounded-lg border border-[#18211F]/15 bg-[#FAF9F6] px-3.5 py-2.5 text-sm text-[#18211F] leading-relaxed placeholder:text-[#18211F]/40 focus:outline-none focus:ring-2 focus:ring-[#F06435] focus:bg-white"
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
                placeholder="e.g. Client confirmed payment provider on follow-up call"
                className="w-full rounded-lg border border-[#18211F]/15 bg-[#FAF9F6] px-3.5 py-2.5 text-sm text-[#18211F] placeholder:text-[#18211F]/40 focus:outline-none focus:ring-2 focus:ring-[#F06435] focus:bg-white"
              />
            </div>

            <button
              type="submit"
              className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-[#F06435] hover:bg-[#DC5629] rounded-lg transition-colors cursor-pointer"
            >
              Record Clarification &amp; Update Requirement
            </button>
          </form>
        </div>

        {/* Right Column: Provenance Summary + Chronological Timeline */}
        <div className="lg:col-span-7 space-y-6">
          {/* Preserved Original Client Request Box */}
          <div className="bg-white rounded-xl border border-[#18211F]/12 p-6 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-[#18211F]">
                Original Client Request (Never Overwritten)
              </h2>
              <div className="text-xs font-mono tabular-nums text-[#18211F]/65">
                <span className="text-[#18211F] font-semibold">
                  {originalConfirmedCount}
                </span>{' '}
                from original ·{' '}
                <span className="text-[#2F7864] font-semibold">
                  {laterClarifiedCount}
                </span>{' '}
                from later clarifications
              </div>
            </div>

            <p className="rounded-lg bg-[#FAF9F6] border border-[#18211F]/10 p-4 text-sm leading-relaxed text-[#18211F] whitespace-pre-wrap">
              {activeAnalysis.rawRequest || 'No original request recorded.'}
            </p>
          </div>

          {/* Chronological Timeline */}
          <div className="bg-white rounded-xl border border-[#18211F]/12 p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#18211F]/10">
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
              <div className="relative pl-6 mt-6 space-y-6 before:content-[''] before:absolute before:left-[7px] before:top-2 before:bottom-2 before:w-px before:bg-[#18211F]/15">
                {timelineEntries.map((entry) => {
                  const isExpanded = Boolean(expandedSnapshots[entry.id]);

                  return (
                    <div key={entry.id} className="relative">
                      {/* Timeline Node */}
                      <span
                        aria-hidden="true"
                        className="absolute -left-6 top-1.5 w-3.5 h-3.5 rounded-full bg-white border-2 border-[#2F7864]"
                      />

                      <div className="rounded-xl border border-[#18211F]/10 bg-[#FAF9F6]/65 p-5 space-y-3">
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
                            {entry.initialClassification}
                          </span>{' '}
                          · Source: Confirmed via later client response
                        </div>

                        {/* Client Response Quote */}
                        <div className="rounded-lg bg-white border border-[#18211F]/10 p-3.5">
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
                              Restore {entry.previousClassification} status
                            </span>
                          </button>
                        </div>

                        {isExpanded && (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                            <div className="rounded-lg bg-white border border-[#18211F]/10 p-3">
                              <div className="text-[11px] font-semibold text-[#18211F]/55 mb-1">
                                Previous State ({entry.previousClassification})
                              </div>
                              <p className="text-xs text-[#18211F]/75 leading-relaxed">
                                {entry.originalDetailSnapshot}
                              </p>
                            </div>
                            <div className="rounded-lg bg-white border border-[#2F7864]/25 p-3">
                              <div className="text-[11px] font-semibold text-[#2F7864] mb-1">
                                Updated State ({entry.updatedClassification})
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

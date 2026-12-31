import React, { useState, useRef, useEffect } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  FileText,
  HelpCircle,
  Loader2,
  Save,
} from 'lucide-react';
import { PROJECT_CATEGORIES } from '../types/brief';
import type { ProjectCategory, SavedAnalysis } from '../types/brief';
import { analyzeProjectRequirements } from '../services/analysisApi';

export interface AnalysisDraftInput {
  projectName: string;
  projectCategory: ProjectCategory;
  originalRequest: string;
  optionalContext?: string;
}

interface NewAnalysisViewProps {
  defaultCategory?: ProjectCategory;
  initialDraft?: AnalysisDraftInput;
  onAnalysisCompleted: (saved: SavedAnalysis) => void;
  onSaveDraft: (draft: SavedAnalysis) => void;
  onOpenExampleWalkthrough: () => void;
  onViewDashboard: () => void;
}

interface FieldErrors {
  projectName?: string;
  originalRequest?: string;
}

export const NewAnalysisView: React.FC<NewAnalysisViewProps> = ({
  defaultCategory = 'Website Development',
  initialDraft,
  onAnalysisCompleted,
  onSaveDraft,
  onOpenExampleWalkthrough,
  onViewDashboard,
}) => {
  const [projectName, setProjectName] = useState(
    initialDraft?.projectName ?? ''
  );
  const [projectCategory, setProjectCategory] = useState<ProjectCategory>(
    initialDraft?.projectCategory ?? defaultCategory
  );
  const [originalRequest, setOriginalRequest] = useState(
    initialDraft?.originalRequest ?? ''
  );
  const [optionalContext, setOptionalContext] = useState(
    initialDraft?.optionalContext ?? ''
  );

  useEffect(() => {
    if (initialDraft) {
      setProjectName(initialDraft.projectName);
      setProjectCategory(initialDraft.projectCategory);
      setOriginalRequest(initialDraft.originalRequest);
      setOptionalContext(initialDraft.optionalContext ?? '');
      setErrors({});
      setApiNotice(null);
    }
  }, [initialDraft]);

  const [errors, setErrors] = useState<FieldErrors>({});
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const submissionLockRef = useRef(false);

  const [apiNotice, setApiNotice] = useState<{
    type: 'endpoint_unavailable' | 'server_error' | 'network_error';
    message: string;
  } | null>(null);

  const [draftSavedId, setDraftSavedId] = useState<string | null>(null);

  const wordCount = originalRequest.trim()
    ? originalRequest.trim().split(/\s+/).length
    : 0;
  const charCount = originalRequest.length;

  const validateInputs = (): boolean => {
    const nextErrors: FieldErrors = {};

    if (!projectName.trim()) {
      nextErrors.projectName =
        'Enter a project name so you can identify this analysis later.';
    }

    if (!originalRequest.trim()) {
      nextErrors.originalRequest =
        "Paste the client's original request before running analysis.";
    } else if (originalRequest.trim().length < 10) {
      nextErrors.originalRequest =
        'Provide a bit more detail from the client request (at least 10 characters).';
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleAnalyseSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (submissionLockRef.current || isAnalyzing) {
      return;
    }

    setApiNotice(null);

    if (!validateInputs()) {
      return;
    }

    submissionLockRef.current = true;
    setIsAnalyzing(true);

    try {
      const outcome = await analyzeProjectRequirements({
        projectName: projectName.trim(),
        projectCategory,
        originalRequest, // Preserved verbatim without mutation
        optionalContext: optionalContext.trim() || undefined,
      });

      if (outcome.ok) {
        const now = new Date().toISOString();
        const hasOpenItems = outcome.data.requirements.some(
          (item) => item.category === 'unclear' || item.category === 'missing'
        );
        const saved: SavedAnalysis = {
          id: `analysis-${Date.now()}`,
          projectName: projectName.trim(),
          projectCategory,
          status: hasOpenItems ? 'Clarification Needed' : 'Brief Ready',
          rawRequest: originalRequest,
          optionalContext: optionalContext.trim() || undefined,
          analysisSummary: outcome.data.analysisSummary,
          requirements: outcome.data.requirements,
          ambiguousStatements: outcome.data.ambiguousStatements,
          questions: outcome.data.questions,
          brief: outcome.data.brief,
          structuredBrief: outcome.data.structuredBrief,
          createdAt: now,
          updatedAt: now,
        };
        onAnalysisCompleted(saved);
      } else {
        setApiNotice({
          type: outcome.reason,
          message: outcome.message,
        });
      }
    } finally {
      submissionLockRef.current = false;
      setIsAnalyzing(false);
    }
  };

  const handleSaveAsDraft = () => {
    if (!validateInputs()) {
      return;
    }

    const now = new Date().toISOString();
    const id = draftSavedId ?? `draft-${Date.now()}`;
    const draftRecord: SavedAnalysis = {
      id,
      projectName: projectName.trim(),
      projectCategory,
      status: 'Draft',
      rawRequest: originalRequest, // Preserved verbatim
      optionalContext: optionalContext.trim() || undefined,
      requirements: [],
      ambiguousStatements: [],
      questions: [],
      brief: {
        projectTitle: projectName.trim(),
        summary: optionalContext.trim()
          ? `Original request preserved for analysis.\n\nContext: ${optionalContext.trim()}`
          : 'Original client request preserved and awaiting requirement analysis.',
        confirmedScope: '',
        openDecisions: '',
        timelineAndConstraints: '',
        nextSteps: 'Run requirement analysis once connected to the backend API.',
      },
      createdAt: now,
      updatedAt: now,
    };

    setDraftSavedId(id);
    onSaveDraft(draftRecord);
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-8">
      {/* Page Heading */}
      <div className="pb-6 border-b border-[#18211F]/10 max-w-3xl">
        <h1 className="text-2xl sm:text-4xl font-bold tracking-tight text-[#18211F] text-balance">
          Let&apos;s understand your project.
        </h1>
        <p className="mt-2.5 text-sm sm:text-base text-[#18211F]/75 leading-relaxed">
          Paste the client&apos;s original message. BriefReady will identify confirmed
          requirements, unclear statements and missing decisions.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left / Primary Intake Form */}
        <form
          onSubmit={handleAnalyseSubmit}
          noValidate
          className="lg:col-span-8 bg-white rounded-xl border border-[#18211F]/12 shadow-[0_2px_6px_rgba(24,33,31,0.03)] p-6 sm:p-8 space-y-6"
        >
          {/* Row 1: Project Name & Category */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label
                htmlFor="new-project-name"
                className="block text-sm font-semibold text-[#18211F] mb-2"
              >
                Project Name <span className="text-[#F06435]">*</span>
              </label>
              <input
                id="new-project-name"
                type="text"
                disabled={isAnalyzing}
                value={projectName}
                onChange={(e) => {
                  setProjectName(e.target.value);
                  if (errors.projectName) {
                    setErrors((prev) => ({ ...prev, projectName: undefined }));
                  }
                  if (draftSavedId) setDraftSavedId(null);
                }}
                aria-invalid={Boolean(errors.projectName)}
                aria-describedby={
                  errors.projectName ? 'project-name-error' : undefined
                }
                placeholder="e.g. Northbound E-commerce Rebuild"
                className={`w-full rounded-lg border bg-[#FAF9F6] px-3.5 py-2.5 text-sm text-[#18211F] placeholder:text-[#18211F]/40 focus:outline-none focus:ring-2 focus:bg-white transition-colors disabled:opacity-60 ${
                  errors.projectName
                    ? 'border-[#D64F22] focus:ring-[#D64F22]'
                    : 'border-[#18211F]/15 focus:ring-[#F06435]'
                }`}
              />
              {errors.projectName && (
                <p
                  id="project-name-error"
                  role="alert"
                  className="mt-1.5 text-xs font-medium text-[#D64F22]"
                >
                  {errors.projectName}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="new-project-category"
                className="block text-sm font-semibold text-[#18211F] mb-2"
              >
                Project Category
              </label>
              <select
                id="new-project-category"
                disabled={isAnalyzing}
                value={projectCategory}
                onChange={(e) => {
                  setProjectCategory(e.target.value as ProjectCategory);
                  if (draftSavedId) setDraftSavedId(null);
                }}
                className="w-full rounded-lg border border-[#18211F]/15 bg-[#FAF9F6] px-3.5 py-2.5 text-sm text-[#18211F] focus:outline-none focus:ring-2 focus:ring-[#F06435] focus:bg-white transition-colors disabled:opacity-60"
              >
                {PROJECT_CATEGORIES.map((category) => (
                  <option key={category} value={category}>
                    {category}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Row 2: Original Client Request */}
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
              <label
                htmlFor="original-client-request"
                className="block text-sm font-semibold text-[#18211F]"
              >
                Original Client Request <span className="text-[#F06435]">*</span>
              </label>
              <span className="text-xs font-mono text-[#18211F]/50 tabular-nums">
                {wordCount} {wordCount === 1 ? 'word' : 'words'} · {charCount}{' '}
                chars
              </span>
            </div>

            <textarea
              id="original-client-request"
              rows={8}
              disabled={isAnalyzing}
              value={originalRequest}
              onChange={(e) => {
                setOriginalRequest(e.target.value);
                if (errors.originalRequest) {
                  setErrors((prev) => ({
                    ...prev,
                    originalRequest: undefined,
                  }));
                }
                if (draftSavedId) setDraftSavedId(null);
              }}
              aria-invalid={Boolean(errors.originalRequest)}
              aria-describedby={
                errors.originalRequest
                  ? 'client-request-error'
                  : 'client-request-help'
              }
              placeholder="Example: Build a modern e-commerce website with payment options, customer login and an admin dashboard. Make it fast and deliver it ASAP."
              className={`w-full rounded-lg border bg-[#FAF9F6] px-4 py-3.5 text-sm text-[#18211F] leading-relaxed placeholder:text-[#18211F]/40 focus:outline-none focus:ring-2 focus:bg-white transition-colors disabled:opacity-60 ${
                errors.originalRequest
                  ? 'border-[#D64F22] focus:ring-[#D64F22]'
                  : 'border-[#18211F]/15 focus:ring-[#F06435]'
              }`}
            />

            {errors.originalRequest ? (
              <p
                id="client-request-error"
                role="alert"
                className="mt-1.5 text-xs font-medium text-[#D64F22]"
              >
                {errors.originalRequest}
              </p>
            ) : (
              <p
                id="client-request-help"
                className="mt-1.5 text-xs text-[#18211F]/55"
              >
                Your original message is preserved verbatim so extracted findings can
                trace directly back to the client&apos;s words.
              </p>
            )}
          </div>

          {/* Row 3: Optional Project Context */}
          <div>
            <label
              htmlFor="optional-project-context"
              className="block text-sm font-semibold text-[#18211F] mb-2"
            >
              Optional Project Context
            </label>
            <textarea
              id="optional-project-context"
              rows={3}
              disabled={isAnalyzing}
              value={optionalContext}
              onChange={(e) => {
                setOptionalContext(e.target.value);
                if (draftSavedId) setDraftSavedId(null);
              }}
              placeholder="Add any background details from discovery calls, target audience, existing systems, or budget boundaries..."
              className="w-full rounded-lg border border-[#18211F]/15 bg-[#FAF9F6] px-4 py-3 text-sm text-[#18211F] leading-relaxed placeholder:text-[#18211F]/40 focus:outline-none focus:ring-2 focus:ring-[#F06435] focus:bg-white transition-colors disabled:opacity-60"
            />
          </div>

          {/* Analysis Error / Service Notice */}
          {apiNotice && (
            <div
              role="alert"
              className="rounded-lg border border-[#D64F22]/30 bg-[#F7F5F0] p-4 sm:p-5 space-y-3"
            >
              <div className="flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 text-[#F06435] mt-0.5 shrink-0" />
                <div className="space-y-1">
                  <div className="text-sm font-bold text-[#18211F]">
                    {apiNotice.type === 'endpoint_unavailable'
                      ? 'Analysis Service Unavailable'
                      : 'Unable to Complete Analysis'}
                  </div>
                  <p className="text-xs sm:text-sm text-[#18211F]/75 leading-relaxed">
                    {apiNotice.message}
                  </p>
                </div>
              </div>

              <div className="pl-6 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={handleSaveAsDraft}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#F7F5F0] bg-[#18211F] hover:bg-[#24312E] rounded-lg transition-colors cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>
                    {draftSavedId
                      ? 'Draft Saved to My Projects'
                      : 'Save Original Request as Draft'}
                  </span>
                </button>

                {draftSavedId && (
                  <button
                    type="button"
                    onClick={onViewDashboard}
                    className="text-xs font-semibold text-[#2F7864] hover:underline cursor-pointer"
                  >
                    View in Dashboard
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Submit Row */}
          <div className="pt-4 border-t border-[#18211F]/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="text-xs text-[#18211F]/60">
              {isAnalyzing
                ? 'Running 6-stage requirement analysis and evidence verification...'
                : 'You can edit your request anytime before or after submission.'}
            </div>

            <button
              type="submit"
              disabled={isAnalyzing}
              className="inline-flex items-center justify-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-[#F06435] hover:bg-[#DC5629] disabled:opacity-70 disabled:cursor-not-allowed rounded-lg transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#18211F]"
            >
              {isAnalyzing ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Analysing Requirements...</span>
                </>
              ) : (
                <>
                  <span>Analyse Requirements</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </div>
        </form>

        {/* Right / Contextual Guidance Panel */}
        <aside className="lg:col-span-4 space-y-5">
          <div className="bg-white rounded-xl border border-[#18211F]/12 p-6 space-y-4">
            <h2 className="text-sm font-bold text-[#18211F]">
              What BriefReady Evaluates
            </h2>
            <div className="divide-y divide-[#18211F]/10">
              <div className="py-3 first:pt-0">
                <div className="flex items-center gap-2 text-xs font-bold text-[#2F7864]">
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                  <span>Confirmed Requirements</span>
                </div>
                <p className="mt-1 text-xs text-[#18211F]/70 leading-relaxed pl-5">
                  Explicitly named deliverables and user capabilities anchored to
                  the client&apos;s exact phrasing.
                </p>
              </div>

              <div className="py-3">
                <div className="flex items-center gap-2 text-xs font-bold text-[#D64F22]">
                  <HelpCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>Unclear Statements</span>
                </div>
                <p className="mt-1 text-xs text-[#18211F]/70 leading-relaxed pl-5">
                  Subjective terms like &ldquo;modern&rdquo;, &ldquo;fast&rdquo;, or
                  &ldquo;ASAP&rdquo; that require concrete acceptance criteria.
                </p>
              </div>

              <div className="py-3 last:pb-0">
                <div className="flex items-center gap-2 text-xs font-bold text-[#18211F]">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>Missing Decisions</span>
                </div>
                <p className="mt-1 text-xs text-[#18211F]/70 leading-relaxed pl-5">
                  Absent technical, commercial, or schedule details needed before
                  development starts.
                </p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-[#18211F]/12 p-6 space-y-3">
            <div className="flex items-center gap-2 text-sm font-bold text-[#18211F]">
              <FileText className="w-4 h-4 text-[#2F7864] shrink-0" />
              <span>See Reference Output</span>
            </div>
            <p className="text-xs text-[#18211F]/70 leading-relaxed">
              Want to inspect how BriefReady structures a finished requirement review
              and editable project brief?
            </p>
            <button
              type="button"
              onClick={onOpenExampleWalkthrough}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#F06435] hover:underline cursor-pointer"
            >
              <span>Open Example Breakdown</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
};

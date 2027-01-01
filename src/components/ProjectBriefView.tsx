import React, { useState, useEffect } from 'react';
import {
  ArrowLeft,
  Check,
  CheckSquare,
  Copy,
  History,
  Printer,
  RefreshCw,
  Save,
} from 'lucide-react';
import {
  buildStructuredBriefFromAnalysis,
  formatBriefAsMarkdown,
  formatChecklistAsMarkdown,
} from '../data/briefBuilder';
import { formatShortDate } from '../data/storage';
import type {
  AnalysisStatus,
  SavedAnalysis,
  StructuredProjectBrief,
} from '../types/brief';

interface ProjectBriefViewProps {
  analysis?: SavedAnalysis;
  onUpdateAnalysis: (updated: SavedAnalysis) => void;
  onBackToAnalysis: (analysisId: string) => void;
  onOpenHistoryPage: (analysisId: string) => void;
  onStartNewAnalysis: () => void;
}

interface BriefSectionConfig {
  key: keyof StructuredProjectBrief;
  number: string;
  label: string;
  helper: string;
  rows: number;
  tone?: 'confirmed' | 'unresolved' | 'neutral';
}

const BRIEF_SECTIONS: BriefSectionConfig[] = [
  {
    key: 'projectOverview',
    number: '01',
    label: 'Project Overview',
    helper: 'Project identity, category, and high-level context.',
    rows: 4,
    tone: 'neutral',
  },
  {
    key: 'projectObjectives',
    number: '02',
    label: 'Project Objectives',
    helper: 'Business or user goals specified by the client.',
    rows: 3,
    tone: 'neutral',
  },
  {
    key: 'confirmedFeatures',
    number: '03',
    label: 'Specified Features',
    helper: 'Only features explicitly stated in the client request.',
    rows: 5,
    tone: 'confirmed',
  },
  {
    key: 'deliverables',
    number: '04',
    label: 'Deliverables',
    helper: 'Verified tangible outputs included in scope.',
    rows: 4,
    tone: 'confirmed',
  },
  {
    key: 'projectConstraints',
    number: '05',
    label: 'Project Constraints',
    helper:
      'Specified deadlines, budgets, or technical constraints ("To be specified" if unstated).',
    rows: 3,
    tone: 'neutral',
  },
  {
    key: 'clientResponsibilities',
    number: '06',
    label: 'Client Responsibilities',
    helper:
      'Specified assets, approvals, or content owned by the client ("To be specified" if unstated).',
    rows: 3,
    tone: 'neutral',
  },
  {
    key: 'developerResponsibilities',
    number: '07',
    label: 'Developer Responsibilities',
    helper:
      'Specified implementation and delivery responsibilities ("To be specified" if unstated).',
    rows: 3,
    tone: 'neutral',
  },
  {
    key: 'unresolvedDecisions',
    number: '08',
    label: 'Unresolved Decisions',
    helper: 'Statements needing clarification and decisions not provided, pending client sign-off.',
    rows: 4,
    tone: 'unresolved',
  },
  {
    key: 'clarificationQuestions',
    number: '09',
    label: 'Clarification Questions',
    helper: 'Questions prepared for client review before kickoff.',
    rows: 4,
    tone: 'unresolved',
  },
  {
    key: 'acceptanceCriteria',
    number: '10',
    label: 'Acceptance Criteria',
    helper:
      'Populated only when explicitly supported by the client request; otherwise "To be specified".',
    rows: 3,
    tone: 'neutral',
  },
];

const STATUS_OPTIONS: AnalysisStatus[] = [
  'Draft',
  'Clarification Needed',
  'Brief Ready',
];

export const ProjectBriefView: React.FC<ProjectBriefViewProps> = ({
  analysis,
  onUpdateAnalysis,
  onBackToAnalysis,
  onOpenHistoryPage,
  onStartNewAnalysis,
}) => {
  const [briefFields, setBriefFields] = useState<StructuredProjectBrief>(() =>
    analysis
      ? analysis.structuredBrief ?? buildStructuredBriefFromAnalysis(analysis)
      : {
          projectOverview: 'To be specified',
          projectObjectives: 'To be specified',
          confirmedFeatures: 'To be specified',
          deliverables: 'To be specified',
          projectConstraints: 'To be specified',
          clientResponsibilities: 'To be specified',
          developerResponsibilities: 'To be specified',
          unresolvedDecisions: 'To be specified',
          clarificationQuestions: 'To be specified',
          acceptanceCriteria: 'To be specified',
        }
  );
  const [status, setStatus] = useState<AnalysisStatus>(
    analysis?.status ?? 'Draft'
  );
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [savedFeedback, setSavedFeedback] = useState(false);
  const [copiedBrief, setCopiedBrief] = useState(false);
  const [copiedChecklist, setCopiedChecklist] = useState(false);
  const [copiedSectionKey, setCopiedSectionKey] = useState<string | null>(null);

  useEffect(() => {
    if (analysis) {
      setBriefFields(
        analysis.structuredBrief ?? buildStructuredBriefFromAnalysis(analysis)
      );
      setStatus(analysis.status);
      setHasUnsavedChanges(false);
    }
  }, [analysis]);

  if (!analysis) {
    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="bg-white rounded-xl border border-[#18243A]/12 p-8 sm:p-10 text-center space-y-4">
          <h1 className="text-2xl sm:text-3xl font-bold text-[#18243A]">
            Your Project Brief
          </h1>
          <p className="text-sm text-[#18243A]/70 max-w-md mx-auto leading-relaxed">
            No project analysis is currently selected. Run a requirement analysis
            or open a saved project from My Projects to assemble its brief.
          </p>
          <button
            type="button"
            onClick={onStartNewAnalysis}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-[#18243A] bg-gradient-to-r from-[#9BD7B5] to-[#F5F0E6] hover:brightness-110 rounded-lg transition-colors cursor-pointer"
          >
            <span>Start New Analysis</span>
          </button>
        </div>
      </div>
    );
  }

  const handleFieldChange = (
    key: keyof StructuredProjectBrief,
    value: string
  ) => {
    setBriefFields((prev) => ({ ...prev, [key]: value }));
    setHasUnsavedChanges(true);
    setSavedFeedback(false);
  };

  const handleSaveBrief = () => {
    onUpdateAnalysis({
      ...analysis,
      status,
      structuredBrief: briefFields,
      brief: {
        ...analysis.brief,
        projectTitle: analysis.projectName,
        summary: briefFields.projectOverview,
        confirmedScope: briefFields.confirmedFeatures,
        openDecisions: briefFields.unresolvedDecisions,
        timelineAndConstraints: briefFields.projectConstraints,
      },
      updatedAt: new Date().toISOString(),
    });
    setHasUnsavedChanges(false);
    setSavedFeedback(true);
    setTimeout(() => setSavedFeedback(false), 2400);
  };

  const handleRegenerateFromSpecified = () => {
    const regenerated = buildStructuredBriefFromAnalysis(analysis);
    setBriefFields(regenerated);
    setHasUnsavedChanges(true);
    setSavedFeedback(false);
  };

  const handleCopyBrief = async () => {
    const md = formatBriefAsMarkdown(analysis, briefFields);
    try {
      await navigator.clipboard.writeText(md);
      setCopiedBrief(true);
      setTimeout(() => setCopiedBrief(false), 2200);
    } catch {
      setCopiedBrief(false);
    }
  };

  const handleCopyChecklist = async () => {
    const md = formatChecklistAsMarkdown(analysis, briefFields);
    try {
      await navigator.clipboard.writeText(md);
      setCopiedChecklist(true);
      setTimeout(() => setCopiedChecklist(false), 2200);
    } catch {
      setCopiedChecklist(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const handleCopySection = async (
    key: keyof StructuredProjectBrief,
    label: string
  ) => {
    const content = briefFields[key] || 'To be specified';
    try {
      await navigator.clipboard.writeText(`## ${label}\n${content}`);
      setCopiedSectionKey(key);
      setTimeout(() => setCopiedSectionKey(null), 1800);
    } catch {
      setCopiedSectionKey(null);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-6">
      {/* Action Header (hidden when printing) */}
      <div className="no-print rounded-2xl overflow-hidden shadow-[0_18px_40px_-18px_rgba(36,74,135,0.5)]">
        <div
          className="px-6 py-7 sm:px-8"
          style={{
            backgroundImage:
              'linear-gradient(120deg, #18243A 0%, #244A87 55%, #9BD7B5 155%)',
          }}
        >
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5">
            <div className="text-white">
              <button
                type="button"
                onClick={() => onBackToAnalysis(analysis.id)}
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
                Your Project Brief
              </h1>
              <p className="mt-2 max-w-xl text-sm sm:text-base text-[#E9E4D2]/85">
                Everything specified, organised in one place.
              </p>
            </div>

            {/* Documentation Toolbar */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => onOpenHistoryPage(analysis.id)}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-white bg-white/10 hover:bg-white/20 border border-white/25 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer backdrop-blur-sm"
              >
                <History className="w-3.5 h-3.5" />
                <span>Verification History</span>
              </button>

              <button
                type="button"
                onClick={handleRegenerateFromSpecified}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-white bg-white/10 hover:bg-white/20 border border-white/25 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer backdrop-blur-sm"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Sync from Specified</span>
              </button>

              <button
                type="button"
                onClick={handleCopyChecklist}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-white/10 hover:bg-white/20 border border-white/25 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer backdrop-blur-sm"
              >
                {copiedChecklist ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-[#9BD7B5]" />
                    <span>Checklist Copied</span>
                  </>
                ) : (
                  <>
                    <CheckSquare className="w-3.5 h-3.5" />
                    <span>Copy Checklist</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleCopyBrief}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-white/10 hover:bg-white/20 border border-white/25 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer backdrop-blur-sm"
              >
                {copiedBrief ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-[#9BD7B5]" />
                    <span>Brief Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy Brief</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handlePrint}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-white/10 hover:bg-white/20 border border-white/25 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer backdrop-blur-sm"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print / PDF</span>
              </button>

              <button
                type="button"
                onClick={handleSaveBrief}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-[#18243A] bg-gradient-to-r from-[#9BD7B5] to-[#F5F0E6] hover:brightness-110 rounded-lg transition-all whitespace-nowrap shrink-0 cursor-pointer shadow-[0_8px_20px_-8px_rgba(155,215,181,0.6)]"
              >
                {savedFeedback ? (
                  <>
                    <Check className="w-3.5 h-3.5" />
                    <span>Saved</span>
                  </>
                ) : (
                  <>
                    <Save className="w-3.5 h-3.5" />
                    <span>
                      {hasUnsavedChanges ? 'Save Changes*' : 'Save Changes'}
                    </span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Document Sheet */}
      <article className="print-sheet bg-white rounded-xl border border-[#18243A]/12 shadow-[0_2px_6px_rgba(24,33,31,0.03),0_18px_40px_-18px_rgba(24,33,31,0.08)] overflow-hidden">
        {/* Document Metadata Header */}
        <div className="px-6 py-5 sm:px-8 bg-[#FAF9F6] border-b border-[#18243A]/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="text-xs font-semibold text-[#1E7A55]">
              BriefReady Project Documentation
            </div>
            <h2 className="mt-1 text-xl font-bold text-[#18243A] tracking-tight">
              {analysis.projectName}
            </h2>
            <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[#18243A]/65">
              <span>{analysis.projectCategory}</span>
              <span aria-hidden="true">·</span>
              <span>
                Last saved{' '}
                <span className="font-mono tabular-nums">
                  {formatShortDate(analysis.updatedAt)}{' '}
                  {new Date(analysis.updatedAt).toLocaleTimeString('en-US', {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </span>
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <label
              htmlFor="brief-doc-status"
              className="text-xs font-semibold text-[#18243A]/60"
            >
              Document Status
            </label>
            <select
              id="brief-doc-status"
              value={status}
              onChange={(e) => {
                setStatus(e.target.value as AnalysisStatus);
                setHasUnsavedChanges(true);
                setSavedFeedback(false);
              }}
              className="rounded-lg border border-[#18243A]/15 bg-white px-3 py-1.5 text-xs font-semibold text-[#18243A] focus:outline-none focus:ring-2 focus:ring-[#244A87] cursor-pointer"
            >
              {STATUS_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>

          {analysis.briefApproval &&
            analysis.briefApproval.status !== 'awaiting-review' && (
              <div
                className={`rounded-lg border px-3 py-1.5 text-xs font-bold ${
                  analysis.briefApproval.status === 'approved'
                    ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                    : 'bg-amber-50 text-amber-900 border-amber-300'
                }`}
                title={
                  analysis.briefApproval.note
                    ? `Client note: ${analysis.briefApproval.note}`
                    : undefined
                }
              >
                {analysis.briefApproval.status === 'approved'
                  ? `Approved by client${
                      analysis.briefApproval.at
                        ? ` · ${formatShortDate(analysis.briefApproval.at)}`
                        : ''
                    }`
                  : `Client requested changes${
                      analysis.briefApproval.at
                        ? ` · ${formatShortDate(analysis.briefApproval.at)}`
                        : ''
                    }`}
              </div>
            )}
        </div>

        {/* Strict Specified-Only Rule Banner */}
        <div className="no-print px-6 py-3 sm:px-8 bg-[#1E7A55]/8 border-b border-[#18243A]/10 text-xs text-[#18243A]/75">
          <strong className="text-[#1E7A55]">Scope integrity rule:</strong>{' '}
          Specified sections reflect only explicitly specified requirements.
          Unverified or unstated details remain marked{' '}
          <span className="font-mono text-[#18243A]">To be specified</span>{' '}
          until agreed with the client.
        </div>

        {/* 10 Editable Brief Sections */}
        <div className="divide-y divide-[#18243A]/10">
          {BRIEF_SECTIONS.map((section) => {
            const labelColor =
              section.tone === 'confirmed'
                ? 'text-[#1E7A55]'
                : section.tone === 'unresolved'
                ? 'text-[#A85B32]'
                : 'text-[#18243A]';

            return (
              <div key={section.key} className="px-6 py-5 sm:px-8 space-y-2">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="space-y-0.5">
                    <label
                      htmlFor={`brief-section-${section.key}`}
                      className={`text-sm font-bold tracking-tight ${labelColor}`}
                    >
                      <span className="font-mono text-xs text-[#18243A]/45 mr-2 tabular-nums">
                        {section.number}.
                      </span>
                      {section.label}
                    </label>
                    <div className="no-print text-xs text-[#18243A]/55">
                      {section.helper}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      handleCopySection(section.key, section.label)
                    }
                    className="no-print self-start sm:self-center inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-[#18243A]/70 hover:text-[#18243A] bg-[#F1EDE2] hover:bg-[#18243A]/8 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {copiedSectionKey === section.key ? (
                      <>
                        <Check className="w-3 h-3 text-[#1E7A55]" />
                        <span className="text-[#1E7A55]">Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" />
                        <span>Copy section</span>
                      </>
                    )}
                  </button>
                </div>

                <textarea
                  id={`brief-section-${section.key}`}
                  rows={section.rows}
                  value={briefFields[section.key]}
                  onChange={(e) =>
                    handleFieldChange(section.key, e.target.value)
                  }
                  className="w-full rounded-lg border border-[#18243A]/12 bg-[#FAF9F6] px-3.5 py-2.5 text-sm text-[#18243A] leading-relaxed focus:outline-none focus:ring-2 focus:ring-[#244A87] focus:bg-white transition-colors"
                />
              </div>
            );
          })}
        </div>

        {/* Preserved Original Client Request Reference */}
        <div className="px-6 py-6 sm:px-8 bg-[#FAF9F6] border-t border-[#18243A]/10 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-xs font-bold text-[#18243A]/75">
              Original Client Request (Preserved Verbatim)
            </h3>
            <span className="text-[11px] text-[#18243A]/50">Read-only source</span>
          </div>
          <p className="text-sm leading-relaxed text-[#18243A]/85 whitespace-pre-wrap rounded-lg border border-[#18243A]/10 bg-white p-4">
            {analysis.rawRequest || 'No original client request recorded.'}
          </p>
        </div>
      </article>
    </div>
  );
};

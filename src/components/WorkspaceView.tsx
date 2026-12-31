import React, { useState, useEffect } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  FileText,
  HelpCircle,
  AlertCircle,
  Plus,
  RotateCcw,
  Save,
  Trash2,
} from 'lucide-react';
import { REFERENCE_EXAMPLES } from '../data/examples';
import { PROJECT_CATEGORIES } from '../types/brief';
import type {
  AnalysisStatus,
  ClarificationQuestion,
  EditableBrief,
  ProjectCategory,
  ReferenceExample,
  RequirementCategory,
  RequirementItem,
  SavedAnalysis,
} from '../types/brief';

interface WorkspaceViewProps {
  initialExampleId?: string;
  initialSavedAnalysis?: SavedAnalysis;
  defaultCategory?: ProjectCategory;
  onSaveAnalysis: (analysis: SavedAnalysis) => void;
  onViewDashboard: () => void;
}

const EMPTY_BRIEF: EditableBrief = {
  projectTitle: 'Untitled Project Brief',
  summary: '',
  confirmedScope: '',
  openDecisions: '',
  timelineAndConstraints: '',
  nextSteps: '',
};

const ANALYSIS_STATUSES: AnalysisStatus[] = [
  'Draft',
  'Clarification Needed',
  'Brief Ready',
];

export const WorkspaceView: React.FC<WorkspaceViewProps> = ({
  initialExampleId,
  initialSavedAnalysis,
  defaultCategory = 'Website Development',
  onSaveAnalysis,
  onViewDashboard,
}) => {
  const defaultExample =
    REFERENCE_EXAMPLES.find((ex) => ex.id === initialExampleId) ??
    REFERENCE_EXAMPLES[0];

  const [editingAnalysisId, setEditingAnalysisId] = useState<string | null>(
    initialSavedAnalysis?.id ?? null
  );
  const [selectedExampleId, setSelectedExampleId] = useState<string>(
    initialSavedAnalysis ? '' : defaultExample.id
  );
  const [isCustomDraft, setIsCustomDraft] = useState(
    Boolean(initialSavedAnalysis)
  );

  const [projectName, setProjectName] = useState(
    initialSavedAnalysis?.projectName ?? defaultExample.label
  );
  const [projectCategory, setProjectCategory] = useState<ProjectCategory>(
    initialSavedAnalysis?.projectCategory ??
      defaultExample.projectCategory ??
      defaultCategory
  );
  const [analysisStatus, setAnalysisStatus] = useState<AnalysisStatus>(
    initialSavedAnalysis?.status ?? 'Clarification Needed'
  );

  const [rawRequest, setRawRequest] = useState(
    initialSavedAnalysis?.rawRequest ?? defaultExample.rawRequest
  );
  const [requirements, setRequirements] = useState<RequirementItem[]>(
    initialSavedAnalysis?.requirements ?? defaultExample.requirements
  );
  const [ambiguousStatements, setAmbiguousStatements] = useState(
    initialSavedAnalysis?.ambiguousStatements ??
      defaultExample.ambiguousStatements
  );
  const [questions, setQuestions] = useState<ClarificationQuestion[]>(
    initialSavedAnalysis?.questions ?? defaultExample.questions
  );
  const [brief, setBrief] = useState<EditableBrief>(
    initialSavedAnalysis?.brief ?? defaultExample.brief
  );
  const [createdAt, setCreatedAt] = useState<string | null>(
    initialSavedAnalysis?.createdAt ?? null
  );

  const [activeTab, setActiveTab] = useState<
    'analysis' | 'questions' | 'brief'
  >('analysis');
  const [categoryFilter, setCategoryFilter] = useState<
    'all' | RequirementCategory
  >('all');

  // New item form state
  const [newTitle, setNewTitle] = useState('');
  const [newCategory, setNewCategory] = useState<RequirementCategory>('confirmed');
  const [newDetail, setNewDetail] = useState('');
  const [newEvidence, setNewEvidence] = useState('');

  // New question form state
  const [newQuestionText, setNewQuestionText] = useState('');
  const [newQuestionTarget, setNewQuestionTarget] =
    useState<RequirementCategory>('unclear');

  const [copiedBrief, setCopiedBrief] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  const loadExample = (example: ReferenceExample) => {
    setEditingAnalysisId(null);
    setCreatedAt(null);
    setSelectedExampleId(example.id);
    setIsCustomDraft(false);
    setProjectName(example.label);
    setProjectCategory(example.projectCategory ?? defaultCategory);
    setAnalysisStatus('Clarification Needed');
    setRawRequest(example.rawRequest);
    setRequirements(example.requirements.map((item) => ({ ...item })));
    setAmbiguousStatements(
      example.ambiguousStatements.map((amb) => ({ ...amb }))
    );
    setQuestions(example.questions.map((q) => ({ ...q })));
    setBrief({ ...example.brief });
    setCategoryFilter('all');
    setSavedNotice(false);
  };

  useEffect(() => {
    if (initialSavedAnalysis) {
      setEditingAnalysisId(initialSavedAnalysis.id);
      setCreatedAt(initialSavedAnalysis.createdAt);
      setSelectedExampleId('');
      setIsCustomDraft(true);
      setProjectName(initialSavedAnalysis.projectName);
      setProjectCategory(initialSavedAnalysis.projectCategory);
      setAnalysisStatus(initialSavedAnalysis.status);
      setRawRequest(initialSavedAnalysis.rawRequest);
      setRequirements(initialSavedAnalysis.requirements.map((r) => ({ ...r })));
      setAmbiguousStatements(
        initialSavedAnalysis.ambiguousStatements.map((a) => ({ ...a }))
      );
      setQuestions(initialSavedAnalysis.questions.map((q) => ({ ...q })));
      setBrief({ ...initialSavedAnalysis.brief });
      setCategoryFilter('all');
      return;
    }

    if (initialExampleId) {
      const found = REFERENCE_EXAMPLES.find((ex) => ex.id === initialExampleId);
      if (found) {
        loadExample(found);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialSavedAnalysis, initialExampleId]);

  const startBlankDraft = () => {
    setEditingAnalysisId(null);
    setCreatedAt(null);
    setSelectedExampleId('');
    setIsCustomDraft(true);
    setProjectName('Untitled Client Project');
    setProjectCategory(defaultCategory);
    setAnalysisStatus('Draft');
    setRawRequest('');
    setRequirements([]);
    setAmbiguousStatements([]);
    setQuestions([]);
    setBrief({ ...EMPTY_BRIEF });
    setCategoryFilter('all');
    setSavedNotice(false);
  };

  const handleSaveProject = () => {
    const now = new Date().toISOString();
    const id = editingAnalysisId ?? `brief-${Date.now()}`;
    const record: SavedAnalysis = {
      id,
      projectName: projectName.trim() || 'Untitled Client Project',
      projectCategory,
      status: analysisStatus,
      rawRequest,
      requirements,
      ambiguousStatements,
      questions,
      brief: {
        ...brief,
        projectTitle: brief.projectTitle || projectName.trim() || 'Project Brief',
      },
      createdAt: createdAt ?? now,
      updatedAt: now,
    };

    setEditingAnalysisId(id);
    setCreatedAt(record.createdAt);
    onSaveAnalysis(record);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2600);
  };

  const handleAddRequirement = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;

    const item: RequirementItem = {
      id: `req-${Date.now()}`,
      category: newCategory,
      title: newTitle.trim(),
      detail:
        newDetail.trim() || 'Added manually in the BriefReady workspace.',
      evidenceQuote: newEvidence.trim() ? `"${newEvidence.trim()}"` : undefined,
    };

    setRequirements((prev) => [item, ...prev]);
    setNewTitle('');
    setNewDetail('');
    setNewEvidence('');
  };

  const handleChangeCategory = (id: string, nextCategory: RequirementCategory) => {
    setRequirements((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, category: nextCategory } : item
      )
    );
  };

  const handleRemoveRequirement = (id: string) => {
    setRequirements((prev) => prev.filter((item) => item.id !== id));
  };

  const handleAddQuestion = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newQuestionText.trim()) return;

    const question: ClarificationQuestion = {
      id: `q-${Date.now()}`,
      question: newQuestionText.trim(),
      relatedTo:
        newQuestionTarget === 'missing'
          ? 'Missing Information'
          : newQuestionTarget === 'unclear'
          ? 'Unclear Requirement'
          : 'Scope Verification',
      targetCategory: newQuestionTarget,
      answered: false,
    };

    setQuestions((prev) => [...prev, question]);
    setNewQuestionText('');
  };

  const handleToggleQuestion = (id: string) => {
    setQuestions((prev) =>
      prev.map((q) => (q.id === id ? { ...q, answered: !q.answered } : q))
    );
  };

  const handleCopyBriefMarkdown = async () => {
    const markdown = [
      `# ${brief.projectTitle || 'Project Brief'}`,
      '',
      '## Summary',
      brief.summary || 'Not yet defined.',
      '',
      '## Confirmed Scope',
      brief.confirmedScope || 'None recorded.',
      '',
      '## Open Decisions & Unclear Requirements',
      brief.openDecisions || 'None recorded.',
      '',
      '## Timeline & Constraints',
      brief.timelineAndConstraints || 'Not specified.',
      '',
      '## Clarification Questions for Client',
      questions.length > 0
        ? questions.map((q, i) => `${i + 1}. ${q.question}`).join('\n')
        : 'No questions added.',
      '',
      '## Next Steps',
      brief.nextSteps || 'Review and confirm open items with stakeholders.',
    ].join('\n');

    try {
      await navigator.clipboard.writeText(markdown);
      setCopiedBrief(true);
      setTimeout(() => setCopiedBrief(false), 2000);
    } catch {
      setCopiedBrief(false);
    }
  };

  const confirmedCount = requirements.filter(
    (r) => r.category === 'confirmed'
  ).length;
  const unclearCount = requirements.filter(
    (r) => r.category === 'unclear'
  ).length;
  const missingCount = requirements.filter(
    (r) => r.category === 'missing'
  ).length;

  const visibleRequirements =
    categoryFilter === 'all'
      ? requirements
      : requirements.filter((r) => r.category === categoryFilter);

  return (
    <div className="py-8 sm:py-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        {/* Top Workspace Header */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-6 border-b border-[#18211F]/10">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#18211F]">
              {editingAnalysisId ? 'Edit Project Analysis' : 'New Requirement Analysis'}
            </h1>
            <p className="mt-1 text-sm text-[#18211F]/70">
              Structure raw client requests into Confirmed, Unclear, and Missing
              items, manage client questions, and save to My Projects.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {savedNotice && (
              <button
                type="button"
                onClick={onViewDashboard}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#2F7864] bg-[#2F7864]/10 rounded-lg cursor-pointer"
              >
                <Check className="w-3.5 h-3.5" />
                <span>Saved · View Dashboard</span>
              </button>
            )}
            <button
              type="button"
              onClick={startBlankDraft}
              className={`px-3.5 py-2 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                isCustomDraft && !editingAnalysisId
                  ? 'bg-[#18211F] text-white border-[#18211F]'
                  : 'bg-white text-[#18211F] border-[#18211F]/15 hover:bg-[#18211F]/5'
              }`}
            >
              New Blank Brief
            </button>
            <button
              type="button"
              onClick={() => loadExample(REFERENCE_EXAMPLES[0])}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#18211F]/80 bg-white border border-[#18211F]/15 hover:bg-[#18211F]/5 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Example</span>
            </button>
            <button
              type="button"
              onClick={handleSaveProject}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#F06435] hover:bg-[#DC5629] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{editingAnalysisId ? 'Save Changes' : 'Save Project'}</span>
            </button>
          </div>
        </div>

        {/* Project Record Metadata Bar */}
        <div className="bg-white rounded-xl border border-[#18211F]/12 p-4 sm:p-5 grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label
              htmlFor="workspace-project-name"
              className="block text-xs font-semibold text-[#18211F]/70 mb-1.5"
            >
              Project Name
            </label>
            <input
              id="workspace-project-name"
              type="text"
              value={projectName}
              onChange={(e) => setProjectName(e.target.value)}
              placeholder="e.g. Northbound Customer Portal"
              className="w-full rounded-lg border border-[#18211F]/15 bg-[#FAF9F6] px-3 py-2 text-sm font-medium text-[#18211F] focus:outline-none focus:ring-2 focus:ring-[#F06435] focus:bg-white"
            />
          </div>

          <div>
            <label
              htmlFor="workspace-project-category"
              className="block text-xs font-semibold text-[#18211F]/70 mb-1.5"
            >
              Project Category
            </label>
            <select
              id="workspace-project-category"
              value={projectCategory}
              onChange={(e) =>
                setProjectCategory(e.target.value as ProjectCategory)
              }
              className="w-full rounded-lg border border-[#18211F]/15 bg-[#FAF9F6] px-3 py-2 text-sm font-medium text-[#18211F] focus:outline-none focus:ring-2 focus:ring-[#F06435] focus:bg-white"
            >
              {PROJECT_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="workspace-analysis-status"
              className="block text-xs font-semibold text-[#18211F]/70 mb-1.5"
            >
              Analysis Status
            </label>
            <select
              id="workspace-analysis-status"
              value={analysisStatus}
              onChange={(e) =>
                setAnalysisStatus(e.target.value as AnalysisStatus)
              }
              className="w-full rounded-lg border border-[#18211F]/15 bg-[#FAF9F6] px-3 py-2 text-sm font-medium text-[#18211F] focus:outline-none focus:ring-2 focus:ring-[#F06435] focus:bg-white"
            >
              {ANALYSIS_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Foundation Transparency Banner */}
        <div className="bg-white rounded-xl border border-[#18211F]/12 px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="text-xs sm:text-sm text-[#18211F]/80 leading-relaxed">
            <span className="font-semibold text-[#18211F]">
              Application Foundation:
            </span>{' '}
            Reference walkthroughs demonstrate BriefReady&apos;s classification and
            brief workflow. Automated AI extraction is not connected in this preview—you
            can inspect examples or manually log and edit requirements below.
          </div>
          <div className="flex flex-wrap items-center gap-1.5 shrink-0">
            {REFERENCE_EXAMPLES.map((example) => {
              const active = !isCustomDraft && selectedExampleId === example.id;
              return (
                <button
                  key={example.id}
                  type="button"
                  onClick={() => loadExample(example)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-[#F06435] text-white'
                      : 'bg-[#F7F5F0] text-[#18211F]/75 hover:text-[#18211F]'
                  }`}
                >
                  {example.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Main Split Workspace */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Column: Client Request Input + Quick Log */}
          <div className="lg:col-span-5 space-y-6">
            <div className="bg-white rounded-xl border border-[#18211F]/12 p-5 sm:p-6">
              <div className="flex items-center justify-between gap-3 mb-3">
                <label
                  htmlFor="client-request-input"
                  className="text-sm font-bold text-[#18211F]"
                >
                  Client Project Request
                </label>
                <span className="text-xs font-mono text-[#18211F]/50 tabular-nums">
                  {rawRequest.trim()
                    ? `${rawRequest.trim().split(/\s+/).length} words`
                    : '0 words'}
                </span>
              </div>

              <textarea
                id="client-request-input"
                rows={6}
                value={rawRequest}
                onChange={(e) => setRawRequest(e.target.value)}
                placeholder="Paste a raw client email, chat message, or discovery summary here..."
                className="w-full rounded-lg border border-[#18211F]/15 bg-[#FAF9F6] px-3.5 py-3 text-sm text-[#18211F] leading-relaxed placeholder:text-[#18211F]/40 focus:outline-none focus:ring-2 focus:ring-[#F06435] focus:bg-white transition-colors"
              />

              <div className="mt-4 pt-4 border-t border-[#18211F]/10 grid grid-cols-3 gap-3 text-center">
                <div className="py-2 px-2 rounded-lg bg-[#2F7864]/8">
                  <div className="text-lg font-bold text-[#2F7864] tabular-nums">
                    {confirmedCount}
                  </div>
                  <div className="text-[11px] font-semibold text-[#2F7864]">
                    Confirmed
                  </div>
                </div>
                <div className="py-2 px-2 rounded-lg bg-[#F06435]/10">
                  <div className="text-lg font-bold text-[#D64F22] tabular-nums">
                    {unclearCount}
                  </div>
                  <div className="text-[11px] font-semibold text-[#D64F22]">
                    Unclear
                  </div>
                </div>
                <div className="py-2 px-2 rounded-lg bg-[#18211F]/6">
                  <div className="text-lg font-bold text-[#18211F] tabular-nums">
                    {missingCount}
                  </div>
                  <div className="text-[11px] font-semibold text-[#18211F]/75">
                    Missing
                  </div>
                </div>
              </div>
            </div>

            {/* Ambiguous Statements Panel */}
            <div className="bg-white rounded-xl border border-[#18211F]/12 p-5 sm:p-6">
              <div className="flex items-center justify-between gap-2 mb-3">
                <h2 className="text-sm font-bold text-[#18211F]">
                  Ambiguous Statements
                </h2>
                <span className="text-xs font-mono text-[#18211F]/50 tabular-nums">
                  {ambiguousStatements.length} flagged
                </span>
              </div>

              {ambiguousStatements.length === 0 ? (
                <p className="text-xs text-[#18211F]/60 leading-relaxed">
                  No ambiguous phrases recorded for this draft yet. Load a reference
                  example above to inspect how subjective words are flagged.
                </p>
              ) : (
                <div className="divide-y divide-[#18211F]/10">
                  {ambiguousStatements.map((amb) => (
                    <div key={amb.id} className="py-3.5 first:pt-1 last:pb-0">
                      <div className="text-xs font-mono font-semibold text-[#D64F22]">
                        {amb.phrase}
                      </div>
                      <p className="mt-1 text-xs text-[#18211F]/75 leading-relaxed">
                        {amb.reason}
                      </p>
                      <ul className="mt-2 space-y-1 text-xs text-[#18211F]/65">
                        {amb.interpretationOptions.map((opt) => (
                          <li key={opt}>· {opt}</li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Right Column: Tabbed Structured Output */}
          <div className="lg:col-span-7 bg-white rounded-xl border border-[#18211F]/12 overflow-hidden">
            {/* Workspace View Switcher */}
            <div className="px-5 py-3.5 border-b border-[#18211F]/10 bg-[#FAF9F6] flex flex-wrap items-center justify-between gap-3">
              <div
                role="tablist"
                aria-label="Workspace panels"
                className="inline-flex items-center gap-1 p-1 bg-[#18211F]/6 rounded-lg"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'analysis'}
                  onClick={() => setActiveTab('analysis')}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    activeTab === 'analysis'
                      ? 'bg-white text-[#18211F] shadow-xs'
                      : 'text-[#18211F]/65 hover:text-[#18211F]'
                  }`}
                >
                  Requirements ({requirements.length})
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'questions'}
                  onClick={() => setActiveTab('questions')}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    activeTab === 'questions'
                      ? 'bg-white text-[#18211F] shadow-xs'
                      : 'text-[#18211F]/65 hover:text-[#18211F]'
                  }`}
                >
                  Client Questions ({questions.length})
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'brief'}
                  onClick={() => setActiveTab('brief')}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    activeTab === 'brief'
                      ? 'bg-white text-[#18211F] shadow-xs'
                      : 'text-[#18211F]/65 hover:text-[#18211F]'
                  }`}
                >
                  Editable Brief
                </button>
              </div>

              {activeTab === 'brief' && (
                <button
                  type="button"
                  onClick={handleCopyBriefMarkdown}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#18211F] bg-white border border-[#18211F]/15 hover:bg-[#18211F]/5 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {copiedBrief ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-[#2F7864]" />
                      <span>Copied Markdown</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copy Brief</span>
                    </>
                  )}
                </button>
              )}
            </div>

            {/* Tab 1: Requirements & Classification */}
            {activeTab === 'analysis' && (
              <div className="p-5 sm:p-6 space-y-6">
                {/* Filter Bar */}
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="inline-flex items-center gap-1.5">
                    {(
                      [
                        { key: 'all', label: 'All' },
                        { key: 'confirmed', label: 'Confirmed' },
                        { key: 'unclear', label: 'Unclear' },
                        { key: 'missing', label: 'Missing' },
                      ] as const
                    ).map((filter) => (
                      <button
                        key={filter.key}
                        type="button"
                        onClick={() => setCategoryFilter(filter.key)}
                        className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          categoryFilter === filter.key
                            ? 'bg-[#18211F] text-white'
                            : 'bg-[#F7F5F0] text-[#18211F]/70 hover:text-[#18211F]'
                        }`}
                      >
                        {filter.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Add Requirement Form */}
                <form
                  onSubmit={handleAddRequirement}
                  className="p-4 rounded-lg bg-[#F7F5F0] border border-[#18211F]/10 space-y-3"
                >
                  <div className="text-xs font-semibold text-[#18211F]">
                    Add Requirement or Gap Finding
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    <input
                      type="text"
                      value={newTitle}
                      onChange={(e) => setNewTitle(e.target.value)}
                      placeholder="Requirement title (e.g. Deadline)"
                      className="sm:col-span-2 rounded-md border border-[#18211F]/15 bg-white px-3 py-2 text-xs text-[#18211F] focus:outline-none focus:ring-2 focus:ring-[#F06435]"
                    />
                    <select
                      value={newCategory}
                      onChange={(e) =>
                        setNewCategory(e.target.value as RequirementCategory)
                      }
                      aria-label="Requirement category"
                      className="rounded-md border border-[#18211F]/15 bg-white px-3 py-2 text-xs font-medium text-[#18211F] focus:outline-none focus:ring-2 focus:ring-[#F06435]"
                    >
                      <option value="confirmed">Confirmed</option>
                      <option value="unclear">Unclear</option>
                      <option value="missing">Missing</option>
                    </select>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <input
                      type="text"
                      value={newDetail}
                      onChange={(e) => setNewDetail(e.target.value)}
                      placeholder="Explanation or decision needed"
                      className="rounded-md border border-[#18211F]/15 bg-white px-3 py-2 text-xs text-[#18211F] focus:outline-none focus:ring-2 focus:ring-[#F06435]"
                    />
                    <input
                      type="text"
                      value={newEvidence}
                      onChange={(e) => setNewEvidence(e.target.value)}
                      placeholder="Evidence quote (optional)"
                      className="rounded-md border border-[#18211F]/15 bg-white px-3 py-2 text-xs text-[#18211F] focus:outline-none focus:ring-2 focus:ring-[#F06435]"
                    />
                  </div>
                  <div className="flex justify-end">
                    <button
                      type="submit"
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#18211F] hover:bg-[#24312E] rounded-md transition-colors cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add Finding</span>
                    </button>
                  </div>
                </form>

                {/* Requirements List */}
                {visibleRequirements.length === 0 ? (
                  <div className="py-10 text-center text-sm text-[#18211F]/60">
                    No findings in this category yet. Use the form above to add one.
                  </div>
                ) : (
                  <div className="divide-y divide-[#18211F]/10 border-t border-[#18211F]/10">
                    {visibleRequirements.map((item) => {
                      const isConfirmed = item.category === 'confirmed';
                      const isUnclear = item.category === 'unclear';
                      return (
                        <div key={item.id} className="py-4 space-y-2">
                          <div className="flex flex-wrap items-start justify-between gap-3">
                            <div className="flex items-center gap-2 min-w-0">
                              {isConfirmed && (
                                <CheckCircle2 className="w-4 h-4 text-[#2F7864] shrink-0" />
                              )}
                              {isUnclear && (
                                <HelpCircle className="w-4 h-4 text-[#F06435] shrink-0" />
                              )}
                              {!isConfirmed && !isUnclear && (
                                <AlertCircle className="w-4 h-4 text-[#18211F]/70 shrink-0" />
                              )}
                              <h3 className="text-sm font-bold text-[#18211F]">
                                {item.title}
                              </h3>
                            </div>

                            <div className="flex items-center gap-2 shrink-0">
                              <select
                                value={item.category}
                                onChange={(e) =>
                                  handleChangeCategory(
                                    item.id,
                                    e.target.value as RequirementCategory
                                  )
                                }
                                aria-label={`Classification for ${item.title}`}
                                className={`text-xs font-semibold rounded-md border px-2 py-1 focus:outline-none focus:ring-2 focus:ring-[#F06435] cursor-pointer ${
                                  isConfirmed
                                    ? 'text-[#2F7864] border-[#2F7864]/25 bg-[#2F7864]/6'
                                    : isUnclear
                                    ? 'text-[#D64F22] border-[#F06435]/25 bg-[#F06435]/8'
                                    : 'text-[#18211F] border-[#18211F]/20 bg-[#18211F]/5'
                                }`}
                              >
                                <option value="confirmed">Confirmed</option>
                                <option value="unclear">Unclear</option>
                                <option value="missing">Missing</option>
                              </select>
                              <button
                                type="button"
                                onClick={() => handleRemoveRequirement(item.id)}
                                aria-label={`Remove ${item.title}`}
                                className="p-1 text-[#18211F]/40 hover:text-[#D64F22] transition-colors cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>

                          <p className="text-xs leading-relaxed text-[#18211F]/75 pl-6">
                            {item.detail}
                          </p>

                          {item.evidenceQuote && (
                            <div className="text-[11px] font-mono text-[#18211F]/55 pl-6">
                              Evidence: {item.evidenceQuote}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* Tab 2: Clarification Questions */}
            {activeTab === 'questions' && (
              <div className="p-5 sm:p-6 space-y-6">
                <form
                  onSubmit={handleAddQuestion}
                  className="p-4 rounded-lg bg-[#F7F5F0] border border-[#18211F]/10 space-y-3"
                >
                  <div className="text-xs font-semibold text-[#18211F]">
                    Add Client Clarification Question
                  </div>
                  <div className="flex flex-col sm:flex-row gap-2.5">
                    <input
                      type="text"
                      value={newQuestionText}
                      onChange={(e) => setNewQuestionText(e.target.value)}
                      placeholder="Write a clear, non-technical question for the client..."
                      className="flex-1 rounded-md border border-[#18211F]/15 bg-white px-3 py-2 text-xs text-[#18211F] focus:outline-none focus:ring-2 focus:ring-[#F06435]"
                    />
                    <select
                      value={newQuestionTarget}
                      onChange={(e) =>
                        setNewQuestionTarget(
                          e.target.value as RequirementCategory
                        )
                      }
                      aria-label="Question category"
                      className="rounded-md border border-[#18211F]/15 bg-white px-3 py-2 text-xs font-medium text-[#18211F] focus:outline-none focus:ring-2 focus:ring-[#F06435]"
                    >
                      <option value="unclear">Clarify Unclear</option>
                      <option value="missing">Resolve Missing</option>
                      <option value="confirmed">Verify Scope</option>
                    </select>
                    <button
                      type="submit"
                      className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#18211F] hover:bg-[#24312E] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add Question</span>
                    </button>
                  </div>
                </form>

                {questions.length === 0 ? (
                  <div className="py-10 text-center text-sm text-[#18211F]/60">
                    No clarification questions added yet.
                  </div>
                ) : (
                  <div className="divide-y divide-[#18211F]/10 border-t border-[#18211F]/10">
                    {questions.map((q, index) => (
                      <div
                        key={q.id}
                        className="py-4 flex items-start justify-between gap-4"
                      >
                        <label className="flex items-start gap-3 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={Boolean(q.answered)}
                            onChange={() => handleToggleQuestion(q.id)}
                            className="mt-1 h-4 w-4 rounded border-[#18211F]/30 text-[#2F7864] focus:ring-[#F06435]"
                          />
                          <div>
                            <div
                              className={`text-sm font-medium leading-relaxed ${
                                q.answered
                                  ? 'line-through text-[#18211F]/45'
                                  : 'text-[#18211F]'
                              }`}
                            >
                              <span className="font-mono text-xs text-[#F06435] mr-2 tabular-nums">
                                Q{index + 1}.
                              </span>
                              {q.question}
                            </div>
                            <div className="mt-1 text-xs text-[#18211F]/55">
                              {q.relatedTo}
                            </div>
                          </div>
                        </label>

                        <span className="text-xs font-medium text-[#18211F]/55 whitespace-nowrap shrink-0">
                          {q.answered ? 'Resolved' : 'Open'}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Tab 3: Editable Project Brief */}
            {activeTab === 'brief' && (
              <div className="p-5 sm:p-6 space-y-5">
                <div className="flex items-center gap-2 text-xs text-[#18211F]/60">
                  <FileText className="w-4 h-4 text-[#2F7864]" />
                  <span>
                    Edit any section below, then copy the structured brief as Markdown.
                  </span>
                </div>

                <div className="space-y-4">
                  <div>
                    <label
                      htmlFor="brief-title"
                      className="block text-xs font-semibold text-[#18211F]/70 mb-1.5"
                    >
                      Project Brief Title
                    </label>
                    <input
                      id="brief-title"
                      type="text"
                      value={brief.projectTitle}
                      onChange={(e) =>
                        setBrief({ ...brief, projectTitle: e.target.value })
                      }
                      className="w-full rounded-lg border border-[#18211F]/15 bg-[#FAF9F6] px-3.5 py-2.5 text-sm font-semibold text-[#18211F] focus:outline-none focus:ring-2 focus:ring-[#F06435] focus:bg-white"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="brief-summary"
                      className="block text-xs font-semibold text-[#18211F]/70 mb-1.5"
                    >
                      Executive Summary
                    </label>
                    <textarea
                      id="brief-summary"
                      rows={3}
                      value={brief.summary}
                      onChange={(e) =>
                        setBrief({ ...brief, summary: e.target.value })
                      }
                      className="w-full rounded-lg border border-[#18211F]/15 bg-[#FAF9F6] px-3.5 py-2.5 text-sm text-[#18211F] leading-relaxed focus:outline-none focus:ring-2 focus:ring-[#F06435] focus:bg-white"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="brief-confirmed"
                      className="block text-xs font-semibold text-[#2F7864] mb-1.5"
                    >
                      Confirmed Scope
                    </label>
                    <textarea
                      id="brief-confirmed"
                      rows={3}
                      value={brief.confirmedScope}
                      onChange={(e) =>
                        setBrief({ ...brief, confirmedScope: e.target.value })
                      }
                      className="w-full rounded-lg border border-[#18211F]/15 bg-[#FAF9F6] px-3.5 py-2.5 text-sm text-[#18211F] leading-relaxed focus:outline-none focus:ring-2 focus:ring-[#F06435] focus:bg-white"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="brief-open"
                      className="block text-xs font-semibold text-[#D64F22] mb-1.5"
                    >
                      Open Decisions &amp; Ambiguities
                    </label>
                    <textarea
                      id="brief-open"
                      rows={3}
                      value={brief.openDecisions}
                      onChange={(e) =>
                        setBrief({ ...brief, openDecisions: e.target.value })
                      }
                      className="w-full rounded-lg border border-[#18211F]/15 bg-[#FAF9F6] px-3.5 py-2.5 text-sm text-[#18211F] leading-relaxed focus:outline-none focus:ring-2 focus:ring-[#F06435] focus:bg-white"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="brief-timeline"
                      className="block text-xs font-semibold text-[#18211F]/70 mb-1.5"
                    >
                      Timeline &amp; Constraints
                    </label>
                    <textarea
                      id="brief-timeline"
                      rows={2}
                      value={brief.timelineAndConstraints}
                      onChange={(e) =>
                        setBrief({
                          ...brief,
                          timelineAndConstraints: e.target.value,
                        })
                      }
                      className="w-full rounded-lg border border-[#18211F]/15 bg-[#FAF9F6] px-3.5 py-2.5 text-sm text-[#18211F] leading-relaxed focus:outline-none focus:ring-2 focus:ring-[#F06435] focus:bg-white"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="brief-next"
                      className="block text-xs font-semibold text-[#18211F]/70 mb-1.5"
                    >
                      Recommended Next Steps
                    </label>
                    <textarea
                      id="brief-next"
                      rows={2}
                      value={brief.nextSteps}
                      onChange={(e) =>
                        setBrief({ ...brief, nextSteps: e.target.value })
                      }
                      className="w-full rounded-lg border border-[#18211F]/15 bg-[#FAF9F6] px-3.5 py-2.5 text-sm text-[#18211F] leading-relaxed focus:outline-none focus:ring-2 focus:ring-[#F06435] focus:bg-white"
                    />
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

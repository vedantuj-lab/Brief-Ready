import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertCircle,
  ArrowRight,
  Bell,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Edit3,
  ExternalLink,
  FileText,
  Flag,
  FolderKanban,
  GitCompareArrows,
  HelpCircle,
  LayoutDashboard,
  LogOut,
  MessageCircleQuestion,
  Send,
  Sparkles,
} from 'lucide-react';
import { formatShortDate } from '../data/storage';
import { buildStructuredBriefFromAnalysis } from '../data/briefBuilder';
import { deriveClientNotifications } from '../utils/notifications';
import {
  clientVisibleDeployments,
  ENVIRONMENT_META,
} from '../utils/deployments';
import type { DeploymentLink } from '../types/brief';
import type {
  ActivityEventType,
  BriefApprovalStatus,
  ChangeRequest,
  ChangeRequestStatus,
  ClientReviewAction,
  ProjectActivityEvent,
  RequirementCategory,
  RequirementItem,
  SavedAnalysis,
} from '../types/brief';

interface ClientPortalViewProps {
  analyses: SavedAnalysis[];
  clientEmail: string;
  clientName?: string;
  ownerName?: string;
  organizationName?: string;
  onUpdateAnalysis: (updated: SavedAnalysis) => void;
  onLogout: () => void;
}

type PortalTab =
  | 'overview'
  | 'workspace'
  | 'clarifications'
  | 'brief'
  | 'notifications';

interface TabTheme {
  id: PortalTab;
  label: string;
  icon: React.ElementType;
  /** sidebar icon chip colors */
  iconBg: string;
  iconColor: string;
  /** header gradient */
  gradient: string;
  /** page accents */
  accent: string;
  accentSoft: string;
  chipBg: string;
  chipText: string;
}

const TABS: TabTheme[] = [
  {
    id: 'overview',
    label: 'Overview',
    icon: LayoutDashboard,
    iconBg: 'rgba(119,201,183,0.18)',
    iconColor: '#77C9B7',
    gradient: 'linear-gradient(120deg,#142B3B 0%,#176B87 55%,#20A99A 150%)',
    accent: '#176B87',
    accentSoft: 'rgba(23,107,135,0.1)',
    chipBg: 'rgba(23,107,135,0.12)',
    chipText: '#176B87',
  },
  {
    id: 'workspace',
    label: 'Project Workspace',
    icon: FolderKanban,
    iconBg: 'rgba(169,154,239,0.22)',
    iconColor: '#A99AEF',
    gradient: 'linear-gradient(120deg,#142B3B 0%,#2E4A66 55%,#A99AEF 150%)',
    accent: '#142B3B',
    accentSoft: 'rgba(20,43,59,0.1)',
    chipBg: 'rgba(169,154,239,0.3)',
    chipText: '#3A2E6E',
  },
  {
    id: 'clarifications',
    label: 'Clarifications',
    icon: MessageCircleQuestion,
    iconBg: 'rgba(201,182,228,0.2)',
    iconColor: '#E4D3F5',
    gradient: 'linear-gradient(120deg,#3A2E6E 0%,#6E4572 55%,#C8B6E2 150%)',
    accent: '#3A2E6E',
    accentSoft: 'rgba(94,53,82,0.1)',
    chipBg: 'rgba(201,182,228,0.3)',
    chipText: '#3A2E6E',
  },
  {
    id: 'brief',
    label: 'Project Brief',
    icon: FileText,
    iconBg: 'rgba(242,217,166,0.28)',
    iconColor: '#E8CB8B',
    gradient: 'linear-gradient(120deg,#142B3B 0%,#2855A6 55%,#B86B45 150%)',
    accent: '#2855A6',
    accentSoft: 'rgba(40,85,166,0.1)',
    chipBg: 'rgba(242,217,166,0.35)',
    chipText: '#5A4A1E',
  },
  {
    id: 'notifications',
    label: 'Notifications',
    icon: Bell,
    iconBg: 'rgba(244,119,91,0.2)',
    iconColor: '#F4775B',
    gradient: 'linear-gradient(120deg,#142B3B 0%,#A8503C 55%,#F4775B 150%)',
    accent: '#A8503C',
    accentSoft: 'rgba(168,80,60,0.1)',
    chipBg: 'rgba(244,119,91,0.28)',
    chipText: '#8A3B22',
  },
];

const CATEGORY_STYLES: Record<
  RequirementCategory,
  { label: string; bg: string; text: string; border: string }
> = {
  confirmed: {
    label: 'Specified',
    bg: 'rgba(46,150,110,0.14)',
    text: '#1E7A55',
    border: 'rgba(46,150,110,0.4)',
  },
  unclear: {
    label: 'Needs Clarification',
    bg: 'rgba(232,163,61,0.16)',
    text: '#8A5A12',
    border: 'rgba(232,163,61,0.5)',
  },
  missing: {
    label: 'Not Provided',
    bg: 'rgba(242,140,120,0.16)',
    text: '#A8503C',
    border: 'rgba(242,140,120,0.5)',
  },
};

const PRIORITY_STYLES: Record<
  string,
  { label: string; bg: string; text: string }
> = {
  critical: { label: 'Critical', bg: 'rgba(178,58,72,0.14)', text: '#A83A4E' },
  important: {
    label: 'Important',
    bg: 'rgba(232,163,61,0.18)',
    text: '#8A5A12',
  },
  optional: {
    label: 'Optional',
    bg: 'rgba(94,53,82,0.12)',
    text: '#5E3552',
  },
};

const REVIEW_ACTION_LABELS: Record<ClientReviewAction, string> = {
  confirm: 'Specified by client',
  'request-change': 'Change requested',
  'ask-clarification': 'Clarification requested',
};

/** Client-facing status wording — internal AnalysisStatus values are unchanged. */
function portalStatusLabel(status: SavedAnalysis['status']): string {
  switch (status) {
    case 'Clarification Needed':
      return 'Awaiting Client Clarification';
    case 'Brief Ready':
      return 'Brief Ready';
    default:
      return 'Draft';
  }
}

const ACTIVITY_LABELS: Record<ActivityEventType, string> = {
  'project-created': 'Project created',
  'analysis-completed': 'AI analysis completed',
  'project-shared': 'Project shared with you',
  'question-answered': 'Clarification answer submitted',
  'requirement-reviewed': 'Requirement reviewed by you',
  'brief-shared': 'Brief shared for review',
  'brief-approved': 'Brief approved',
  'brief-changes-requested': 'Changes requested on brief',
  'change-request-submitted': 'Change request submitted',
  'change-request-reviewed': 'Change request reviewed by owner',
  'deployment-updated': 'Deployment links updated',
  'link-issue-reported': 'Link issue reported',
};

function newEvent(
  analysis: SavedAnalysis,
  type: ActivityEventType,
  message: string,
  actor: ProjectActivityEvent['actor']
): ProjectActivityEvent {
  return {
    id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    type,
    message,
    at: new Date().toISOString(),
    actor,
  };
}

function briefStatusLabel(status?: BriefApprovalStatus): {
  label: string;
  classes: string;
} {
  switch (status) {
    case 'approved':
      return {
        label: 'Approved by Client',
        classes: 'bg-emerald-100 text-emerald-800 border-emerald-300',
      };
    case 'changes-requested':
      return {
        label: 'Changes Requested',
        classes: 'bg-amber-100 text-amber-900 border-amber-300',
      };
    default:
      return {
        label: 'Awaiting Client Review',
        classes: 'bg-sky-100 text-sky-900 border-sky-300',
      };
  }
}

export const ClientPortalView: React.FC<ClientPortalViewProps> = ({
  analyses,
  clientEmail,
  clientName,
  ownerName,
  organizationName,
  onUpdateAnalysis,
  onLogout,
}) => {
  const PROJECT_STORAGE_KEY = `br-client-project-${clientEmail}`;
  const [activeTab, setActiveTab] = useState<PortalTab>('overview');
  const [workspaceSub, setWorkspaceSub] = useState<
    'overview' | 'requirements' | 'changes'
  >('overview');
  const [briefSub, setBriefSub] = useState<'current' | 'versions'>('current');
  const [notifSub, setNotifSub] = useState<'updates' | 'activity'>('updates');
  const [selectedProjectId, setSelectedProjectIdState] = useState<
    string | null
  >(() => {
    try {
      return localStorage.getItem(PROJECT_STORAGE_KEY);
    } catch {
      return null;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  });

  /**
   * Maps legacy/internal navigation targets onto the five main sections.
   * Existing components still emit ids like 'project', 'review', 'changes',
   * 'versions' and 'activity' — they resolve to the consolidated sections.
   */
  const navigatePortal = (target: string) => {
    switch (target) {
      case 'project':
        setWorkspaceSub('overview');
        setActiveTab('workspace');
        break;
      case 'review':
        setWorkspaceSub('requirements');
        setActiveTab('workspace');
        break;
      case 'changes':
        setWorkspaceSub('changes');
        setActiveTab('workspace');
        break;
      case 'questions':
        setActiveTab('clarifications');
        break;
      case 'versions':
        setBriefSub('versions');
        setActiveTab('brief');
        break;
      case 'activity':
        setNotifSub('activity');
        setActiveTab('notifications');
        break;
      case 'brief':
        setBriefSub('current');
        setActiveTab('brief');
        break;
      case 'notifications':
        setNotifSub('updates');
        setActiveTab('notifications');
        break;
      default:
        setActiveTab('overview');
    }
  };

  // Client isolation: only projects explicitly shared with THIS client.
  const sharedProjects = useMemo(
    () =>
      analyses.filter(
        (a) =>
          a.sharedWithClient &&
          (a.sharedClientEmail ?? '').toLowerCase() ===
            clientEmail.toLowerCase()
      ),
    [analyses, clientEmail]
  );

  const activeProject =
    sharedProjects.find((p) => p.id === selectedProjectId) ??
    sharedProjects[0] ??
    null;

  /** Select a project: persist choice, reset section state, notify assistant. */
  const selectProject = (id: string) => {
    setSelectedProjectIdState(id);
    try {
      localStorage.setItem(PROJECT_STORAGE_KEY, id);
    } catch {
      /* storage unavailable */
    }
    setActiveTab('overview');
    setWorkspaceSub('overview');
    setBriefSub('current');
    setNotifSub('updates');
  };

  // Notify the global assistant whenever the active project changes
  // (covers initial mount with a persisted selection too).
  useEffect(() => {
    if (activeProject) {
      window.dispatchEvent(
        new CustomEvent('br-client-project-changed', {
          detail: activeProject.id,
        })
      );
    }
  }, [activeProject?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  // Keep the browser title in sync with the selected project.
  useEffect(() => {
    if (activeProject) {
      document.title = `${activeProject.projectName} — BriefReady Client Portal`;
    }
  }, [activeProject?.id, activeProject?.projectName]);

  // If the persisted selection is no longer shared with this client, fall
  // back safely to the first accessible project (or stay on empty state).
  useEffect(() => {
    if (
      sharedProjects.length > 0 &&
      selectedProjectId &&
      !sharedProjects.some((p) => p.id === selectedProjectId)
    ) {
      selectProject(sharedProjects[0].id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sharedProjects, selectedProjectId]);

  const theme = TABS.find((t) => t.id === activeTab) ?? TABS[0];

  const persist = (next: SavedAnalysis, event?: ProjectActivityEvent) => {
    onUpdateAnalysis({
      ...next,
      activityLog: event
        ? [...(next.activityLog ?? []), event]
        : next.activityLog,
      updatedAt: new Date().toISOString(),
    });
  };

  /* ---------- actions ---------- */

  const handleSubmitAnswer = (
    project: SavedAnalysis,
    questionId: string,
    answer: string
  ) => {
    const trimmed = answer.trim();
    if (!trimmed) return;
    const q = project.questions.find((item) => item.id === questionId);
    if (!q) return;
    const isEdit = Boolean(q.clientResponse);
    persist(
      {
        ...project,
        questions: project.questions.map((item) =>
          item.id === questionId
            ? {
                ...item,
                clientResponse: {
                  answer: trimmed,
                  submittedAt: new Date().toISOString(),
                  reviewedAt: q.clientResponse?.reviewedAt,
                },
              }
            : item
        ),
      },
      newEvent(
        project,
        'question-answered',
        `${isEdit ? 'Updated' : 'Submitted'} answer: "${q.question.slice(0, 80)}${q.question.length > 80 ? '…' : ''}"`,
        'client'
      )
    );
  };

  const handleRequirementReview = (
    project: SavedAnalysis,
    requirement: RequirementItem,
    action: ClientReviewAction,
    note: string
  ) => {
    const trimmedNote = note.trim();
    if (action === 'request-change' && !trimmedNote) return;
    const now = new Date().toISOString();
    const changeRequest: ChangeRequest | undefined =
      action === 'request-change'
        ? {
            id: `cr-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            projectId: project.id,
            requirementId: requirement.id,
            requirementTitle: requirement.title,
            explanation: trimmedNote,
            submittedAt: now,
            status: 'submitted',
            updatedAt: now,
          }
        : undefined;
    persist(
      {
        ...project,
        requirements: project.requirements.map((r) =>
          r.id === requirement.id
            ? {
                ...r,
                clientReview: {
                  action,
                  note: trimmedNote || undefined,
                  at: now,
                  by: clientEmail,
                },
              }
            : r
        ),
        changeRequests: changeRequest
          ? [...(project.changeRequests ?? []), changeRequest]
          : project.changeRequests,
      },
      newEvent(
        project,
        changeRequest ? 'change-request-submitted' : 'requirement-reviewed',
        changeRequest
          ? `Change request submitted: ${requirement.title}`
          : `${REVIEW_ACTION_LABELS[action]}: ${requirement.title}`,
        'client'
      )
    );
  };

  const handleReportLinkIssue = (
    project: SavedAnalysis,
    deploymentName: string,
    deploymentUrl: string,
    note: string
  ) => {
    const trimmed = note.trim();
    persist(
      { ...project },
      newEvent(
        project,
        'link-issue-reported',
        `Link issue reported for "${deploymentName}" (${deploymentUrl})${trimmed ? ` — ${trimmed}` : ''}`,
        'client'
      )
    );
  };

  const handleScopeChangeSubmit = (
    project: SavedAnalysis,
    requirementId: string,
    explanation: string
  ) => {
    const trimmed = explanation.trim();
    if (!trimmed) return;
    const requirement = project.requirements.find((r) => r.id === requirementId);
    if (!requirement) return;
    const now = new Date().toISOString();
    const changeRequest: ChangeRequest = {
      id: `cr-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      projectId: project.id,
      requirementId: requirement.id,
      requirementTitle: requirement.title,
      explanation: trimmed,
      submittedAt: now,
      status: 'submitted',
      updatedAt: now,
    };
    persist(
      {
        ...project,
        changeRequests: [...(project.changeRequests ?? []), changeRequest],
      },
      newEvent(
        project,
        'change-request-submitted',
        `Change request submitted: ${requirement.title}`,
        'client'
      )
    );
  };

  const handleBriefDecision = (
    project: SavedAnalysis,
    decision: 'approved' | 'changes-requested',
    note: string
  ) => {
    const trimmed = note.trim();
    if (decision === 'changes-requested' && !trimmed) return;
    const now = new Date().toISOString();
    persist(
      {
        ...project,
        briefApproval: {
          status: decision,
          by: clientEmail,
          at: now,
          note: trimmed || undefined,
        },
      },
      newEvent(
        project,
        decision === 'approved' ? 'brief-approved' : 'brief-changes-requested',
        decision === 'approved'
          ? 'Client approved the project brief.'
          : `Client requested brief changes: "${trimmed.slice(0, 90)}${trimmed.length > 90 ? '…' : ''}"`,
        'client'
      )
    );
  };

  /* ---------- render helpers ---------- */

  const card = 'rounded-2xl border bg-white/95 p-5 sm:p-6';
  const cardBorder = { borderColor: 'rgba(23,43,58,0.12)' } as const;

  /* ---------- empty state ---------- */

  if (sharedProjects.length === 0) {
    return (
      <div className="min-h-screen bg-[#F4EFE6]">
        <PortalSidebar
          theme={theme}
          activeTab={activeTab}
          onSelectTab={setActiveTab}
          clientEmail={clientEmail}
          clientName={clientName}
          sharedCount={0}
          onLogout={onLogout}
        />
        <main className="lg:pl-72">
          <div className="px-4 sm:px-8 py-10 max-w-3xl mx-auto">
            <div className={`${card} text-center`} style={cardBorder}>
              <div
                className="w-14 h-14 rounded-2xl flex items-center justify-center mx-auto mb-5"
                style={{ background: 'rgba(23,107,135,0.12)' }}
              >
                <Sparkles className="w-6 h-6" style={{ color: '#176B87' }} />
              </div>
              <h1 className="text-xl font-bold text-[#172B3A]">
                No projects shared yet
              </h1>
              <p className="mt-2 text-sm text-[#172B3A]/65 max-w-md mx-auto leading-relaxed">
                Projects shared by your workspace owner will appear here. Once
                a project is shared with your account, you can review
                requirements, answer clarification questions and approve
                project briefs.
              </p>
            </div>
          </div>
        </main>
      </div>
    );
  }

  if (!activeProject) return null;

  const specified = activeProject.requirements.filter(
    (r) => r.category === 'confirmed'
  );
  const unclear = activeProject.requirements.filter(
    (r) => r.category === 'unclear'
  );
  const missing = activeProject.requirements.filter(
    (r) => r.category === 'missing'
  );
  const openQuestions = activeProject.questions.filter(
    (q) => !q.clientResponse
  );
  const briefStatus = briefStatusLabel(activeProject.briefApproval?.status);

  return (
    <div className="min-h-screen bg-[#F4EFE6]">
      <PortalSidebar
        theme={theme}
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        clientEmail={clientEmail}
        clientName={clientName}
        sharedCount={openQuestions.length}
        onLogout={onLogout}
      />

      <main className="lg:pl-72">
        <div className="px-4 sm:px-8 py-8 sm:py-10 max-w-6xl mx-auto space-y-6">
          {/* Project selector — all shared projects, all viewports */}
          {sharedProjects.length > 0 && (
            <ProjectSelector
              projects={sharedProjects}
              selectedId={activeProject.id}
              onSelect={selectProject}
            />
          )}

          {/* Remount tab content on project switch so no stale form state leaks across projects */}
          <React.Fragment key={activeProject.id}>
          {activeTab === 'overview' && (
            <OverviewTab
              project={activeProject}
              theme={theme}
              clientName={clientName}
              confirmedCount={specified.length}
              unclearCount={unclear.length}
              missingCount={missing.length}
              openQuestionCount={openQuestions.length}
              briefStatus={briefStatus}
              ownerName={ownerName}
              organizationName={organizationName}
              onNavigate={navigatePortal}
              card={card}
              cardBorder={cardBorder}
            />
          )}

          {activeTab === 'workspace' && (
            <div className="space-y-5">
              <SubSectionNav
                items={[
                  { id: 'overview', label: 'Project Overview' },
                  { id: 'requirements', label: 'Requirements' },
                  { id: 'changes', label: 'Scope Changes' },
                ]}
                active={workspaceSub}
                onChange={(id) =>
                  setWorkspaceSub(id as typeof workspaceSub)
                }
                accent={theme.accent}
              />
              {workspaceSub === 'overview' && (
                <ProjectTab
                  project={activeProject}
                  theme={theme}
                  clientName={clientName}
                  ownerName={ownerName}
                  organizationName={organizationName}
                  onNavigate={navigatePortal}
                  onReportLinkIssue={(depName, depUrl, note) =>
                    handleReportLinkIssue(
                      activeProject,
                      depName,
                      depUrl,
                      note
                    )
                  }
                  card={card}
                  cardBorder={cardBorder}
                />
              )}
              {workspaceSub === 'requirements' && (
                <ReviewTab
                  project={activeProject}
                  theme={theme}
                  clientEmail={clientEmail}
                  onReview={handleRequirementReview}
                  card={card}
                  cardBorder={cardBorder}
                />
              )}
              {workspaceSub === 'changes' && (
                <ChangesTab
                  project={activeProject}
                  theme={theme}
                  clientName={clientName}
                  onSubmitChange={(reqId, explanation) =>
                    handleScopeChangeSubmit(activeProject, reqId, explanation)
                  }
                  card={card}
                  cardBorder={cardBorder}
                />
              )}
            </div>
          )}

          {activeTab === 'clarifications' && (
            <QuestionsTab
              project={activeProject}
              theme={theme}
              clientEmail={clientEmail}
              onSubmitAnswer={handleSubmitAnswer}
              card={card}
              cardBorder={cardBorder}
            />
          )}

          {activeTab === 'brief' && (
            <div className="space-y-5">
              <SubSectionNav
                items={[
                  { id: 'current', label: 'Current Brief' },
                  { id: 'versions', label: 'Version History' },
                ]}
                active={briefSub}
                onChange={(id) => setBriefSub(id as typeof briefSub)}
                accent={theme.accent}
              />
              {briefSub === 'current' ? (
                <BriefTab
                  project={activeProject}
                  theme={theme}
                  briefStatus={briefStatus}
                  onDecision={handleBriefDecision}
                  card={card}
                  cardBorder={cardBorder}
                />
              ) : (
                <VersionsTab
                  project={activeProject}
                  theme={theme}
                  card={card}
                  cardBorder={cardBorder}
                />
              )}
            </div>
          )}

          {activeTab === 'notifications' && (
            <div className="space-y-5">
              <SubSectionNav
                items={[
                  { id: 'updates', label: 'Notifications' },
                  { id: 'activity', label: 'Activity History' },
                ]}
                active={notifSub}
                onChange={(id) => setNotifSub(id as typeof notifSub)}
                accent={theme.accent}
              />
              {notifSub === 'updates' ? (
                <NotificationsTab
                  project={activeProject}
                  theme={theme}
                  card={card}
                  cardBorder={cardBorder}
                  onNavigate={navigatePortal}
                />
              ) : (
                <ActivityTab
                  project={activeProject}
                  theme={theme}
                  card={card}
                  cardBorder={cardBorder}
                />
              )}
            </div>
          )}
          </React.Fragment>
        </div>
      </main>
    </div>
  );
};

/* ================= Sidebar ================= */

function PortalSidebar({
  theme,
  activeTab,
  onSelectTab,
  clientEmail,
  clientName,
  sharedCount,
  onLogout,
}: {
  theme: TabTheme;
  activeTab: PortalTab;
  onSelectTab: (t: PortalTab) => void;
  clientEmail: string;
  clientName?: string;
  sharedCount?: number;
  onLogout: () => void;
}) {
  return (
    <>
      {/* Desktop sidebar */}
      <aside className="hidden lg:flex fixed inset-y-0 left-0 w-72 flex-col text-white z-20"
        style={{
          backgroundImage:
            'linear-gradient(180deg,#172B3A 0%,#14303F 55%,#176B87 130%)',
        }}
      >
        <div className="px-6 pt-7 pb-5 border-b border-white/10">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white shadow-md">
              <Sparkles className="h-5 w-5" style={{ color: '#176B87' }} />
            </div>
            <div>
              <div className="font-['Syne'] text-lg font-extrabold tracking-tight">
                Brief<span className="text-[#77C9B7]">Ready</span>
              </div>
              <div className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#77C9B7]/90">
                Client Portal
              </div>
            </div>
          </div>
        </div>

        <nav className="flex-1 px-4 py-5 space-y-1 overflow-y-auto">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const active = tab.id === activeTab;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onSelectTab(tab.id)}
                className={`w-full flex items-center gap-3 rounded-xl px-3.5 py-3 text-sm font-semibold transition-all duration-200 cursor-pointer ${
                  active
                    ? 'text-white shadow-lg'
                    : 'text-white/60 hover:bg-white/8 hover:text-white'
                }`}
                style={
                  active
                    ? {
                        backgroundImage:
                          'linear-gradient(120deg, rgba(255,255,255,0.16), rgba(255,255,255,0.05))',
                        borderLeft: `3px solid ${tab.iconColor}`,
                      }
                    : undefined
                }
              >
                <span
                  className="flex h-8 w-8 items-center justify-center rounded-lg shrink-0"
                  style={{ backgroundColor: tab.iconBg }}
                >
                  <Icon className="h-4 w-4" style={{ color: tab.iconColor }} />
                </span>
                <span className="truncate">{tab.label}</span>
                {tab.id === 'clarifications' && sharedCount !== undefined && (
                  <span className="ml-auto text-[10px] font-bold rounded-full bg-[#F28C78] text-white px-2 py-0.5">
                    {sharedCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="px-5 py-5 border-t border-white/10">
          <div className="flex items-center gap-3 mb-4">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#77C9B7]/20 text-[#77C9B7] text-xs font-bold">
              {(clientName || clientEmail).slice(0, 1).toUpperCase()}
            </div>
            <div className="min-w-0">
              <div className="text-xs font-bold text-white truncate">
                {clientName || 'Client'}
              </div>
              <div className="text-[10px] text-white/50 truncate">
                {clientEmail}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onLogout}
            className="w-full flex items-center justify-center gap-2 rounded-xl border border-white/20 bg-white/5 px-4 py-2.5 text-xs font-bold text-white/80 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            Log Out
          </button>
        </div>
      </aside>

      {/* Mobile top bar + tab strip */}
      <div className="lg:hidden sticky top-0 z-30 bg-[#172B3A]/95 backdrop-blur border-b border-white/10">
        <div className="flex items-center justify-between px-4 py-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-white">
              <Sparkles className="h-4 w-4" style={{ color: '#176B87' }} />
            </div>
            <span className="font-['Syne'] text-base font-extrabold text-white">
              Brief<span className="text-[#77C9B7]">Ready</span>
            </span>
          </div>
          <button
            type="button"
            onClick={onLogout}
            className="flex items-center gap-1.5 rounded-lg border border-white/20 bg-white/5 px-3 py-1.5 text-[11px] font-bold text-white/80 cursor-pointer"
          >
            <LogOut className="w-3 h-3" />
            Log out
          </button>
        </div>
        <div className="flex gap-1.5 overflow-x-auto px-4 pb-3">
          {TABS.map((tab) => {
            const active = tab.id === activeTab;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onSelectTab(tab.id)}
                className={`whitespace-nowrap rounded-full px-3.5 py-1.5 text-[11px] font-bold border transition-colors cursor-pointer ${
                  active
                    ? 'text-white border-transparent'
                    : 'bg-white/5 text-white/60 border-white/15'
                }`}
                style={
                  active ? { backgroundColor: tab.accent } : undefined
                }
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>
    </>
  );
}

/* ================= Project selector ================= */

function ProjectSelector({
  projects,
  selectedId,
  onSelect,
}: {
  projects: SavedAnalysis[];
  selectedId: string;
  onSelect: (id: string) => void;
}) {
  const selected = projects.find((p) => p.id === selectedId) ?? projects[0];
  const statusLabel = portalStatusLabel(selected.status);

  return (
    <div
      className="rounded-2xl border bg-white/95 px-4 sm:px-5 py-4 flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-5"
      style={{ borderColor: 'rgba(20,43,59,0.14)' }}
    >
      <div className="flex items-center gap-2.5 shrink-0">
        <div
          className="w-9 h-9 rounded-xl flex items-center justify-center"
          style={{ background: 'rgba(32,169,154,0.15)' }}
        >
          <FolderKanban className="w-4.5 h-4.5" style={{ color: '#20A99A' }} />
        </div>
        <div>
          <div className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#172B3A]/50">
            Active Project
          </div>
          <div className="text-[10px] text-[#172B3A]/45">
            {projects.length} shared project{projects.length === 1 ? '' : 's'}
          </div>
        </div>
      </div>

      <div className="flex-1 min-w-0">
        <label htmlFor="client-project-select" className="sr-only">
          Select project
        </label>
        <div className="relative">
          <select
            id="client-project-select"
            value={selected.id}
            onChange={(e) => onSelect(e.target.value)}
            className="w-full appearance-none rounded-xl border border-[#172B3A]/20 bg-[#FBF9F4] pl-4 pr-10 py-2.5 text-sm font-bold text-[#172B3A] focus:outline-none focus:ring-2 focus:ring-[#20A99A] cursor-pointer"
          >
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.projectName} — {p.projectCategory}
              </option>
            ))}
          </select>
          <svg
            className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#176B87]"
            viewBox="0 0 20 20"
            fill="currentColor"
            aria-hidden="true"
          >
            <path
              fillRule="evenodd"
              d="M5.23 7.21a.75.75 0 011.06.02L10 11.17l3.71-3.94a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z"
              clipRule="evenodd"
            />
          </svg>
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        <span className="text-[10px] font-bold uppercase tracking-wide text-[#172B3A]/50 hidden sm:inline">
          {selected.projectCategory}
        </span>
        <span className="inline-flex items-center rounded-full border px-2.5 py-1 text-[10px] font-bold bg-[#EAF4F6] text-[#176B87] border-[#176B87]/25">
          {statusLabel}
        </span>
      </div>
    </div>
  );
}

/* ================= Sub-section navigation ================= */

function SubSectionNav({
  items,
  active,
  onChange,
  accent,
}: {
  items: { id: string; label: string }[];
  active: string;
  onChange: (id: string) => void;
  accent: string;
}) {
  return (
    <div className="flex gap-1.5 overflow-x-auto pb-1">
      {items.map((item) => {
        const isActive = item.id === active;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => onChange(item.id)}
            className={`whitespace-nowrap rounded-full px-4 py-2 text-xs font-bold border transition-colors cursor-pointer ${
              isActive
                ? 'text-white border-transparent shadow-sm'
                : 'bg-white text-[#172B3A]/65 border-[#172B3A]/15 hover:border-[#172B3A]/30'
            }`}
            style={isActive ? { backgroundColor: accent } : undefined}
          >
            {item.label}
          </button>
        );
      })}
    </div>
  );
}

/* ================= Tab: Overview ================= */

function OverviewTab({
  project,
  theme,
  clientName,
  confirmedCount,
  unclearCount,
  missingCount,
  openQuestionCount,
  briefStatus,
  ownerName,
  organizationName,
  onNavigate,
  card,
  cardBorder,
}: {
  project: SavedAnalysis;
  theme: TabTheme;
  clientName?: string;
  confirmedCount: number;
  unclearCount: number;
  missingCount: number;
  openQuestionCount: number;
  briefStatus: { label: string; classes: string };
  ownerName?: string;
  organizationName?: string;
  onNavigate: (t: string) => void;
  card: string;
  cardBorder: React.CSSProperties;
}) {
  const firstName = clientName?.trim().split(/\s+/)[0];
  const recentEvents = [...(project.activityLog ?? [])]
    .sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime())
    .slice(0, 3);

  const summaryCards = [
    {
      label: 'Specified Requirements',
      count: confirmedCount,
      desc: 'Explicitly stated and verified.',
      colors: { bg: 'linear-gradient(135deg,#1E7A55,#2FA37E)', soft: 'rgba(46,163,126,0.12)', text: '#1E7A55' },
    },
    {
      label: 'Needs Clarification',
      count: unclearCount,
      desc: 'Statements needing your clarification.',
      colors: { bg: 'linear-gradient(135deg,#D98E2B,#F0A94E)', soft: 'rgba(240,169,78,0.14)', text: '#8A5A12' },
    },
    {
      label: 'Not Provided',
      count: missingCount,
      desc: 'Important details not yet provided.',
      colors: { bg: 'linear-gradient(135deg,#B4553F,#D9735C)', soft: 'rgba(217,115,92,0.14)', text: '#A8503C' },
    },
  ];

  return (
    <div className="space-y-6">
      <div
        className="rounded-2xl overflow-hidden shadow-[0_18px_40px_-20px_rgba(23,43,58,0.5)]"
      >
        <div className="px-6 py-7 sm:px-8" style={{ backgroundImage: theme.gradient }}>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
            Welcome back{firstName ? `, ${firstName}` : ''}!
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm text-white/80">
            Here is the latest progress on your project. Review outstanding
            decisions and keep your requirements aligned with the development
            team.
          </p>
        </div>
      </div>

      {/* Project overview */}
      <div className={`${card} relative overflow-hidden`} style={cardBorder}>
        <div
          aria-hidden="true"
          className="absolute -top-16 -right-10 w-56 h-56 rounded-full opacity-20 blur-3xl"
          style={{ background: '#176B87' }}
        />
        <div className="relative">
          <div className="flex flex-wrap items-center gap-2 mb-4">
            <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#176B87]">
              Project Overview
            </span>
          </div>
          <h2 className="text-xl font-bold text-[#172B3A]">
            {project.projectName}
          </h2>
          <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm">
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-wide text-[#172B3A]/50">
                Category
              </div>
              <div className="font-bold text-[#172B3A] mt-0.5">
                {project.projectCategory}
              </div>
            </div>
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-wide text-[#172B3A]/50">
                Status
              </div>
              <div className="font-bold text-[#172B3A] mt-0.5">
                {portalStatusLabel(project.status)}
              </div>
            </div>
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-wide text-[#172B3A]/50">
                Last Updated
              </div>
              <div className="font-bold text-[#172B3A] mt-0.5">
                {formatShortDate(project.updatedAt)}
              </div>
            </div>
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-wide text-[#172B3A]/50">
                {organizationName || 'Workspace Owner'}
              </div>
              <div className="font-bold text-[#172B3A] mt-0.5">
                {ownerName || organizationName || 'Your project team'}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Requirement summary */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {summaryCards.map((s) => (
          <div
            key={s.label}
            className="rounded-2xl p-5 text-white shadow-[0_14px_30px_-16px_rgba(23,43,58,0.45)]"
            style={{ backgroundImage: s.colors.bg }}
          >
            <div className="text-3xl font-extrabold font-mono tabular-nums">
              {s.count}
            </div>
            <div className="mt-1 text-sm font-bold">{s.label}</div>
            <div className="mt-1 text-xs text-white/75">{s.desc}</div>
          </div>
        ))}
      </div>

      {/* Action required + brief status */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <button
          type="button"
          onClick={() => onNavigate('questions')}
          className={`${card} text-left transition-all hover:-translate-y-0.5 hover:shadow-lg cursor-pointer`}
          style={cardBorder}
        >
          <div className="flex items-center justify-between gap-3">
            <div>
              <div className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#A8503C]">
                Action Required
              </div>
              <div className="mt-1 text-lg font-bold text-[#172B3A]">
                {openQuestionCount === 0
                  ? 'All questions answered'
                  : `${openQuestionCount} question${openQuestionCount === 1 ? '' : 's'} awaiting your response`}
              </div>
              <div className="mt-1 text-xs text-[#172B3A]/60">
                Your answers help your team finalise scope.
              </div>
            </div>
            <ArrowRight className="w-5 h-5 text-[#176B87] shrink-0" />
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('brief')}
          className={`${card} text-left transition-all hover:-translate-y-0.5 hover:shadow-lg cursor-pointer`}
          style={cardBorder}
        >
          <div className="flex items-center justify-between gap-3">
            <div>
              <div className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#244A87]">
                Project Brief Status
              </div>
              <div className="mt-2">
                <span
                  className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-bold ${briefStatus.classes}`}
                >
                  {briefStatus.label}
                </span>
              </div>
              <div className="mt-1.5 text-xs text-[#172B3A]/60">
                Review the document and approve or request changes.
              </div>
            </div>
            <FileText className="w-5 h-5 text-[#244A87] shrink-0" />
          </div>
        </button>
      </div>

      {/* Latest project updates */}
      {recentEvents.length > 0 && (
        <div className={`${card}`} style={cardBorder}>
          <div className="flex items-center justify-between gap-2 mb-4">
            <h2 className="text-base font-bold text-[#172B3A]">
              Latest Project Updates
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('activity')}
              className="text-xs font-bold text-[#176B87] hover:underline cursor-pointer"
            >
              View all activity
            </button>
          </div>
          <ul className="space-y-3">
            {recentEvents.map((event) => (
              <li
                key={event.id}
                className="flex items-start gap-3 text-sm"
              >
                <span
                  className="mt-1.5 h-2 w-2 rounded-full shrink-0"
                  style={{
                    background:
                      event.actor === 'client'
                        ? '#1E7A55'
                        : event.actor === 'owner'
                        ? '#176B87'
                        : '#8A8FA8',
                  }}
                />
                <div className="min-w-0">
                  <p className="text-[#172B3A]/85 leading-snug">
                    {event.message}
                  </p>
                  <p className="text-[11px] text-[#172B3A]/45 mt-0.5">
                    {new Date(event.at).toLocaleString('en-US', {
                      month: 'short',
                      day: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                    {' · '}
                    {event.actor === 'client'
                      ? 'You'
                      : event.actor === 'owner'
                      ? 'Workspace Owner'
                      : 'System'}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Review My Project CTA */}
      <button
        type="button"
        onClick={() => onNavigate('project')}
        className="w-full rounded-2xl px-6 py-5 text-white text-left shadow-[0_18px_40px_-20px_rgba(23,43,58,0.5)] transition-transform hover:-translate-y-0.5 cursor-pointer"
        style={{ backgroundImage: theme.gradient }}
      >
        <div className="flex items-center justify-between gap-4">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-[0.16em] text-white/70">
              {project.projectName}
            </div>
            <div className="mt-1 text-lg font-bold">Review My Project</div>
            <div className="mt-0.5 text-xs text-white/75">
              Scope, requirements, pending decisions and your project team.
            </div>
          </div>
          <ArrowRight className="w-6 h-6 shrink-0" />
        </div>
      </button>
    </div>
  );
}

/* ================= Tab: My Project ================= */

/* ================= Deployment links (client view) ================= */

function DeploymentLinksCard({
  project,
  onReportLinkIssue,
}: {
  project: SavedAnalysis;
  onReportLinkIssue: (
    deploymentName: string,
    deploymentUrl: string,
    note: string
  ) => void;
}) {
  const deployments = clientVisibleDeployments(project.deployments);
  const [reportFor, setReportFor] = useState<string | null>(null);
  const [reportNote, setReportNote] = useState('');
  const [reportedIds, setReportedIds] = useState<Set<string>>(new Set());

  const submitReport = (d: DeploymentLink) => {
    onReportLinkIssue(d.name, d.url, reportNote);
    setReportedIds((prev) => new Set(prev).add(d.id));
    setReportFor(null);
    setReportNote('');
  };

  return (
    <div className={`${'rounded-2xl border bg-white/95 p-5 sm:p-6'} border-[#172B3A]/12`}>
      <div className="flex items-center justify-between gap-2 mb-1">
        <h2 className="text-base font-bold text-[#172B3A]">
          Deployment &amp; Live Project Links
        </h2>
        <span className="text-[10px] font-bold uppercase tracking-wide text-[#176B87]">
          Shared by your workspace owner
        </span>
      </div>
      <p className="text-xs text-[#172B3A]/55 mb-4">
        Deployed environments, repositories and documentation for this project.
      </p>

      {deployments.length === 0 ? (
        <p className="text-sm text-[#172B3A]/55 py-3">
          No project links have been shared yet. Your workspace owner can add
          deployment URLs, staging environments and documentation here.
        </p>
      ) : (
        <ul className="space-y-3">
          {deployments.map((d) => {
            const env = ENVIRONMENT_META[d.environment] ?? ENVIRONMENT_META.preview;
            const reported = reportedIds.has(d.id);
            return (
              <li
                key={d.id}
                className="rounded-xl border bg-[#FBF9F4] p-4"
                style={{ borderColor: 'rgba(23,43,58,0.12)', borderLeft: `4px solid ${env.dot}` }}
              >
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-bold text-[#172B3A]">
                    {d.name}
                  </span>
                  {d.isPrimary && (
                    <span className="inline-flex items-center rounded-full border border-[#F2B544]/70 bg-[#F2B544]/20 px-2 py-0.5 text-[10px] font-bold text-[#8A5A00]">
                      Primary
                    </span>
                  )}
                  <span
                    className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-bold ${env.classes}`}
                  >
                    {env.label}
                  </span>
                  <span className="rounded-full border border-[#172B3A]/15 bg-white px-2 py-0.5 text-[10px] font-bold text-[#172B3A]/60">
                    {d.platform}
                  </span>
                </div>

                <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
                  <a
                    href={d.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-semibold text-[#20A99A] hover:underline break-all"
                  >
                    {d.url}
                    <ExternalLink className="w-3 h-3 shrink-0" />
                  </a>
                  {d.repoUrl && (
                    <a
                      href={d.repoUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-semibold text-[#A99AEF] hover:underline break-all"
                    >
                      Repository
                      <ExternalLink className="w-3 h-3 shrink-0" />
                    </a>
                  )}
                  {d.docsUrl && (
                    <a
                      href={d.docsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-semibold text-[#F4775B] hover:underline break-all"
                    >
                      Documentation
                      <ExternalLink className="w-3 h-3 shrink-0" />
                    </a>
                  )}
                </div>

                {d.accessInstructions && (
                  <p className="mt-2 text-[11px] text-[#172B3A]/55">
                    <span className="font-bold">Access note: </span>
                    {d.accessInstructions}
                  </p>
                )}
                <p className="mt-1.5 text-[10px] text-[#172B3A]/40">
                  Last updated {formatShortDate(d.updatedAt)}
                </p>

                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <a
                    href={d.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[11px] font-bold text-white cursor-pointer"
                    style={{ background: 'linear-gradient(120deg,#142B3B,#20A99A)' }}
                  >
                    Open Project
                    <ExternalLink className="w-3 h-3" />
                  </a>
                  {reported ? (
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#0F6B5C]">
                      <Check className="w-3.5 h-3.5" /> Issue reported — thank you
                    </span>
                  ) : reportFor === d.id ? (
                    <span className="inline-flex items-center gap-2 flex-1 min-w-[220px]">
                      <input
                        type="text"
                        value={reportNote}
                        onChange={(e) => setReportNote(e.target.value)}
                        placeholder="What's wrong with this link? (optional)"
                        className="flex-1 rounded-lg border border-[#172B3A]/20 bg-white px-3 py-1.5 text-xs text-[#172B3A] focus:outline-none focus:ring-2 focus:ring-[#F4775B]/50"
                        maxLength={300}
                      />
                      <button
                        type="button"
                        onClick={() => submitReport(d)}
                        className="rounded-lg px-3 py-1.5 text-[11px] font-bold text-white bg-[#F4775B] hover:bg-[#E05A41] cursor-pointer"
                      >
                        Send
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setReportFor(null);
                          setReportNote('');
                        }}
                        className="rounded-lg px-2 py-1.5 text-[11px] font-bold text-[#172B3A]/50 hover:text-[#172B3A] cursor-pointer"
                      >
                        Cancel
                      </button>
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setReportFor(d.id);
                        setReportNote('');
                      }}
                      className="inline-flex items-center gap-1 rounded-lg border border-[#172B3A]/15 bg-white px-2.5 py-1.5 text-[11px] font-bold text-[#172B3A]/60 hover:text-[#F4775B] hover:border-[#F4775B]/40 cursor-pointer"
                    >
                      <Flag className="w-3 h-3" />
                      Report Link Issue
                    </button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

function ProjectTab({
  project,
  theme,
  clientName,
  ownerName,
  organizationName,
  onNavigate,
  onReportLinkIssue,
  card,
  cardBorder,
}: {
  project: SavedAnalysis;
  theme: TabTheme;
  clientName?: string;
  ownerName?: string;
  organizationName?: string;
  onNavigate: (t: string) => void;
  onReportLinkIssue: (
    deploymentName: string,
    deploymentUrl: string,
    note: string
  ) => void;
  card: string;
  cardBorder: React.CSSProperties;
}) {
  const reqCounts = {
    confirmed: project.requirements.filter((r) => r.category === 'confirmed')
      .length,
    unclear: project.requirements.filter((r) => r.category === 'unclear')
      .length,
    missing: project.requirements.filter((r) => r.category === 'missing')
      .length,
  };
  const pendingDecisions = project.requirements.filter(
    (r) => r.category === 'missing'
  );
  const team = [
    {
      role: 'Workspace Owner',
      name: ownerName || organizationName || 'BriefReady Workspace',
    },
    { role: 'Client', name: clientName || 'You' },
  ];

  return (
    <div className="space-y-6">
      <div
        className="rounded-2xl overflow-hidden shadow-[0_18px_40px_-20px_rgba(23,43,58,0.5)]"
      >
        <div className="px-6 py-7 sm:px-8" style={{ backgroundImage: theme.gradient }}>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
            Project Overview
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm text-white/80">
            The shared project details and your original request — preserved
            exactly as submitted.
          </p>
        </div>
      </div>

      <div className={`${card}`} style={cardBorder}>
        <h2 className="text-base font-bold text-[#172B3A] mb-4">
          Project Details
        </h2>
        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-4 text-sm">
          <div>
            <dt className="text-[11px] font-bold uppercase tracking-wide text-[#172B3A]/50">
              Project Name
            </dt>
            <dd className="font-bold text-[#172B3A] mt-0.5">
              {project.projectName}
            </dd>
          </div>
          <div>
            <dt className="text-[11px] font-bold uppercase tracking-wide text-[#172B3A]/50">
              Category
            </dt>
            <dd className="font-bold text-[#172B3A] mt-0.5">
              {project.projectCategory}
            </dd>
          </div>
          <div>
            <dt className="text-[11px] font-bold uppercase tracking-wide text-[#172B3A]/50">
              Status
            </dt>
            <dd className="font-bold text-[#172B3A] mt-0.5">
              {portalStatusLabel(project.status)}
            </dd>
          </div>
          <div>
            <dt className="text-[11px] font-bold uppercase tracking-wide text-[#172B3A]/50">
              Created
            </dt>
            <dd className="font-bold text-[#172B3A] mt-0.5">
              {formatShortDate(project.createdAt)}
            </dd>
          </div>
          <div>
            <dt className="text-[11px] font-bold uppercase tracking-wide text-[#172B3A]/50">
              Shared On
            </dt>
            <dd className="font-bold text-[#172B3A] mt-0.5">
              {project.sharedAt ? formatShortDate(project.sharedAt) : '—'}
            </dd>
          </div>
          <div>
            <dt className="text-[11px] font-bold uppercase tracking-wide text-[#172B3A]/50">
              Workspace Owner
            </dt>
            <dd className="font-bold text-[#172B3A] mt-0.5">
              {ownerName || organizationName || 'Project team'}
            </dd>
          </div>
          <div>
            <dt className="text-[11px] font-bold uppercase tracking-wide text-[#172B3A]/50">
              Last Updated
            </dt>
            <dd className="font-bold text-[#172B3A] mt-0.5">
              {formatShortDate(project.updatedAt)}
            </dd>
          </div>
        </dl>
      </div>

      <DeploymentLinksCard
        project={project}
        onReportLinkIssue={onReportLinkIssue}
      />

      <div
        className="rounded-2xl border p-5 sm:p-6"
        style={{
          borderColor: 'rgba(23,107,135,0.25)',
          background: 'linear-gradient(160deg,#EAF4F6,#F7F3E4)',
        }}
      >
        <div className="flex items-center justify-between gap-2 mb-3">
          <h2 className="text-base font-bold text-[#172B3A]">
            Original Client Request
          </h2>
          <span className="text-[10px] font-bold uppercase tracking-wide text-[#176B87]">
            Read-only · never overwritten
          </span>
        </div>
        <p className="text-sm leading-relaxed text-[#172B3A]/85 whitespace-pre-wrap rounded-xl border border-[#176B87]/15 bg-white/80 p-4">
          {project.rawRequest || 'No original request recorded.'}
        </p>
        {project.optionalContext && (
          <div className="mt-4 pt-4 border-t border-[#176B87]/15">
            <div className="text-xs font-bold text-[#172B3A]/60 mb-1">
              Additional Context
            </div>
            <p className="text-sm text-[#172B3A]/75 whitespace-pre-wrap">
              {project.optionalContext}
            </p>
          </div>
        )}
      </div>

      {/* Project Overview */}
      {(project.description || project.analysisSummary) && (
        <div className={`${card}`} style={cardBorder}>
          <h2 className="text-base font-bold text-[#172B3A] mb-3">
            Project Overview
          </h2>
          {project.description && (
            <p className="text-sm text-[#172B3A]/80 leading-relaxed">
              {project.description}
            </p>
          )}
          {project.analysisSummary && (
            <p
              className={`text-sm text-[#172B3A]/70 leading-relaxed ${
                project.description ? 'mt-3 pt-3 border-t border-[#56345C]/10' : ''
              }`}
            >
              {project.analysisSummary}
            </p>
          )}
        </div>
      )}

      {/* Requirement Summary */}
      <div className={`${card}`} style={cardBorder}>
        <h2 className="text-base font-bold text-[#172B3A] mb-4">
          Requirement Summary
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {(
            [
              ['Specified', reqCounts.confirmed, '#1E7A55', 'rgba(46,163,126,0.12)'],
              ['Needs Clarification', reqCounts.unclear, '#8A5A12', 'rgba(240,169,78,0.14)'],
              ['Not Provided', reqCounts.missing, '#A8503C', 'rgba(217,115,92,0.14)'],
            ] as const
          ).map(([label, count, color, bg]) => (
            <div
              key={label}
              className="rounded-xl px-4 py-3"
              style={{ background: bg }}
            >
              <div className="text-2xl font-extrabold font-mono tabular-nums" style={{ color }}>
                {count}
              </div>
              <div className="text-xs font-bold" style={{ color }}>
                {label}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Pending Decisions */}
      {pendingDecisions.length > 0 && (
        <div className={`${card}`} style={cardBorder}>
          <h2 className="text-base font-bold text-[#172B3A] mb-1">
            Pending Decisions
          </h2>
          <p className="text-xs text-[#172B3A]/60 mb-4">
            Details your team still needs from you before the brief can be
            finalised.
          </p>
          <ul className="space-y-2">
            {pendingDecisions.map((r) => (
              <li
                key={r.id}
                className="flex items-start gap-2.5 text-sm text-[#172B3A]/80"
              >
                <AlertCircle className="w-4 h-4 mt-0.5 shrink-0 text-[#A8503C]" />
                <span>
                  <span className="font-bold">{r.title}</span>
                  {r.detail ? ` — ${r.detail}` : ''}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Project Team */}
      <div className={`${card}`} style={cardBorder}>
        <h2 className="text-base font-bold text-[#172B3A] mb-4">
          Project Team
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {team.map((member) => (
            <div
              key={member.role}
              className="rounded-xl border border-[#56345C]/15 bg-[#FFF4E6]/60 px-4 py-3"
            >
              <div className="text-[10px] font-bold uppercase tracking-wide text-[#56345C]/70">
                {member.role}
              </div>
              <div className="mt-0.5 text-sm font-bold text-[#172B3A]">
                {member.name}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Navigation */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {(
          [
            ['review', 'Review Requirements', ClipboardCheck],
            ['questions', 'Answer Questions', MessageCircleQuestion],
            ['brief', 'View Project Brief', FileText],
          ] as const
        ).map(([tab, label, Icon]) => (
          <button
            key={tab}
            type="button"
            onClick={() => onNavigate(tab)}
            className="flex items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-bold text-white transition-all hover:brightness-110 cursor-pointer"
            style={{ background: 'linear-gradient(120deg,#56345C,#7A4668)' }}
          >
            <Icon className="w-4 h-4" />
            {label}
          </button>
        ))}
      </div>
    </div>
  );
}

/* ================= Tab: Clarification Questions ================= */

function QuestionsTab({
  project,
  theme,
  clientEmail,
  onSubmitAnswer,
  card,
  cardBorder,
}: {
  project: SavedAnalysis;
  theme: TabTheme;
  clientEmail: string;
  onSubmitAnswer: (
    project: SavedAnalysis,
    questionId: string,
    answer: string
  ) => void;
  card: string;
  cardBorder: React.CSSProperties;
}) {
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [editingId, setEditingId] = useState<string | null>(null);

  const unanswered = project.questions.filter((q) => !q.clientResponse);
  const answered = project.questions.filter((q) => q.clientResponse);

  return (
    <div className="space-y-6">
      <div
        className="rounded-2xl overflow-hidden shadow-[0_18px_40px_-20px_rgba(23,43,58,0.5)]"
      >
        <div className="px-6 py-7 sm:px-8" style={{ backgroundImage: theme.gradient }}>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
            Clarification Questions
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm text-white/80">
            Your answers resolve the open decisions in your project brief.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <span className="rounded-full bg-white/15 px-3 py-1 text-xs font-bold text-white">
              {unanswered.length} awaiting response
            </span>
            <span className="rounded-full bg-white/10 px-3 py-1 text-xs font-bold text-white/85">
              {answered.length} answered
            </span>
          </div>
        </div>
      </div>

      {project.questions.length === 0 && (
        <div className={`${card} text-center`} style={cardBorder}>
          <p className="text-sm text-[#172B3A]/65">
            No clarification questions have been generated for this project yet.
          </p>
        </div>
      )}

      {/* Awaiting response */}
      {unanswered.length > 0 && (
        <div className="space-y-4">
          <h2 className="text-sm font-bold uppercase tracking-[0.14em] text-[#A8503C]">
            Awaiting Your Response
          </h2>
          {unanswered.map((q) => {
            const priority = PRIORITY_STYLES[q.priority ?? 'important'];
            const draft = drafts[q.id] ?? '';
            return (
              <div
                key={q.id}
                className={`${card} border-l-4`}
                style={{ ...cardBorder, borderLeftColor: '#F28C78' }}
              >
                <div className="flex flex-wrap items-center gap-2 mb-2">
                  <span
                    className="rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide"
                    style={{ background: priority.bg, color: priority.text }}
                  >
                    {priority.label}
                  </span>
                  <span className="text-[11px] font-semibold text-[#172B3A]/55">
                    {q.relatedTo}
                  </span>
                </div>
                <p className="text-base font-bold text-[#172B3A] leading-snug">
                  {q.question}
                </p>
                {q.reasonForAsking && (
                  <p className="mt-1.5 text-xs text-[#172B3A]/60 leading-relaxed">
                    <span className="font-semibold">Why we need this: </span>
                    {q.reasonForAsking}
                  </p>
                )}
                {q.suggestedResponse && (
                  <p className="mt-1.5 rounded-lg border border-dashed border-[#C8B6E2] bg-[#C8B6E2]/15 px-3 py-1.5 text-xs text-[#56345C]/85 leading-relaxed">
                    <span className="font-bold">Suggested answer: </span>
                    {q.suggestedResponse}
                  </p>
                )}
                <div className="mt-4 flex gap-2">
                  <textarea
                    rows={2}
                    value={draft}
                    onChange={(e) =>
                      setDrafts((d) => ({ ...d, [q.id]: e.target.value }))
                    }
                    placeholder="Type your answer…"
                    className="flex-1 rounded-xl border border-[#172B3A]/15 bg-[#FBF9F4] px-3.5 py-2.5 text-sm text-[#172B3A] placeholder:text-[#172B3A]/35 focus:outline-none focus:ring-2 focus:ring-[#176B87]"
                  />
                  <button
                    type="button"
                    disabled={!draft.trim()}
                    onClick={() => {
                      onSubmitAnswer(project, q.id, draft);
                      setDrafts((d) => ({ ...d, [q.id]: '' }));
                    }}
                    className="self-end inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-bold text-white disabled:opacity-45 disabled:pointer-events-none cursor-pointer transition-all hover:brightness-110"
                    style={{ background: 'linear-gradient(120deg,#176B87,#1E9E8F)' }}
                  >
                    <Send className="w-3.5 h-3.5" />
                    Submit
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Answered */}
      {answered.length > 0 && (
        <div className="space-y-4">
          <h2 className="text-sm font-bold uppercase tracking-[0.14em] text-[#1E7A55]">
            Your Submitted Answers
          </h2>
          {answered.map((q) => {
            const priority = PRIORITY_STYLES[q.priority ?? 'important'];
            const isEditing = editingId === q.id;
            return (
              <QuestionAnswerCard
                key={q.id}
                question={q}
                priorityLabel={priority.label}
                priorityBg={priority.bg}
                priorityText={priority.text}
                isEditing={isEditing}
                onStartEdit={() => setEditingId(q.id)}
                onCancelEdit={() => setEditingId(null)}
                onSaveEdit={(answer) => {
                  onSubmitAnswer(project, q.id, answer);
                  setEditingId(null);
                }}
                card={card}
                cardBorder={cardBorder}
                clientEmail={clientEmail}
              />
            );
          })}
        </div>
      )}
    </div>
  );
}

function QuestionAnswerCard({
  question,
  priorityLabel,
  priorityBg,
  priorityText,
  isEditing,
  onStartEdit,
  onCancelEdit,
  onSaveEdit,
  card,
  cardBorder,
  clientEmail,
}: {
  question: SavedAnalysis['questions'][number];
  priorityLabel: string;
  priorityBg: string;
  priorityText: string;
  isEditing: boolean;
  onStartEdit: () => void;
  onCancelEdit: () => void;
  onSaveEdit: (answer: string) => void;
  card: string;
  cardBorder: React.CSSProperties;
  clientEmail: string;
}) {
  const [editText, setEditText] = useState(question.clientResponse?.answer ?? '');
  const response = question.clientResponse;
  if (!response) return null;

  const reviewed = Boolean(response.reviewedAt);

  return (
    <div className={card} style={cardBorder}>
      <div className="flex flex-wrap items-center gap-2 mb-2">
        <span
          className="rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide"
          style={{ background: priorityBg, color: priorityText }}
        >
          {priorityLabel}
        </span>
        <span className="text-[11px] font-semibold text-[#172B3A]/55">
          {question.relatedTo}
        </span>
        <span
          className={`ml-auto inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${
            reviewed
              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
              : 'bg-amber-50 text-amber-800 border-amber-200'
          }`}
        >
          {reviewed ? (
            <>
              <CheckCircle2 className="w-3 h-3" /> Reviewed by team
            </>
          ) : (
            'Awaiting team review'
          )}
        </span>
      </div>
      <p className="text-base font-bold text-[#172B3A] leading-snug">
        {question.question}
      </p>

      {isEditing ? (
        <div className="mt-3 flex gap-2">
          <textarea
            rows={2}
            value={editText}
            onChange={(e) => setEditText(e.target.value)}
            className="flex-1 rounded-xl border border-[#172B3A]/15 bg-[#FBF9F4] px-3.5 py-2.5 text-sm text-[#172B3A] focus:outline-none focus:ring-2 focus:ring-[#176B87]"
          />
          <div className="flex flex-col gap-1.5 self-end">
            <button
              type="button"
              disabled={!editText.trim()}
              onClick={() => onSaveEdit(editText)}
              className="rounded-lg px-3 py-1.5 text-[11px] font-bold text-white bg-[#176B87] hover:bg-[#1E9E8F] disabled:opacity-45 cursor-pointer"
            >
              Save
            </button>
            <button
              type="button"
              onClick={onCancelEdit}
              className="rounded-lg px-3 py-1.5 text-[11px] font-bold text-[#172B3A]/60 hover:text-[#172B3A] cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </div>
      ) : (
        <div className="mt-3 rounded-xl border border-[#1E7A55]/20 bg-[#EDF7F1] px-4 py-3">
          <div className="text-[10px] font-bold uppercase tracking-wide text-[#1E7A55] mb-1">
            Your answer · {formatShortDate(response.submittedAt)}
          </div>
          <p className="text-sm text-[#172B3A]/85 leading-relaxed">
            {response.answer}
          </p>
          <button
            type="button"
            onClick={onStartEdit}
            className="mt-2 inline-flex items-center gap-1 text-[11px] font-bold text-[#176B87] hover:underline cursor-pointer"
          >
            <Edit3 className="w-3 h-3" />
            Edit answer
          </button>
        </div>
      )}
      <div className="mt-2 text-[10px] text-[#172B3A]/40">
        Submitted as {clientEmail}
      </div>
    </div>
  );
}

/* ================= Tab: Requirement Review ================= */

function ReviewTab({
  project,
  theme,
  clientEmail,
  onReview,
  card,
  cardBorder,
}: {
  project: SavedAnalysis;
  theme: TabTheme;
  clientEmail: string;
  onReview: (
    project: SavedAnalysis,
    requirement: RequirementItem,
    action: ClientReviewAction,
    note: string
  ) => void;
  card: string;
  cardBorder: React.CSSProperties;
}) {
  const groups: Array<{
    key: RequirementCategory;
    title: string;
    desc: string;
  }> = [
    {
      key: 'confirmed',
      title: 'Specified Requirements',
      desc: 'Explicitly stated in your request — confirm they are captured correctly.',
    },
    {
      key: 'unclear',
      title: 'Needs Clarification',
      desc: 'Vague terms your team needs you to clarify.',
    },
    {
      key: 'missing',
      title: 'Not Provided',
      desc: 'Important details absent from the request — your input is needed.',
    },
  ];

  return (
    <div className="space-y-6">
      <div
        className="rounded-2xl overflow-hidden shadow-[0_18px_40px_-20px_rgba(23,43,58,0.5)]"
      >
        <div className="px-6 py-7 sm:px-8" style={{ backgroundImage: theme.gradient }}>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
            Requirement Review
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm text-white/80">
            Confirm what is correct, flag what needs changing, and ask about
            anything unclear. Your original request is never modified.
          </p>
        </div>
      </div>

      {groups.map((group) => {
        const items = project.requirements.filter(
          (r) => r.category === group.key
        );
        if (items.length === 0) return null;
        const style = CATEGORY_STYLES[group.key];
        return (
          <section key={group.key} className="space-y-3">
            <div>
              <h2
                className="text-base font-bold"
                style={{ color: style.text }}
              >
                {group.title}
              </h2>
              <p className="text-xs text-[#172B3A]/60">{group.desc}</p>
            </div>
            <div className="space-y-3">
              {items.map((req) => (
                <ReviewRequirementCard
                  key={req.id}
                  project={project}
                  requirement={req}
                  categoryStyle={style}
                  onReview={onReview}
                  card={card}
                  cardBorder={cardBorder}
                  clientEmail={clientEmail}
                />
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}

function ReviewRequirementCard({
  project,
  requirement,
  categoryStyle,
  onReview,
  card,
  cardBorder,
  clientEmail,
}: {
  project: SavedAnalysis;
  requirement: RequirementItem;
  categoryStyle: { label: string; bg: string; text: string; border: string };
  onReview: (
    project: SavedAnalysis,
    requirement: RequirementItem,
    action: ClientReviewAction,
    note: string
  ) => void;
  card: string;
  cardBorder: React.CSSProperties;
  clientEmail: string;
}) {
  const [mode, setMode] = useState<'idle' | 'request-change' | 'ask'>('idle');
  const [note, setNote] = useState('');
  const review = requirement.clientReview;

  const submit = (action: ClientReviewAction) => {
    onReview(project, requirement, action, note);
    setMode('idle');
    setNote('');
  };

  return (
    <div className={card} style={cardBorder}>
      <div className="flex flex-wrap items-center gap-2 mb-2">
        <span
          className="rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide border"
          style={{
            background: categoryStyle.bg,
            color: categoryStyle.text,
            borderColor: categoryStyle.border,
          }}
        >
          {categoryStyle.label}
        </span>
        {review && (
          <span
            className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold border ${
              review.action === 'confirm'
                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                : review.action === 'request-change'
                ? 'bg-amber-50 text-amber-800 border-amber-200'
                : 'bg-sky-50 text-sky-800 border-sky-200'
            }`}
          >
            {REVIEW_ACTION_LABELS[review.action]}
          </span>
        )}
      </div>

      <h3 className="text-base font-bold text-[#172B3A]">{requirement.title}</h3>
      <p className="mt-1 text-sm text-[#172B3A]/75 leading-relaxed">
        {requirement.detail}
      </p>

      {requirement.evidenceQuote && (
        <div className="mt-2.5 rounded-lg bg-[#FBF6EA] border border-[#E8D9B0] px-3 py-2">
          <span className="text-[10px] font-bold uppercase tracking-wide text-[#8A6A25]">
            Evidence from your request
          </span>
          <p className="text-xs font-mono text-[#172B3A]/75 mt-0.5">
            {requirement.evidenceQuote}
          </p>
        </div>
      )}

      {(requirement.whyUnclear || requirement.whyItMatters) && (
        <p className="mt-2 text-xs text-[#172B3A]/60 leading-relaxed">
          {requirement.whyUnclear || requirement.whyItMatters}
        </p>
      )}

      {review?.note && (
        <div className="mt-3 rounded-lg border border-[#176B87]/20 bg-[#EAF4F6] px-3 py-2">
          <span className="text-[10px] font-bold uppercase tracking-wide text-[#176B87]">
            Your note · {formatShortDate(review.at)}
          </span>
          <p className="text-xs text-[#172B3A]/80 mt-0.5">{review.note}</p>
        </div>
      )}

      {/* Actions */}
      {mode === 'idle' ? (
        <div className="mt-4 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => submit('confirm')}
            className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-bold text-white bg-[#1E7A55] hover:bg-[#177A50] transition-colors cursor-pointer"
          >
            <Check className="w-3.5 h-3.5" />
            Confirm
          </button>
          <button
            type="button"
            onClick={() => setMode('request-change')}
            className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-bold text-[#8A5A12] bg-[#F0A94E]/15 border border-[#F0A94E]/50 hover:bg-[#F0A94E]/25 transition-colors cursor-pointer"
          >
            <AlertCircle className="w-3.5 h-3.5" />
            Request Change
          </button>
          <button
            type="button"
            onClick={() => setMode('ask')}
            className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-bold text-[#5E3552] bg-[#C9B6E4]/20 border border-[#C9B6E4]/60 hover:bg-[#C9B6E4]/30 transition-colors cursor-pointer"
          >
            <HelpCircle className="w-3.5 h-3.5" />
            Ask for Clarification
          </button>
        </div>
      ) : (
        <div className="mt-4 space-y-2">
          <textarea
            rows={2}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder={
              mode === 'request-change'
                ? 'Explain what should change…'
                : 'What would you like clarified?'
            }
            className="w-full rounded-xl border border-[#172B3A]/15 bg-[#FBF9F4] px-3.5 py-2.5 text-sm text-[#172B3A] placeholder:text-[#172B3A]/35 focus:outline-none focus:ring-2 focus:ring-[#176B87]"
          />
          <div className="flex gap-2">
            <button
              type="button"
              disabled={mode === 'request-change' && !note.trim()}
              onClick={() => submit(mode === 'request-change' ? 'request-change' : 'ask-clarification')}
              className="rounded-lg px-3.5 py-2 text-xs font-bold text-white bg-[#176B87] hover:bg-[#1E9E8F] disabled:opacity-45 disabled:pointer-events-none cursor-pointer"
            >
              {mode === 'request-change' ? 'Send Change Request' : 'Send Question'}
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('idle');
                setNote('');
              }}
              className="rounded-lg px-3.5 py-2 text-xs font-bold text-[#172B3A]/60 hover:text-[#172B3A] cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </div>
      )}
      <div className="mt-3 text-[10px] text-[#172B3A]/40">
        Review submitted as {clientEmail} — your team will reconcile this with
        the requirement analysis.
      </div>
    </div>
  );
}

/* ================= Tab: Project Brief ================= */

const BRIEF_SECTIONS: Array<{
  key: keyof ReturnType<typeof buildStructuredBriefFromAnalysis>;
  label: string;
}> = [
  { key: 'projectOverview', label: '01 · Project Overview' },
  { key: 'projectObjectives', label: '02 · Project Objectives' },
  { key: 'confirmedFeatures', label: '03 · Specified Features' },
  { key: 'deliverables', label: '04 · Deliverables' },
  { key: 'projectConstraints', label: '05 · Project Constraints' },
  { key: 'clientResponsibilities', label: '06 · Client Responsibilities' },
  { key: 'developerResponsibilities', label: '07 · Developer Responsibilities' },
  { key: 'unresolvedDecisions', label: '08 · Unresolved Decisions' },
  { key: 'clarificationQuestions', label: '09 · Clarification Questions' },
  { key: 'acceptanceCriteria', label: '10 · Acceptance Criteria' },
];

function BriefTab({
  project,
  theme,
  briefStatus,
  onDecision,
  card,
  cardBorder,
}: {
  project: SavedAnalysis;
  theme: TabTheme;
  briefStatus: { label: string; classes: string };
  onDecision: (
    project: SavedAnalysis,
    decision: 'approved' | 'changes-requested',
    note: string
  ) => void;
  card: string;
  cardBorder: React.CSSProperties;
}) {
  const [changeNote, setChangeNote] = useState('');
  const [showChangeForm, setShowChangeForm] = useState(false);
  const brief =
    project.structuredBrief ?? buildStructuredBriefFromAnalysis(project);
  const approval = project.briefApproval;

  return (
    <div className="space-y-6">
      <div
        className="rounded-2xl overflow-hidden shadow-[0_18px_40px_-20px_rgba(23,43,58,0.5)]"
      >
        <div className="px-6 py-7 sm:px-8" style={{ backgroundImage: theme.gradient }}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
                Project Brief
              </h1>
              <p className="mt-1.5 max-w-2xl text-sm text-white/80">
                Review the document your team prepared. Approve it or request
                changes — read-only for you.
              </p>
            </div>
            <span
              className={`rounded-full border px-3 py-1.5 text-xs font-bold bg-white/95 ${briefStatus.classes}`}
            >
              {briefStatus.label}
            </span>
          </div>
        </div>
      </div>

      {/* Decision panel */}
      <div
        className={`${card} flex flex-col sm:flex-row sm:items-center justify-between gap-4`}
        style={{ ...cardBorder, borderColor: 'rgba(36,74,135,0.25)' }}
      >
        <div className="text-sm text-[#172B3A]/75">
          {approval?.status === 'approved' ? (
            <>
              <span className="font-bold text-emerald-700">Approved</span> on{' '}
              {approval.at ? formatShortDate(approval.at) : '—'}
              {approval.by ? ` by ${approval.by}` : ''}. Your team has been
              notified.
            </>
          ) : approval?.status === 'changes-requested' ? (
            <>
              <span className="font-bold text-amber-800">Changes requested</span>
              {approval.at ? ` on ${formatShortDate(approval.at)}` : ''}. Your
              team will review your note and update the brief.
            </>
          ) : (
            'This brief is awaiting your review. Approval is recorded with your name and the date.'
          )}
        </div>
        <div className="flex flex-wrap gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onDecision(project, 'approved', '')}
            className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-bold text-white bg-[#1E7A55] hover:bg-[#177A50] transition-colors cursor-pointer"
          >
            <Check className="w-3.5 h-3.5" />
            Approve Brief
          </button>
          <button
            type="button"
            onClick={() => setShowChangeForm((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-bold text-[#8A5A12] bg-[#F0A94E]/15 border border-[#F0A94E]/50 hover:bg-[#F0A94E]/25 transition-colors cursor-pointer"
          >
            <AlertCircle className="w-3.5 h-3.5" />
            Request Changes
          </button>
        </div>
      </div>

      {showChangeForm && (
        <div className={`${card}`} style={cardBorder}>
          <label className="block text-xs font-bold uppercase tracking-wide text-[#172B3A]/60 mb-2">
            What needs to change? (required)
          </label>
          <textarea
            rows={3}
            value={changeNote}
            onChange={(e) => setChangeNote(e.target.value)}
            placeholder="Describe the changes you need in the brief…"
            className="w-full rounded-xl border border-[#172B3A]/15 bg-[#FBF9F4] px-3.5 py-2.5 text-sm text-[#172B3A] placeholder:text-[#172B3A]/35 focus:outline-none focus:ring-2 focus:ring-[#244A87]"
          />
          <div className="mt-3 flex gap-2">
            <button
              type="button"
              disabled={!changeNote.trim()}
              onClick={() => {
                onDecision(project, 'changes-requested', changeNote);
                setChangeNote('');
                setShowChangeForm(false);
              }}
              className="rounded-xl px-4 py-2.5 text-xs font-bold text-white bg-[#B4553F] hover:bg-[#A04A36] disabled:opacity-45 disabled:pointer-events-none cursor-pointer"
            >
              Send Change Request
            </button>
            <button
              type="button"
              onClick={() => {
                setShowChangeForm(false);
                setChangeNote('');
              }}
              className="rounded-xl px-4 py-2.5 text-xs font-bold text-[#172B3A]/60 hover:text-[#172B3A] cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Read-only document */}
      <article
        className="rounded-2xl border bg-white overflow-hidden"
        style={{ borderColor: 'rgba(36,74,135,0.2)' }}
      >
        <div
          className="px-6 py-5 sm:px-8 border-b"
          style={{
            background: 'linear-gradient(120deg,#F5F0E4,#FBF7EC)',
            borderColor: 'rgba(36,74,135,0.12)',
          }}
        >
          <div className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#244A87]">
            BriefReady Project Documentation
          </div>
          <h2 className="mt-1 text-xl font-bold text-[#172B3A]">
            {project.projectName}
          </h2>
          <div className="mt-1 text-xs text-[#172B3A]/60">
            {project.projectCategory} · Last updated{' '}
            {formatShortDate(project.updatedAt)} · Read-only client view
          </div>
        </div>
        <div className="divide-y" style={{ borderColor: 'rgba(23,43,58,0.08)' }}>
          {BRIEF_SECTIONS.map((section) => (
            <div key={section.key} className="px-6 py-5 sm:px-8">
              <div className="text-xs font-bold uppercase tracking-wide text-[#244A87] mb-1.5">
                {section.label}
              </div>
              <p className="text-sm leading-relaxed text-[#172B3A]/85 whitespace-pre-wrap">
                {brief[section.key] || 'To be specified'}
              </p>
            </div>
          ))}
        </div>
        <div className="px-6 py-5 sm:px-8 bg-[#FBF7EC] border-t border-[#172B3A]/10">
          <div className="text-xs font-bold text-[#172B3A]/70 mb-1">
            Original Client Request (Preserved Verbatim)
          </div>
          <p className="text-sm leading-relaxed text-[#172B3A]/80 whitespace-pre-wrap">
            {project.rawRequest || 'No original client request recorded.'}
          </p>
        </div>
      </article>
    </div>
  );
}

/* ================= Tab: Activity ================= */

function ActivityTab({
  project,
  theme,
  card,
  cardBorder,
}: {
  project: SavedAnalysis;
  theme: TabTheme;
  card: string;
  cardBorder: React.CSSProperties;
}) {
  const events = [...(project.activityLog ?? [])].sort(
    (a, b) => new Date(b.at).getTime() - new Date(a.at).getTime()
  );

  const actorColor = (actor: ProjectActivityEvent['actor']) =>
    actor === 'client'
      ? '#1E7A55'
      : actor === 'owner'
      ? '#244A87'
      : '#8A8FA8';

  return (
    <div className="space-y-6">
      <div
        className="rounded-2xl overflow-hidden shadow-[0_18px_40px_-20px_rgba(23,43,58,0.5)]"
      >
        <div className="px-6 py-7 sm:px-8" style={{ backgroundImage: theme.gradient }}>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
            Activity History
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm text-white/80">
            A read-only timeline of everything that happened on your shared
            project.
          </p>
        </div>
      </div>

      {events.length === 0 ? (
        <div className={`${card} text-center`} style={cardBorder}>
          <p className="text-sm text-[#172B3A]/65">
            No activity recorded for this project yet.
          </p>
        </div>
      ) : (
        <div className={`${card}`} style={cardBorder}>
          <ol className="relative border-l-2 border-[#3B3F8F]/20 ml-3 space-y-6">
            {events.map((event) => (
              <li key={event.id} className="ml-5">
                <span
                  className="absolute -left-[9px] mt-1 h-4 w-4 rounded-full border-2 border-white"
                  style={{ backgroundColor: actorColor(event.actor) }}
                />
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[10px] font-bold uppercase tracking-wide text-[#3B3F8F]">
                    {ACTIVITY_LABELS[event.type] ?? event.type}
                  </span>
                  <span className="text-[10px] text-[#172B3A]/45">
                    {new Date(event.at).toLocaleString('en-US', {
                      month: 'short',
                      day: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                  <span
                    className="rounded-full px-2 py-px text-[9px] font-bold uppercase tracking-wide"
                    style={{
                      background:
                        event.actor === 'client'
                          ? 'rgba(30,122,85,0.12)'
                          : event.actor === 'owner'
                          ? 'rgba(36,74,135,0.12)'
                          : 'rgba(138,143,168,0.15)',
                      color: actorColor(event.actor),
                    }}
                  >
                    {event.actor === 'client'
                      ? 'You'
                      : event.actor === 'owner'
                      ? 'Workspace Owner'
                      : 'System'}
                  </span>
                </div>
                <p className="mt-1 text-sm text-[#172B3A]/80 leading-relaxed">
                  {event.message}
                </p>
              </li>
            ))}
          </ol>
        </div>
      )}
    </div>
  );
}

/* ================= Tab: Change Requests ================= */

const CHANGE_REQUEST_STATUS_META: Record<
  ChangeRequestStatus,
  { label: string; classes: string }
> = {
  submitted: {
    label: 'Submitted',
    classes: 'bg-sky-100 text-sky-900 border-sky-300',
  },
  'under-review': {
    label: 'Under Review',
    classes: 'bg-amber-100 text-amber-900 border-amber-300',
  },
  'info-required': {
    label: 'Additional Information Required',
    classes: 'bg-orange-100 text-orange-900 border-orange-300',
  },
  accepted: {
    label: 'Accepted',
    classes: 'bg-emerald-100 text-emerald-800 border-emerald-300',
  },
  declined: {
    label: 'Declined',
    classes: 'bg-rose-100 text-rose-900 border-rose-300',
  },
};

function ChangesTab({
  project,
  theme,
  clientName,
  onSubmitChange,
  card,
  cardBorder,
}: {
  project: SavedAnalysis;
  theme: TabTheme;
  clientName?: string;
  onSubmitChange?: (requirementId: string, explanation: string) => void;
  card: string;
  cardBorder: React.CSSProperties;
}) {
  const [reqId, setReqId] = useState('');
  const [explanation, setExplanation] = useState('');
  const requests = [...(project.changeRequests ?? [])].sort(
    (a, b) =>
      new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
  );

  return (
    <div className="space-y-6">
      <div
        className="rounded-2xl overflow-hidden shadow-[0_18px_40px_-20px_rgba(23,43,58,0.5)]"
      >
        <div className="px-6 py-7 sm:px-8" style={{ backgroundImage: theme.gradient }}>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
            Scope Changes
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm text-white/80">
            Proposed modifications to project requirements. Your original
            request is never modified directly.
          </p>
        </div>
      </div>

      {onSubmitChange && project.requirements.length > 0 && (
        <div className={`${card}`} style={cardBorder}>
          <h2 className="text-base font-bold text-[#172B3A] mb-1">
            Propose a Scope Change
          </h2>
          <p className="text-xs text-[#172B3A]/60 mb-4">
            Describe the change you need. Your workspace owner will review it —
            your original request is never modified directly.
          </p>
          <form
            className="space-y-3"
            onSubmit={(e) => {
              e.preventDefault();
              if (!reqId || !explanation.trim()) return;
              onSubmitChange(reqId, explanation);
              setReqId('');
              setExplanation('');
            }}
          >
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wide text-[#172B3A]/55 mb-1.5">
                Related Requirement
              </label>
              <select
                value={reqId}
                onChange={(e) => setReqId(e.target.value)}
                required
                className="w-full rounded-xl border border-[#172B3A]/20 bg-white px-3.5 py-2.5 text-sm text-[#172B3A] focus:outline-none focus:ring-2 focus:ring-[#176B87]"
              >
                <option value="">Select a requirement…</option>
                {project.requirements.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.title}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wide text-[#172B3A]/55 mb-1.5">
                Explanation <span className="text-[#A8503C]">*</span>
              </label>
              <textarea
                value={explanation}
                onChange={(e) => setExplanation(e.target.value)}
                required
                rows={3}
                placeholder="e.g. We need the payment gateway to support UPI payments as well…"
                className="w-full resize-none rounded-xl border border-[#172B3A]/20 bg-white px-3.5 py-2.5 text-sm text-[#172B3A] placeholder:text-[#172B3A]/35 focus:outline-none focus:ring-2 focus:ring-[#176B87]"
              />
            </div>
            <button
              type="submit"
              disabled={!reqId || !explanation.trim()}
              className="inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-bold text-white transition-all hover:brightness-110 disabled:opacity-45 disabled:pointer-events-none cursor-pointer"
              style={{ background: 'linear-gradient(120deg,#A8503C,#C86B48)' }}
            >
              <Send className="w-4 h-4" />
              Submit Change Request
            </button>
          </form>
        </div>
      )}

      {requests.length === 0 ? (
        <div className={`${card} text-center`} style={cardBorder}>
          <p className="text-sm font-semibold text-[#172B3A]">
            No change requests yet.
          </p>
          <p className="mt-1.5 text-xs text-[#172B3A]/60 max-w-md mx-auto leading-relaxed">
            When you choose &ldquo;Request Change&rdquo; on a requirement in
            Requirement Review, or submit the form above, the request will
            appear here with its review status and your workspace owner&rsquo;s
            response.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {requests.map((cr) => {
            const meta =
              CHANGE_REQUEST_STATUS_META[cr.status] ??
              CHANGE_REQUEST_STATUS_META.submitted;
            return (
              <div key={cr.id} className={card} style={cardBorder}>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[10px] font-bold uppercase tracking-wide text-[#A8503C]">
                      {cr.requirementTitle ?? 'Requirement'}
                    </span>
                    <span className="text-[10px] text-[#172B3A]/45">
                      Submitted {formatShortDate(cr.submittedAt)}
                      {clientName ? ` by ${clientName}` : ''}
                    </span>
                  </div>
                  <span
                    className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${meta.classes}`}
                  >
                    {meta.label}
                  </span>
                </div>
                <p className="text-sm text-[#172B3A]/80 leading-relaxed">
                  &ldquo;{cr.explanation}&rdquo;
                </p>
                {cr.ownerResponse && (
                  <div className="mt-3 rounded-lg bg-[#EAF4F6] border border-[#176B87]/20 px-3 py-2.5">
                    <div className="text-[10px] font-bold uppercase tracking-wide text-[#176B87]">
                      Workspace Owner response
                      {cr.reviewedAt ? ` · ${formatShortDate(cr.reviewedAt)}` : ''}
                    </div>
                    <p className="mt-0.5 text-sm text-[#172B3A]/85">
                      {cr.ownerResponse}
                    </p>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

/* ================= Tab: Brief Versions ================= */

function VersionsTab({
  project,
  theme,
  card,
  cardBorder,
}: {
  project: SavedAnalysis;
  theme: TabTheme;
  card: string;
  cardBorder: React.CSSProperties;
}) {
  const versions = [...(project.briefVersions ?? [])].sort(
    (a, b) => b.version - a.version
  );
  const [comparePair, setComparePair] = useState<[number, number] | null>(null);

  const approvalLabel = (status?: string) =>
    status === 'approved'
      ? 'Approved'
      : status === 'changes-requested'
      ? 'Changes requested'
      : 'Awaiting review';

  const compareA = versions.find((v) => v.version === comparePair?.[0]);
  const compareB = versions.find((v) => v.version === comparePair?.[1]);

  return (
    <div className="space-y-6">
      <div
        className="rounded-2xl overflow-hidden shadow-[0_18px_40px_-20px_rgba(23,43,58,0.5)]"
      >
        <div className="px-6 py-7 sm:px-8" style={{ backgroundImage: theme.gradient }}>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
            Brief Versions
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm text-white/80">
            Every shared brief update is preserved. Compare versions to see what
            changed.
          </p>
        </div>
      </div>

      {versions.length === 0 ? (
        <div className={`${card} text-center`} style={cardBorder}>
          <p className="text-sm text-[#172B3A]/65">
            No brief versions recorded yet. A version is created when the
            project brief is first prepared and each time it is meaningfully
            updated.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {versions.map((v, idx) => (
            <div
              key={v.version}
              className={card}
              style={{
                ...cardBorder,
                borderColor:
                  idx === 0 ? 'rgba(40,85,166,0.4)' : cardBorder.borderColor,
              }}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="rounded-md bg-[#2855A6] text-white text-[10px] font-bold px-2 py-0.5">
                    v{v.version}
                  </span>
                  {idx === 0 && (
                    <span className="rounded-full bg-[#77C9B7]/30 border border-[#77C9B7] px-2 py-0.5 text-[10px] font-bold text-[#176B87]">
                      Latest
                    </span>
                  )}
                  <span className="text-xs font-bold text-[#172B3A]">
                    {v.summary}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] text-[#172B3A]/45">
                    {formatShortDate(v.at)}
                  </span>
                  <span className="rounded-full border border-[#2855A6]/30 px-2 py-0.5 text-[10px] font-bold text-[#2855A6]">
                    {approvalLabel(v.approvalStatus)}
                  </span>
                </div>
              </div>
              <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="rounded-lg bg-[#F7F3E4] border border-[#E8D9B0] px-3 py-2">
                  <span className="font-bold text-[#8A6A25]">Confirmed scope</span>
                  <p className="mt-1 text-[#172B3A]/75 whitespace-pre-wrap leading-relaxed">
                    {v.content.brief.confirmedScope ||
                      v.content.structuredBrief?.confirmedFeatures ||
                      '—'}
                  </p>
                </div>
                <div className="rounded-lg bg-[#EAF4F6] border border-[#176B87]/20 px-3 py-2">
                  <span className="font-bold text-[#176B87]">
                    Open decisions
                  </span>
                  <p className="mt-1 text-[#172B3A]/75 whitespace-pre-wrap leading-relaxed">
                    {v.content.brief.openDecisions ||
                      v.content.structuredBrief?.unresolvedDecisions ||
                      '—'}
                  </p>
                </div>
              </div>
              {versions.length > 1 && idx < versions.length - 1 && (
                <button
                  type="button"
                  onClick={() =>
                    setComparePair(
                      comparePair?.[0] === v.version && comparePair[1] === versions[idx + 1].version
                        ? null
                        : [v.version, versions[idx + 1].version]
                    )
                  }
                  className="mt-3 inline-flex items-center gap-1.5 text-xs font-bold text-[#2855A6] hover:underline cursor-pointer"
                >
                  <GitCompareArrows className="w-3.5 h-3.5" />
                  Compare v{v.version} with v{versions[idx + 1].version}
                </button>
              )}
            </div>
          ))}

          {compareA && compareB && (
            <div className={`${card}`} style={cardBorder}>
              <h3 className="text-sm font-bold text-[#172B3A] mb-3">
                Comparing v{compareB.version} → v{compareA.version}
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {[compareB, compareA].map((v) => (
                  <div
                    key={v.version}
                    className="rounded-xl border border-[#2855A6]/20 bg-[#FFF8EA]/50 p-4"
                  >
                    <div className="text-[10px] font-bold uppercase tracking-wide text-[#2855A6] mb-2">
                      Version {v.version} · {formatShortDate(v.at)}
                    </div>
                    <div className="space-y-2 text-xs text-[#172B3A]/80">
                      <p>
                        <span className="font-bold">Summary: </span>
                        {v.summary}
                      </p>
                      <p className="whitespace-pre-wrap leading-relaxed">
                        <span className="font-bold">Scope: </span>
                        {v.content.brief.confirmedScope || '—'}
                      </p>
                      <p className="whitespace-pre-wrap leading-relaxed">
                        <span className="font-bold">Open decisions: </span>
                        {v.content.brief.openDecisions || '—'}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/* ================= Tab: Notifications ================= */

const NOTIF_READ_KEY = (projectId: string) => `br-client-read-${projectId}`;

function loadReadIds(projectId: string): Set<string> {
  try {
    const raw = localStorage.getItem(NOTIF_READ_KEY(projectId));
    const arr = raw ? (JSON.parse(raw) as string[]) : [];
    return new Set(Array.isArray(arr) ? arr : []);
  } catch {
    return new Set();
  }
}

function notificationTarget(kind: string): string | null {
  switch (kind) {
    case 'new-questions':
      return 'clarifications';
    case 'change-request':
      return 'workspace';
    case 'brief-approval':
    case 'brief-update':
    case 'brief-changes':
      return 'brief';
    default:
      return null;
  }
}

function NotificationsTab({
  project,
  theme,
  card,
  cardBorder,
  onNavigate,
}: {
  project: SavedAnalysis;
  theme: TabTheme;
  card: string;
  cardBorder: React.CSSProperties;
  onNavigate?: (target: string) => void;
}) {
  const notifications = deriveClientNotifications(project);
  const [readIds, setReadIds] = useState<Set<string>>(() =>
    loadReadIds(project.id)
  );

  const markAllRead = () => {
    const next = new Set(notifications.map((n) => n.id));
    setReadIds(next);
    try {
      localStorage.setItem(NOTIF_READ_KEY(project.id), JSON.stringify([...next]));
    } catch {
      /* storage unavailable */
    }
  };

  const markRead = (id: string) => {
    const next = new Set(readIds);
    next.add(id);
    setReadIds(next);
    try {
      localStorage.setItem(NOTIF_READ_KEY(project.id), JSON.stringify([...next]));
    } catch {
      /* storage unavailable */
    }
  };

  const unreadCount = notifications.filter((n) => !readIds.has(n.id)).length;

  return (
    <div className="space-y-6">
      <div
        className="rounded-2xl overflow-hidden shadow-[0_18px_40px_-20px_rgba(23,43,58,0.5)]"
      >
        <div className="px-6 py-7 sm:px-8" style={{ backgroundImage: theme.gradient }}>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
            Notifications
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm text-white/80">
            Project-related updates generated from real events — never
            fabricated.
          </p>
        </div>
      </div>

      {notifications.length === 0 ? (
        <div className={`${card} text-center`} style={cardBorder}>
          <Bell className="w-8 h-8 mx-auto mb-3 text-[#176B87]/50" />
          <p className="text-sm text-[#172B3A]/65">
            No notifications yet. Updates about questions, brief versions,
            approvals and change requests will appear here.
          </p>
        </div>
      ) : (
        <div className={`${card}`} style={cardBorder}>
          <div className="flex items-center justify-between gap-2 mb-4">
            <div className="text-xs font-bold text-[#172B3A]/60">
              {unreadCount > 0
                ? `${unreadCount} unread notification${unreadCount === 1 ? '' : 's'}`
                : 'All notifications read'}
            </div>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={markAllRead}
                className="text-xs font-bold text-[#176B87] hover:underline cursor-pointer"
              >
                Mark all as read
              </button>
            )}
          </div>
          <ul className="space-y-3">
            {notifications.map((n) => {
              const unread = !readIds.has(n.id);
              const target = notificationTarget(n.kind);
              return (
                <li
                  key={n.id}
                  className={`flex items-start gap-3 rounded-xl border px-4 py-3 transition-colors ${
                    unread ? 'border-[#F4775B]/40 bg-[#FFF8F0]' : 'border-[#172B3A]/10 bg-[#FBF9F4]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => markRead(n.id)}
                    title={unread ? 'Mark as read' : 'Read'}
                    className={`mt-1.5 h-2.5 w-2.5 rounded-full shrink-0 border cursor-pointer ${
                      unread ? '' : 'border-transparent'
                    }`}
                    style={{
                      background:
                        n.kind === 'brief-approval'
                          ? '#1E7A55'
                          : n.kind === 'brief-update' || n.kind === 'brief-changes'
                          ? '#176B87'
                          : n.kind === 'change-request'
                          ? '#A8503C'
                          : '#8A5A12',
                      opacity: unread ? 1 : 0.35,
                    }}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-bold text-[#172B3A]">
                        {n.title}
                      </span>
                      <span className="text-[10px] text-[#172B3A]/45">
                        {new Date(n.at).toLocaleString('en-US', {
                          month: 'short',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                      {unread && (
                        <span className="text-[9px] font-bold uppercase tracking-wide rounded-full px-1.5 py-0.5" style={{ background: 'rgba(244,119,91,0.18)', color: '#A8503C' }}>
                          New
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 text-xs text-[#172B3A]/70 leading-relaxed">
                      {n.message}
                    </p>
                    {target && onNavigate && (
                      <button
                        type="button"
                        onClick={() => onNavigate(target)}
                        className="mt-1.5 text-[11px] font-bold text-[#176B87] hover:underline cursor-pointer"
                      >
                        Open section →
                      </button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}

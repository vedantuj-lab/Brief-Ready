import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ClipboardList,
  GitCompareArrows,
  Inbox,
  MessageSquareReply,
  RefreshCw,
} from 'lucide-react';
import { formatShortDate } from '../data/storage';
import { detectAllConflicts } from '../utils/conflicts';
import { deriveOwnerNotifications } from '../utils/notifications';
import type {
  ChangeRequest,
  ChangeRequestStatus,
  ProjectActivityEvent,
  SavedAnalysis,
} from '../types/brief';

interface CollaborationViewProps {
  analyses: SavedAnalysis[];
  onUpdateAnalysis: (updated: SavedAnalysis) => void;
  onOpenAnalysis: (id: string) => void;
  onOpenQuestions: (id: string) => void;
  onOpenHistory: (id: string) => void;
}

type CollabTab = 'responses' | 'decisions' | 'conflicts' | 'versions';

const TABS: Array<{ id: CollabTab; label: string; icon: React.ElementType }> = [
  { id: 'responses', label: 'Client Responses', icon: Inbox },
  { id: 'decisions', label: 'Pending Decisions', icon: ClipboardList },
  { id: 'conflicts', label: 'Conflict Detection', icon: AlertTriangle },
  { id: 'versions', label: 'Brief Versions', icon: GitCompareArrows },
];

const CHANGE_STATUS_META: Record<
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

function newEvent(
  analysis: SavedAnalysis,
  type: ProjectActivityEvent['type'],
  message: string,
  actor: ProjectActivityEvent['actor'] = 'owner'
): ProjectActivityEvent {
  return {
    id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    type,
    message,
    at: new Date().toISOString(),
    actor,
  };
}

function SectionCard({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="ws-page-card rounded-2xl p-6 space-y-4">
      <div>
        <h2 className="text-base font-bold text-[#18211F]">{title}</h2>
        {subtitle && (
          <p className="mt-0.5 text-xs text-[#18211F]/60">{subtitle}</p>
        )}
      </div>
      {children}
    </div>
  );
}

export const CollaborationView: React.FC<CollaborationViewProps> = ({
  analyses,
  onUpdateAnalysis,
  onOpenAnalysis,
  onOpenQuestions,
  onOpenHistory,
}) => {
  const [tab, setTab] = useState<CollabTab>('responses');
  const [crDrafts, setCrDrafts] = useState<Record<string, string>>({});
  const [crStatuses, setCrStatuses] = useState<Record<string, ChangeRequestStatus>>({});

  const notifications = useMemo(() => deriveOwnerNotifications(analyses), [analyses]);
  const conflicts = useMemo(() => detectAllConflicts(analyses), [analyses]);

  const pendingDecisions = useMemo(() => {
    const items: Array<{
      project: SavedAnalysis;
      requirementId: string;
      title: string;
      detail: string;
      category: 'unclear' | 'missing';
    }> = [];
    for (const p of analyses) {
      for (const r of p.requirements) {
        if (r.category === 'missing' || r.category === 'unclear') {
          items.push({
            project: p,
            requirementId: r.id,
            title: r.title,
            detail: r.detail,
            category: r.category,
          });
        }
      }
    }
    return items;
  }, [analyses]);

  const answeredQuestions = useMemo(() => {
    const items: Array<{
      project: SavedAnalysis;
      questionId: string;
      question: string;
      relatedTo: string;
      answer: string;
      submittedAt: string;
      reviewedAt?: string;
    }> = [];
    for (const p of analyses) {
      for (const q of p.questions) {
        if (q.clientResponse) {
          items.push({
            project: p,
            questionId: q.id,
            question: q.question,
            relatedTo: q.relatedTo,
            answer: q.clientResponse.answer,
            submittedAt: q.clientResponse.submittedAt,
            reviewedAt: q.clientResponse.reviewedAt,
          });
        }
      }
    }
    return items.sort(
      (a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime()
    );
  }, [analyses]);

  const changeRequests = useMemo(() => {
    const items: Array<{ project: SavedAnalysis; request: ChangeRequest }> = [];
    for (const p of analyses) {
      for (const cr of p.changeRequests ?? []) {
        items.push({ project: p, request: cr });
      }
    }
    return items.sort(
      (a, b) =>
        new Date(b.request.updatedAt).getTime() -
        new Date(a.request.updatedAt).getTime()
    );
  }, [analyses]);

  const versionedProjects = useMemo(
    () => analyses.filter((a) => (a.briefVersions ?? []).length > 0),
    [analyses]
  );

  /* ---------- actions ---------- */

  const persist = (next: SavedAnalysis, event?: ProjectActivityEvent) => {
    onUpdateAnalysis({
      ...next,
      activityLog: event
        ? [...(next.activityLog ?? []), event]
        : next.activityLog,
      updatedAt: new Date().toISOString(),
    });
  };

  const markAnswerReviewed = (
    project: SavedAnalysis,
    questionId: string
  ) => {
    const now = new Date().toISOString();
    persist(
      {
        ...project,
        questions: project.questions.map((q) =>
          q.id === questionId && q.clientResponse
            ? {
                ...q,
                clientResponse: { ...q.clientResponse, reviewedAt: now },
              }
            : q
        ),
      },
      newEvent(
        project,
        'requirement-reviewed',
        'Client clarification response marked as reviewed.'
      )
    );
  };

  const saveChangeRequestReview = (
    project: SavedAnalysis,
    request: ChangeRequest
  ) => {
    const status = crStatuses[request.id] ?? request.status;
    const response = (crDrafts[request.id] ?? '').trim();
    const now = new Date().toISOString();
    persist(
      {
        ...project,
        changeRequests: (project.changeRequests ?? []).map((cr) =>
          cr.id === request.id
            ? {
                ...cr,
                status,
                ownerResponse: response || cr.ownerResponse,
                reviewedAt: now,
                updatedAt: now,
              }
            : cr
        ),
      },
      newEvent(
        project,
        'change-request-reviewed',
        `Change request ${status === 'accepted' ? 'accepted' : status === 'declined' ? 'declined' : 'updated'}: ${request.requirementTitle ?? 'requirement'}.`
      )
    );
  };

  /* ---------- render ---------- */

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-6">
      {/* Header */}
      <div className="ws-page-card rounded-2xl px-6 sm:px-8 py-7 relative overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-20 -right-16 w-72 h-72 rounded-full opacity-30 blur-3xl"
          style={{ background: '#286653' }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 right-32 w-56 h-56 rounded-full opacity-25 blur-3xl"
          style={{ background: '#C86B48' }}
        />
        <div className="relative">
          <span
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-[0.16em] mb-3"
            style={{
              background: 'rgba(40,102,83,0.12)',
              color: '#286653',
              border: '1px solid rgba(40,102,83,0.3)',
            }}
          >
            <MessageSquareReply className="w-3 h-3" />
            Owner Workspace
          </span>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#18211F]">
            Collaboration Hub
          </h1>
          <p className="mt-1.5 text-sm text-[#18211F]/70 max-w-2xl">
            Client responses, pending decisions, conflict checks and brief
            version history — all derived from your shared project records.
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        {TABS.map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          const badge =
            t.id === 'responses'
              ? answeredQuestions.filter((a) => !a.reviewedAt).length +
                changeRequests.filter((c) =>
                  ['submitted', 'under-review', 'info-required'].includes(
                    c.request.status
                  )
                ).length
              : t.id === 'decisions'
              ? pendingDecisions.length
              : t.id === 'conflicts'
              ? conflicts.length
              : 0;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold border transition-all cursor-pointer ${
                active
                  ? 'text-white border-transparent'
                  : 'bg-white text-[#18211F]/70 border-[#18211F]/15 hover:border-[#286653]/40'
              }`}
              style={
                active
                  ? { background: 'linear-gradient(120deg,#286653,#1E7A55)' }
                  : undefined
              }
            >
              <Icon className="w-3.5 h-3.5" />
              {t.label}
              {badge > 0 && (
                <span className="rounded-full bg-[#C86B48] text-white text-[10px] font-bold px-1.5 py-0.5">
                  {badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Notifications strip */}
      {notifications.length > 0 && (
        <SectionCard
          title="Notifications"
          subtitle="Generated from real project events only."
        >
          <ul className="space-y-2">
            {notifications.slice(0, 8).map((n) => (
              <li
                key={n.id}
                className="flex items-start gap-3 rounded-xl border border-[#18211F]/10 bg-[#F7F5F0]/60 px-4 py-3"
              >
                <span
                  className="mt-1.5 h-2 w-2 rounded-full shrink-0"
                  style={{ background: '#286653' }}
                />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-bold text-[#18211F]">
                      {n.title}
                    </span>
                    <span className="text-[10px] text-[#18211F]/45">
                      {n.projectName} · {formatShortDate(n.at)}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-[#18211F]/70 leading-relaxed">
                    {n.message}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenAnalysis(n.projectId)}
                  className="shrink-0 text-[11px] font-bold text-[#286653] hover:underline cursor-pointer"
                >
                  Open project
                </button>
              </li>
            ))}
          </ul>
        </SectionCard>
      )}

      {/* TAB: Client Responses */}
      {tab === 'responses' && (
        <div className="space-y-6">
          <SectionCard
            title="Client Response Inbox"
            subtitle="Clarification answers and change requests submitted by the client. Unreviewed answers are never treated as approved requirements."
          >
            {answeredQuestions.length === 0 && changeRequests.length === 0 ? (
              <p className="text-sm text-[#18211F]/60 py-6 text-center">
                No client responses yet. Answers and change requests will appear
                here when the client submits them.
              </p>
            ) : (
              <div className="space-y-4">
                {answeredQuestions.map((item) => {
                  const reviewed = Boolean(item.reviewedAt);
                  return (
                    <div
                      key={`${item.project.id}-${item.questionId}`}
                      className="rounded-xl border border-[#18211F]/10 bg-white p-5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-[10px] font-bold uppercase tracking-wide text-[#286653]">
                            {item.project.projectName}
                          </span>
                          <span className="text-[10px] text-[#18211F]/45">
                            {formatShortDate(item.submittedAt)}
                          </span>
                        </div>
                        <span
                          className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${
                            reviewed
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : 'bg-amber-50 text-amber-800 border-amber-200'
                          }`}
                        >
                          {reviewed ? 'Reviewed' : 'Awaiting Review'}
                        </span>
                      </div>
                      <p className="text-sm font-bold text-[#18211F]">
                        {item.question}
                      </p>
                      <p className="mt-0.5 text-[11px] text-[#18211F]/55">
                        Related: {item.relatedTo}
                      </p>
                      <div className="mt-3 rounded-lg bg-[#EAF4F6] border border-[#176B87]/20 px-3 py-2.5">
                        <div className="text-[10px] font-bold uppercase tracking-wide text-[#176B87]">
                          Client response
                        </div>
                        <p className="mt-0.5 text-sm text-[#18211F]/85">
                          &ldquo;{item.answer}&rdquo;
                        </p>
                      </div>
                      <div className="mt-3 flex flex-wrap gap-2">
                        {!reviewed && (
                          <button
                            type="button"
                            onClick={() =>
                              markAnswerReviewed(item.project, item.questionId)
                            }
                            className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-bold text-white bg-[#286653] hover:bg-[#1E5C46] cursor-pointer"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Mark Reviewed
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onOpenHistory(item.project.id)}
                          className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-bold text-[#286653] bg-[#286653]/10 border border-[#286653]/25 hover:bg-[#286653]/20 cursor-pointer"
                        >
                          Update requirement in History
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}

                {changeRequests.map(({ project, request }) => {
                  const meta =
                    CHANGE_STATUS_META[request.status] ??
                    CHANGE_STATUS_META.submitted;
                  const draft = crDrafts[request.id] ?? '';
                  const status = crStatuses[request.id] ?? request.status;
                  return (
                    <div
                      key={`${project.id}-${request.id}`}
                      className="rounded-xl border border-[#C86B48]/30 bg-[#FFF4E6]/50 p-5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-[10px] font-bold uppercase tracking-wide text-[#A8503C]">
                            Change Request · {project.projectName}
                          </span>
                          <span className="text-[10px] text-[#18211F]/45">
                            {formatShortDate(request.submittedAt)}
                          </span>
                        </div>
                        <span
                          className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${meta.classes}`}
                        >
                          {meta.label}
                        </span>
                      </div>
                      <p className="text-sm font-bold text-[#18211F]">
                        {request.requirementTitle ?? 'Requirement'}
                      </p>
                      <p className="mt-1 text-sm text-[#18211F]/80 leading-relaxed">
                        &ldquo;{request.explanation}&rdquo;
                      </p>
                      {request.ownerResponse && (
                        <p className="mt-2 text-xs text-[#18211F]/65">
                          <span className="font-bold">Your response: </span>
                          {request.ownerResponse}
                        </p>
                      )}
                      <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-[10px] font-bold uppercase tracking-wide text-[#18211F]/55 mb-1">
                            Review status
                          </label>
                          <select
                            value={status}
                            onChange={(e) =>
                              setCrStatuses((d) => ({
                                ...d,
                                [request.id]: e.target.value as ChangeRequestStatus,
                              }))
                            }
                            className="w-full rounded-lg border border-[#18211F]/15 bg-white px-3 py-2 text-xs font-semibold text-[#18211F]"
                          >
                            {Object.entries(CHANGE_STATUS_META).map(
                              ([value, m]) => (
                                <option key={value} value={value}>
                                  {m.label}
                                </option>
                              )
                            )}
                          </select>
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold uppercase tracking-wide text-[#18211F]/55 mb-1">
                            Response to client (optional)
                          </label>
                          <input
                            type="text"
                            value={draft}
                            onChange={(e) =>
                              setCrDrafts((d) => ({
                                ...d,
                                [request.id]: e.target.value,
                              }))
                            }
                            placeholder="e.g. Accepted — will update the brief."
                            className="w-full rounded-lg border border-[#18211F]/15 bg-white px-3 py-2 text-xs text-[#18211F]"
                          />
                        </div>
                      </div>
                      <div className="mt-3 flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => saveChangeRequestReview(project, request)}
                          className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-bold text-white bg-[#C86B48] hover:bg-[#A8503C] cursor-pointer"
                        >
                          <RefreshCw className="w-3.5 h-3.5" />
                          Save Review
                        </button>
                        <button
                          type="button"
                          onClick={() => onOpenQuestions(project.id)}
                          className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-bold text-[#286653] bg-[#286653]/10 border border-[#286653]/25 hover:bg-[#286653]/20 cursor-pointer"
                        >
                          Open project questions
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </SectionCard>
        </div>
      )}

      {/* TAB: Pending Decisions */}
      {tab === 'decisions' && (
        <SectionCard
          title="Pending Decisions Tracker"
          subtitle={`${pendingDecisions.length} outstanding decision${pendingDecisions.length === 1 ? '' : 's'} across ${analyses.length} project${analyses.length === 1 ? '' : 's'}. Derived from actual requirement records.`}
        >
          {pendingDecisions.length === 0 ? (
            <p className="text-sm text-[#18211F]/60 py-6 text-center">
              No pending decisions — every requirement has been specified or
              clarified.
            </p>
          ) : (
            <div className="space-y-4">
              {analyses.map((project) => {
                const items = pendingDecisions.filter(
                  (d) => d.project.id === project.id
                );
                if (items.length === 0) return null;
                return (
                  <div
                    key={project.id}
                    className="rounded-xl border border-[#18211F]/10 bg-white p-5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                      <div>
                        <div className="text-sm font-bold text-[#18211F]">
                          {project.projectName}
                        </div>
                        <div className="text-[11px] text-[#18211F]/55">
                          {items.length} outstanding
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onOpenAnalysis(project.id)}
                        className="inline-flex items-center gap-1 text-xs font-bold text-[#286653] hover:underline cursor-pointer"
                      >
                        Open project <ArrowRight className="w-3 h-3" />
                      </button>
                    </div>
                    <ul className="space-y-2">
                      {items.map((d) => (
                        <li
                          key={d.requirementId}
                          className="flex items-start gap-2.5 text-sm"
                        >
                          <span
                            className={`mt-1.5 h-2 w-2 rounded-full shrink-0 ${
                              d.category === 'missing'
                                ? 'bg-[#C86B48]'
                                : 'bg-[#E5B94F]'
                            }`}
                          />
                          <div>
                            <span className="font-bold text-[#18211F]">
                              {d.title}
                            </span>
                            <span className="text-[#18211F]/65">
                              {' '}
                              — {d.detail}
                            </span>
                          </div>
                        </li>
                      ))}
                    </ul>
                  </div>
                );
              })}
            </div>
          )}
        </SectionCard>
      )}

      {/* TAB: Conflicts */}
      {tab === 'conflicts' && (
        <SectionCard
          title="Requirement Conflict Detection"
          subtitle="Potentially contradictory statements found across the original request, context, client answers and updates. Advisory only — every finding requires your review and is never auto-resolved."
        >
          {conflicts.length === 0 ? (
            <p className="text-sm text-[#18211F]/60 py-6 text-center">
              No potential conflicts detected in the recorded project
              statements.
            </p>
          ) : (
            <div className="space-y-4">
              {conflicts.map((c) => (
                <div
                  key={c.id}
                  className="rounded-xl border border-[#C86B48]/40 bg-[#FFF4E6]/60 p-5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                    <div className="flex items-center gap-2">
                      <AlertTriangle className="w-4 h-4 text-[#A8503C]" />
                      <span className="text-sm font-bold text-[#18211F]">
                        {c.projectName}
                      </span>
                    </div>
                    <span className="rounded-full border border-[#C86B48]/50 bg-[#F28C78]/20 px-2.5 py-0.5 text-[10px] font-bold text-[#A8503C]">
                      Requires owner review
                    </span>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div className="rounded-lg bg-white border border-[#18211F]/10 p-3.5">
                      <div className="text-[10px] font-bold uppercase tracking-wide text-[#18211F]/50 mb-1">
                        Statement A · {c.sourceA}
                      </div>
                      <p className="text-sm text-[#18211F]/85 leading-relaxed">
                        &ldquo;{c.statementA}&rdquo;
                      </p>
                    </div>
                    <div className="rounded-lg bg-white border border-[#B4553F]/30 p-3.5">
                      <div className="text-[10px] font-bold uppercase tracking-wide text-[#A8503C]/70 mb-1">
                        Statement B · {c.sourceB}
                      </div>
                      <p className="text-sm text-[#18211F]/85 leading-relaxed">
                        &ldquo;{c.statementB}&rdquo;
                      </p>
                    </div>
                  </div>
                  <p className="mt-3 text-xs text-[#18211F]/70 leading-relaxed">
                    <span className="font-bold">Why this may conflict: </span>
                    {c.explanation}
                  </p>
                  <div className="mt-2 rounded-lg border border-dashed border-[#C8B6E2] bg-[#C8B6E2]/15 px-3 py-2">
                    <div className="text-[10px] font-bold uppercase tracking-wide text-[#56345C]">
                      Suggested clarification question
                    </div>
                    <p className="text-xs text-[#56345C]/90 mt-0.5">
                      {c.suggestedQuestion}
                    </p>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => onOpenQuestions(c.projectId)}
                      className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-bold text-white bg-[#C86B48] hover:bg-[#A8503C] cursor-pointer"
                    >
                      Ask the client
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenAnalysis(c.projectId)}
                      className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-bold text-[#286653] bg-[#286653]/10 border border-[#286653]/25 hover:bg-[#286653]/20 cursor-pointer"
                    >
                      Review in results
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </SectionCard>
      )}

      {/* TAB: Brief Versions */}
      {tab === 'versions' && (
        <SectionCard
          title="Brief Version Tracking"
          subtitle="Every meaningful brief update is preserved as an immutable version. Approved historical versions are never overwritten."
        >
          {versionedProjects.length === 0 ? (
            <p className="text-sm text-[#18211F]/60 py-6 text-center">
              No brief versions recorded yet. Versions are created automatically
              when a project brief is generated or updated.
            </p>
          ) : (
            <div className="space-y-6">
              {versionedProjects.map((project) => {
                const versions = [...(project.briefVersions ?? [])].sort(
                  (a, b) => b.version - a.version
                );
                return (
                  <div
                    key={project.id}
                    className="rounded-xl border border-[#244A87]/20 bg-white p-5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                      <div>
                        <div className="text-sm font-bold text-[#18211F]">
                          {project.projectName}
                        </div>
                        <div className="text-[11px] text-[#18211F]/55">
                          {versions.length} version
                          {versions.length === 1 ? '' : 's'}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onOpenAnalysis(project.id)}
                        className="text-[11px] font-bold text-[#244A87] hover:underline cursor-pointer"
                      >
                        Open project
                      </button>
                    </div>
                    <div className="space-y-3">
                      {versions.map((v, idx) => (
                        <div
                          key={v.version}
                          className="rounded-lg border border-[#244A87]/15 bg-[#FFF8EA]/60 px-4 py-3"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <span className="rounded-md bg-[#244A87] text-white text-[10px] font-bold px-2 py-0.5">
                                v{v.version}
                              </span>
                              <span className="text-xs font-bold text-[#18211F]">
                                {v.summary}
                              </span>
                            </div>
                            <div className="flex items-center gap-2 text-[10px] text-[#18211F]/55">
                              <span>{formatShortDate(v.at)}</span>
                              <span className="rounded-full border border-[#244A87]/30 px-2 py-0.5 font-bold text-[#244A87]">
                                {v.approvalStatus === 'approved'
                                  ? 'Approved'
                                  : v.approvalStatus === 'changes-requested'
                                  ? 'Changes requested'
                                  : 'Awaiting review'}
                              </span>
                            </div>
                          </div>
                          <p className="mt-1.5 text-[11px] text-[#18211F]/55">
                            Updated by {v.by === 'system' ? 'system sync' : v.by} ·{' '}
                            {v.content.brief.projectTitle}
                          </p>
                          {idx === 0 && versions.length > 1 && (
                            <div className="mt-3 pt-3 border-t border-[#244A87]/10">
                              <div className="text-[10px] font-bold uppercase tracking-wide text-[#8A5A2E] mb-2">
                                Compare with previous version
                              </div>
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                <div className="rounded-md bg-white border border-[#18211F]/10 p-3">
                                  <div className="text-[10px] font-bold text-[#18211F]/50 mb-1">
                                    v{versions[1].version} ·{' '}
                                    {versions[1].summary}
                                  </div>
                                  <p className="text-[11px] text-[#18211F]/70 whitespace-pre-wrap leading-relaxed line-clamp-6">
                                    {versions[1].content.brief.confirmedScope ||
                                      versions[1].content.structuredBrief
                                        ?.confirmedFeatures ||
                                      '—'}
                                  </p>
                                </div>
                                <div className="rounded-md bg-white border border-[#244A87]/30 p-3">
                                  <div className="text-[10px] font-bold text-[#244A87] mb-1">
                                    v{v.version} · {v.summary}
                                  </div>
                                  <p className="text-[11px] text-[#18211F]/75 whitespace-pre-wrap leading-relaxed line-clamp-6">
                                    {v.content.brief.confirmedScope ||
                                      v.content.structuredBrief
                                        ?.confirmedFeatures ||
                                      '—'}
                                  </p>
                                </div>
                              </div>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </SectionCard>
      )}
    </div>
  );
};

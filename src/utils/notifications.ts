import type {
  ChangeRequestStatus,
  SavedAnalysis,
} from '../types/brief';
import { latestBriefVersion } from './briefVersions';

export interface DerivedNotification {
  id: string;
  kind:
    | 'client-response'
    | 'change-request'
    | 'brief-update'
    | 'brief-approval'
    | 'brief-changes'
    | 'new-questions'
    | 'link-issue';
  title: string;
  message: string;
  at: string;
  projectId: string;
  projectName: string;
}

const OPEN_CHANGE_STATUSES: ChangeRequestStatus[] = [
  'submitted',
  'under-review',
  'info-required',
];

/**
 * Derives Workspace Owner notifications strictly from real stored events:
 * unanswered-then-answered client responses, open change requests, brief
 * approvals/change requests and brief version updates. Nothing is fabricated.
 */
export function deriveOwnerNotifications(
  analyses: SavedAnalysis[]
): DerivedNotification[] {
  const items: DerivedNotification[] = [];

  for (const project of analyses) {
    // Client clarification answers awaiting owner review
    for (const q of project.questions) {
      if (q.clientResponse && !q.clientResponse.reviewedAt) {
        items.push({
          id: `notif-${project.id}-answer-${q.id}`,
          kind: 'client-response',
          title: 'New client response',
          message: `"${q.question.slice(0, 90)}${q.question.length > 90 ? '…' : ''}" — awaiting your review.`,
          at: q.clientResponse.submittedAt,
          projectId: project.id,
          projectName: project.projectName,
        });
      }
    }

    // Open change requests
    for (const cr of project.changeRequests ?? []) {
      if (OPEN_CHANGE_STATUSES.includes(cr.status)) {
        items.push({
          id: `notif-${project.id}-cr-${cr.id}`,
          kind: 'change-request',
          title: 'Change request needs review',
          message: `${cr.requirementTitle ?? 'Requirement'}: "${cr.explanation.slice(0, 80)}${cr.explanation.length > 80 ? '…' : ''}"`,
          at: cr.updatedAt,
          projectId: project.id,
          projectName: project.projectName,
        });
      }
    }

    // Brief decisions
    if (project.briefApproval?.status === 'approved' && project.briefApproval.at) {
      items.push({
        id: `notif-${project.id}-approved`,
        kind: 'brief-approval',
        title: 'Brief approved by client',
        message: 'The client approved the project brief.',
        at: project.briefApproval.at,
        projectId: project.id,
        projectName: project.projectName,
      });
    }
    if (
      project.briefApproval?.status === 'changes-requested' &&
      project.briefApproval.at
    ) {
      items.push({
        id: `notif-${project.id}-brief-changes`,
        kind: 'brief-changes',
        title: 'Client requested brief changes',
        message: project.briefApproval.note
          ? `"${project.briefApproval.note.slice(0, 90)}${project.briefApproval.note.length > 90 ? '…' : ''}"`
          : 'The client requested changes to the project brief.',
        at: project.briefApproval.at,
        projectId: project.id,
        projectName: project.projectName,
      });
    }

    // Client-reported broken/inaccessible deployment links
    for (const ev of project.activityLog ?? []) {
      if (ev.type === 'link-issue-reported' && ev.actor === 'client') {
        items.push({
          id: `notif-${project.id}-linkissue-${ev.id}`,
          kind: 'link-issue',
          title: 'Client reported a link issue',
          message: ev.message,
          at: ev.at,
          projectId: project.id,
          projectName: project.projectName,
        });
      }
    }

    // Brief version updates (only versions after the initial share)
    const versions = project.briefVersions ?? [];
    if (versions.length > 1) {
      const latest = versions[versions.length - 1];
      items.push({
        id: `notif-${project.id}-brief-v${latest.version}`,
        kind: 'brief-update',
        title: `Brief updated to v${latest.version}`,
        message: latest.summary,
        at: latest.at,
        projectId: project.id,
        projectName: project.projectName,
      });
    }
  }

  return items.sort(
    (a, b) => new Date(b.at).getTime() - new Date(a.at).getTime()
  );
}

/**
 * Derives Client Portal notifications for ONE authorised project from real
 * events only: unanswered questions, brief awaiting approval, brief version
 * updates shared after the project was shared, and reviewed change requests.
 */
export function deriveClientNotifications(
  project: SavedAnalysis
): DerivedNotification[] {
  const items: DerivedNotification[] = [];
  const sharedAt = project.sharedAt
    ? new Date(project.sharedAt).getTime()
    : 0;

  const openQuestions = project.questions.filter((q) => !q.clientResponse);
  if (openQuestions.length > 0) {
    const latestQ = openQuestions[openQuestions.length - 1];
    items.push({
      id: `cnotif-${project.id}-questions`,
      kind: 'new-questions',
      title: 'Clarification questions available',
      message: `${openQuestions.length} question${openQuestions.length === 1 ? '' : 's'} awaiting your response${latestQ ? ` — latest: "${latestQ.question.slice(0, 70)}${latestQ.question.length > 70 ? '…' : ''}"` : ''}.`,
      at: project.updatedAt,
      projectId: project.id,
      projectName: project.projectName,
    });
  }

  // Brief awaiting client approval
  if (!project.briefApproval || project.briefApproval.status === 'awaiting-review') {
    const latest = latestBriefVersion(project);
    items.push({
      id: `cnotif-${project.id}-awaiting-approval`,
      kind: 'brief-approval',
      title: 'Brief awaiting your approval',
      message: `Review the latest brief${latest ? ` (v${latest.version})` : ''} and approve it or request changes.`,
      at: latest?.at ?? project.updatedAt,
      projectId: project.id,
      projectName: project.projectName,
    });
  }

  // Brief versions shared after the project was shared with the client
  for (const v of project.briefVersions ?? []) {
    if (new Date(v.at).getTime() > sharedAt && v.version > 1) {
      items.push({
        id: `cnotif-${project.id}-brief-v${v.version}`,
        kind: 'brief-update',
        title: `Project brief updated — v${v.version}`,
        message: v.summary,
        at: v.at,
        projectId: project.id,
        projectName: project.projectName,
      });
    }
  }

  // Reviewed change requests
  for (const cr of project.changeRequests ?? []) {
    if (cr.status !== 'submitted' && cr.reviewedAt) {
      items.push({
        id: `cnotif-${project.id}-cr-${cr.id}`,
        kind: 'change-request',
        title: 'Your change request was reviewed',
        message: `Status: ${cr.status.replace('-', ' ')}.${cr.ownerResponse ? ` Owner response: "${cr.ownerResponse.slice(0, 80)}${cr.ownerResponse.length > 80 ? '…' : ''}"` : ''}`,
        at: cr.reviewedAt,
        projectId: project.id,
        projectName: project.projectName,
      });
    }
  }

  // Client's own brief decision confirmations are not notifications.
  return items.sort(
    (a, b) => new Date(b.at).getTime() - new Date(a.at).getTime()
  );
}

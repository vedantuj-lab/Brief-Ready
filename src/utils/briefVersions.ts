import type {
  BriefVersion,
  BriefVersionSnapshot,
  SavedAnalysis,
} from '../types/brief';

function snapshotKey(content: BriefVersionSnapshot | undefined): string {
  if (!content) return '';
  return JSON.stringify({
    b: content.brief,
    sb: content.structuredBrief ?? null,
  });
}

function currentSnapshot(analysis: SavedAnalysis): BriefVersionSnapshot {
  return {
    brief: analysis.brief,
    structuredBrief: analysis.structuredBrief,
  };
}

/**
 * Applies brief-version tracking to an updated analysis record.
 *
 * Rules:
 * - First time a record with brief content is seen → version 1 is created.
 * - Whenever the brief content (editable brief or structured brief) changes
 *   relative to the previous stored record → a new version is appended that
 *   captures the NEW content. Historical versions are never mutated.
 * - Unrelated updates (answers, reviews, status) do not create versions.
 */
export function applyBriefVersioning(
  previous: SavedAnalysis | undefined,
  next: SavedAnalysis,
  actor: BriefVersion['by'] = 'system'
): SavedAnalysis {
  const hasContent = Boolean(next.brief || next.structuredBrief);
  if (!hasContent) return next;

  const versions = [...(next.briefVersions ?? [])];
  const nextKey = snapshotKey(currentSnapshot(next));

  // No previous record (brand-new analysis) → establish version 1.
  if (!previous) {
    if (versions.length === 0) {
      versions.push({
        version: 1,
        at: next.updatedAt || new Date().toISOString(),
        by: 'system',
        summary: 'Initial project brief generated.',
        content: currentSnapshot(next),
        approvalStatus: next.briefApproval?.status ?? 'awaiting-review',
      });
      return { ...next, briefVersions: versions };
    }
    return next;
  }

  const prevKey = snapshotKey(currentSnapshot(previous));
  if (prevKey === nextKey) {
    // Brief content unchanged — keep content versions untouched, but stamp
    // approval-status drift onto the latest version (metadata only).
    const currentApproval = next.briefApproval?.status ?? 'awaiting-review';
    if (
      versions.length > 0 &&
      versions[versions.length - 1].approvalStatus !== currentApproval
    ) {
      versions[versions.length - 1] = {
        ...versions[versions.length - 1],
        approvalStatus: next.briefApproval?.status,
      };
      return { ...next, briefVersions: versions };
    }
    return next.briefVersions ? next : { ...next, briefVersions: versions };
  }

  const latest = versions[versions.length - 1];
  if (latest && snapshotKey(latest.content) === nextKey) {
    return next; // already recorded (idempotent re-save)
  }

  const versionNumber = versions.length + 1;
  const summary =
    actor === 'client'
      ? 'Brief content updated.'
      : versions.length === 0
      ? 'Initial project brief generated.'
      : 'Brief content updated after requirement changes.';

  versions.push({
    version: versionNumber,
    at: next.updatedAt || new Date().toISOString(),
    by: actor,
    summary,
    content: currentSnapshot(next),
    approvalStatus: next.briefApproval?.status ?? 'awaiting-review',
  });

  return { ...next, briefVersions: versions };
}

export function latestBriefVersion(
  analysis: SavedAnalysis
): BriefVersion | undefined {
  const versions = analysis.briefVersions ?? [];
  return versions[versions.length - 1];
}

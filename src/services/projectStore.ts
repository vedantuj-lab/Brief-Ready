/**
 * Persistent project store (cloud mode).
 *
 * Reads: direct PostgREST SELECT with the user's Supabase JWT — RLS decides
 * which rows are visible (owner: own projects; client: shared projects).
 * Writes: always through the FastAPI backend (/api/project/*) which verifies
 * the JWT and enforces owner/client permissions server-side.
 *
 * When Supabase env vars are absent the app stays in local demo mode and
 * every function here is a no-op — callers must check isCloudConfigured().
 */

import type { SavedAnalysis } from '../types/brief';
import { apiUrl } from './apiBase';
import {
  getCloudAccessToken,
  isCloudConfigured,
  supabaseAnonKey,
  supabaseUrl,
} from './cloudAuth';

export { isCloudConfigured };

const MIGRATION_FLAG_KEY = 'briefready_cloud_migration_v1';

interface ProjectRow {
  id: string;
  data: SavedAnalysis;
  updated_at?: string;
}

async function authedHeaders(): Promise<Record<string, string> | null> {
  const token = await getCloudAccessToken();
  if (!token) return null;
  return {
    apikey: supabaseAnonKey(),
    Authorization: `Bearer ${token}`,
    'Content-Type': 'application/json',
  };
}

/** Fetch every project visible to the current user (RLS-filtered). */
export async function fetchCloudProjects(): Promise<SavedAnalysis[]> {
  const headers = await authedHeaders();
  if (!headers) return [];
  const res = await fetch(
    `${supabaseUrl()}/rest/v1/projects?select=data&order=updated_at.desc`,
    { headers }
  );
  if (!res.ok) return [];
  const rows = (await res.json()) as ProjectRow[];
  return rows
    .map((r) => r.data)
    .filter((d): d is SavedAnalysis => Boolean(d && typeof d === 'object' && d.id));
}

/** Owner upserts a full project document through the authorised backend. */
export async function cloudSaveProject(
  analysis: SavedAnalysis
): Promise<SavedAnalysis | null> {
  const token = await getCloudAccessToken();
  if (!token) return null;
  try {
    const res = await fetch(apiUrl('/api/project/save'), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ analysis }),
    });
    if (!res.ok) return null;
    const data = await res.json();
    return (data?.analysis as SavedAnalysis) ?? null;
  } catch {
    return null;
  }
}

/** Client submits a mutated document; backend whitelist-merges safe fields. */
export async function cloudClientAction(
  projectId: string,
  analysis: SavedAnalysis
): Promise<SavedAnalysis | null> {
  const token = await getCloudAccessToken();
  if (!token) return null;
  try {
    const res = await fetch(apiUrl('/api/project/action'), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ project_id: projectId, analysis }),
    });
    if (!res.ok) return null;
    const data = await res.json();
    return (data?.analysis as SavedAnalysis) ?? null;
  } catch {
    return null;
  }
}

/** Owner deletes a project row (RLS restricts to own projects). */
export async function cloudDeleteProject(id: string): Promise<boolean> {
  const headers = await authedHeaders();
  if (!headers) return false;
  try {
    const res = await fetch(
      `${supabaseUrl()}/rest/v1/projects?id=eq.${encodeURIComponent(id)}`,
      { method: 'DELETE', headers }
    );
    return res.ok;
  } catch {
    return false;
  }
}

export async function cloudDeleteAllProjects(): Promise<void> {
  const headers = await authedHeaders();
  if (!headers) return;
  // RLS limits the delete to rows owned by the caller.
  await fetch(`${supabaseUrl()}/rest/v1/projects`, {
    method: 'DELETE',
    headers,
  }).catch(() => undefined);
}

export interface MigrationReport {
  attempted: boolean;
  imported: number;
  errors: string[];
}

/**
 * One-time migration: pushes localStorage analyses to Supabase for the
 * authenticated owner. Idempotent via a localStorage flag; local data is
 * never deleted.
 */
export async function migrateLocalAnalysesOnce(
  localAnalyses: SavedAnalysis[],
  isOwner: boolean
): Promise<MigrationReport> {
  const empty: MigrationReport = { attempted: false, imported: 0, errors: [] };
  if (!isCloudConfigured() || !isOwner) return empty;
  try {
    if (window.localStorage.getItem(MIGRATION_FLAG_KEY)) {
      return { ...empty, attempted: false };
    }
  } catch {
    return empty;
  }

  // Never migrate demo-seeded records.
  const candidates = localAnalyses.filter(
    (a) => a && a.id && !a.seedId && !a.id.startsWith('demo-')
  );
  if (candidates.length === 0) {
    try {
      window.localStorage.setItem(MIGRATION_FLAG_KEY, new Date().toISOString());
    } catch {
      /* ignore */
    }
    return { ...empty, attempted: true };
  }

  const token = await getCloudAccessToken();
  if (!token) return empty;

  let imported = 0;
  const errors: string[] = [];
  try {
    const res = await fetch(apiUrl('/api/project/import'), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ analyses: candidates }),
    });
    if (res.ok) {
      const data = await res.json();
      imported = data?.imported ?? 0;
      errors.push(...(data?.errors ?? []));
    } else {
      errors.push(`Import failed with HTTP ${res.status}`);
    }
  } catch (err) {
    errors.push(err instanceof Error ? err.message : 'Import request failed');
  }

  // Mark migration done only when the backend is reachable; otherwise allow
  // retry on next login.
  if (errors.length === 0 || imported > 0) {
    try {
      window.localStorage.setItem(MIGRATION_FLAG_KEY, new Date().toISOString());
    } catch {
      /* ignore */
    }
  }
  return { attempted: true, imported, errors };
}

/** True when running against Supabase rather than local demo storage. */
export function isCloudActive(): boolean {
  return isCloudConfigured();
}

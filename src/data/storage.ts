import type { SavedAnalysis, WorkspacePreferences } from '../types/brief';

const ANALYSES_STORAGE_KEY = 'briefready_saved_analyses_v1';
const PREFERENCES_STORAGE_KEY = 'briefready_workspace_prefs_v1';

export const DEFAULT_PREFERENCES: WorkspacePreferences = {
  ownerName: '',
  organizationName: '',
  defaultProjectCategory: 'Website Development',
};

export function loadSavedAnalyses(): SavedAnalysis[] {
  try {
    const raw = window.localStorage.getItem(ANALYSES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveAnalysesList(analyses: SavedAnalysis[]): void {
  try {
    window.localStorage.setItem(ANALYSES_STORAGE_KEY, JSON.stringify(analyses));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

export function loadWorkspacePreferences(): WorkspacePreferences {
  try {
    const raw = window.localStorage.getItem(PREFERENCES_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_PREFERENCES };
    const parsed = JSON.parse(raw);
    return {
      ...DEFAULT_PREFERENCES,
      ...parsed,
    };
  } catch {
    return { ...DEFAULT_PREFERENCES };
  }
}

export function saveWorkspacePreferences(prefs: WorkspacePreferences): void {
  try {
    window.localStorage.setItem(PREFERENCES_STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

export function formatShortDate(isoDate: string): string {
  try {
    const date = new Date(isoDate);
    if (Number.isNaN(date.getTime())) return '—';
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  } catch {
    return '—';
  }
}

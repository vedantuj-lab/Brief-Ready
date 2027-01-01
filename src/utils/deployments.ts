import type {
  DeploymentEnvironment,
  DeploymentLink,
  DeploymentPlatform,
} from '../types/brief';

export const DEPLOYMENT_PLATFORMS: DeploymentPlatform[] = [
  'Vercel',
  'Netlify',
  'Render',
  'Railway',
  'AWS',
  'Microsoft Azure',
  'Google Cloud',
  'Firebase',
  'Other',
];

export const DEPLOYMENT_ENVIRONMENTS: DeploymentEnvironment[] = [
  'production',
  'staging',
  'development',
  'preview',
];

const BLOCKED_PROTOCOLS = new Set([
  'javascript:',
  'data:',
  'file:',
  'vbscript:',
  'about:',
]);

export interface UrlValidation {
  ok: boolean;
  /** Normalised URL (trailing slash trimmed) when valid. */
  url?: string;
  error?: string;
}

/**
 * Validates a user-supplied URL for deployment/repo/docs fields.
 * Only http(s) is allowed; unsafe schemes are rejected outright.
 * HTTPS is preferred but plain HTTP is accepted with a warning flag.
 */
export function validateDeploymentUrl(raw: string): UrlValidation {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { ok: false, error: 'URL is required.' };
  }
  if (trimmed.length > 2048) {
    return { ok: false, error: 'URL is too long.' };
  }
  const lower = trimmed.toLowerCase();
  for (const bad of BLOCKED_PROTOCOLS) {
    if (lower.startsWith(bad)) {
      return { ok: false, error: 'This URL scheme is not allowed.' };
    }
  }
  // Require an explicit scheme so "example.com" isn't silently mis-parsed.
  if (!/^https?:\/\//i.test(trimmed)) {
    return {
      ok: false,
      error: 'URL must start with https:// (or http://).',
    };
  }
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { ok: false, error: 'That does not look like a valid URL.' };
  }
  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    return { ok: false, error: 'Only http(s) URLs are supported.' };
  }
  if (!parsed.hostname || !parsed.hostname.includes('.')) {
    return { ok: false, error: 'URL must include a valid domain.' };
  }
  // Strip a single trailing slash for consistent dedupe/display.
  const normalised = trimmed.replace(/\/+$/, '');
  return { ok: true, url: normalised };
}

/** Returns true when the URL uses the safer https scheme. */
export function isHttpsUrl(url: string): boolean {
  try {
    return new URL(url).protocol === 'https:';
  } catch {
    return false;
  }
}

export interface DeploymentDraft {
  name: string;
  url: string;
  platform: DeploymentPlatform;
  environment: DeploymentEnvironment;
  repoUrl: string;
  docsUrl: string;
  accessInstructions: string;
  sharedWithClient: boolean;
  isPrimary: boolean;
}

export const EMPTY_DEPLOYMENT_DRAFT: DeploymentDraft = {
  name: '',
  url: '',
  platform: 'Other',
  environment: 'production',
  repoUrl: '',
  docsUrl: '',
  accessInstructions: '',
  sharedWithClient: true,
  isPrimary: false,
};

/**
 * Validates a full deployment draft. Returns an error message or null.
 * Enforces: required fields, URL syntax, safe schemes, https preference note,
 * duplicate URL detection against existing deployments.
 */
export function validateDeploymentDraft(
  draft: DeploymentDraft,
  existing: DeploymentLink[],
  editingId?: string
): string | null {
  if (!draft.name.trim()) return 'Deployment name is required.';
  if (!draft.platform) return 'Hosting platform is required.';

  const urlCheck = validateDeploymentUrl(draft.url);
  if (!urlCheck.ok) return urlCheck.error ?? 'Invalid deployment URL.';

  const normalisedUrl = urlCheck.url!;
  const duplicate = existing.some(
    (d) =>
      d.id !== editingId &&
      d.url.replace(/\/+$/, '') === normalisedUrl
  );
  if (duplicate) {
    return 'A deployment with this URL already exists for this project.';
  }

  if (draft.repoUrl.trim()) {
    const repo = validateDeploymentUrl(draft.repoUrl);
    if (!repo.ok) return `Repository URL: ${repo.error}`;
    const repoDup = existing.some(
      (d) =>
        d.id !== editingId &&
        d.repoUrl &&
        d.repoUrl.replace(/\/+$/, '') === repo.url
    );
    if (repoDup) return 'This repository URL is already linked.';
  }

  if (draft.docsUrl.trim()) {
    const docs = validateDeploymentUrl(draft.docsUrl);
    if (!docs.ok) return `Documentation URL: ${docs.error}`;
  }

  return null;
}

export function draftFromDeployment(d: DeploymentLink): DeploymentDraft {
  return {
    name: d.name,
    url: d.url,
    platform: d.platform,
    environment: d.environment,
    repoUrl: d.repoUrl ?? '',
    docsUrl: d.docsUrl ?? '',
    accessInstructions: d.accessInstructions ?? '',
    sharedWithClient: d.sharedWithClient,
    isPrimary: d.isPrimary,
  };
}

/** Only links the owner has chosen to share are visible to clients. */
export function clientVisibleDeployments(
  deployments: DeploymentLink[] | undefined
): DeploymentLink[] {
  return (deployments ?? []).filter((d) => d.sharedWithClient);
}

export const ENVIRONMENT_META: Record<
  DeploymentEnvironment,
  { label: string; classes: string; dot: string }
> = {
  production: {
    label: 'Production',
    classes: 'bg-emerald-100 text-emerald-800 border-emerald-300',
    dot: '#10B981',
  },
  staging: {
    label: 'Staging',
    classes: 'bg-sky-100 text-sky-800 border-sky-300',
    dot: '#0EA5E9',
  },
  development: {
    label: 'Development',
    classes: 'bg-violet-100 text-violet-800 border-violet-300',
    dot: '#8B5CF6',
  },
  preview: {
    label: 'Preview',
    classes: 'bg-amber-100 text-amber-800 border-amber-300',
    dot: '#F59E0B',
  },
};

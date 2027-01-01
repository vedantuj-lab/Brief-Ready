/**
 * Supabase-backed authentication (cloud mode).
 *
 * Uses the GoTrue REST API directly — no SDK dependency. The Supabase URL and
 * publishable (anon) key are public-by-design browser configuration; the
 * service-role key must NEVER appear here.
 *
 * Cloud mode activates only when BOTH env vars are present at build time:
 *   VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY
 * Otherwise the app stays in local demo mode (auth.ts fallback).
 */

import type { AuthSession, LoginResult, UserRole } from './auth';

const SUPABASE_URL = (import.meta.env.VITE_SUPABASE_URL ?? '').trim().replace(/\/+$/, '');
const SUPABASE_ANON_KEY = (import.meta.env.VITE_SUPABASE_ANON_KEY ?? '').trim();

const CLOUD_SESSION_KEY = 'briefready_cloud_session_v1';
const SESSION_TTL_MS = 12 * 60 * 60 * 1000;

export function isCloudConfigured(): boolean {
  return Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);
}

export function supabaseUrl(): string {
  return SUPABASE_URL;
}

export function supabaseAnonKey(): string {
  return SUPABASE_ANON_KEY;
}

interface CloudTokens {
  access_token: string;
  refresh_token?: string;
  expires_at?: number;
  user: { id: string; email?: string };
}

interface StoredCloudSession {
  tokens: CloudTokens;
  profile: { role: UserRole; displayName: string } | null;
}

function storeSession(tokens: CloudTokens, profile: StoredCloudSession['profile']) {
  try {
    window.localStorage.setItem(
      CLOUD_SESSION_KEY,
      JSON.stringify({ tokens, profile } satisfies StoredCloudSession)
    );
  } catch {
    /* storage unavailable */
  }
}

export function clearCloudSession(): void {
  try {
    window.localStorage.removeItem(CLOUD_SESSION_KEY);
  } catch {
    /* ignore */
  }
}

function readStored(): StoredCloudSession | null {
  try {
    const raw = window.localStorage.getItem(CLOUD_SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredCloudSession;
    if (!parsed?.tokens?.access_token || !parsed?.tokens?.user?.id) return null;
    return parsed;
  } catch {
    return null;
  }
}

async function gotrue(
  path: string,
  body?: unknown,
  method: 'GET' | 'POST' = 'POST'
): Promise<{ ok: boolean; status: number; data: any }> {
  const res = await fetch(`${SUPABASE_URL}/auth/v1${path}`, {
    method,
    headers: {
      apikey: SUPABASE_ANON_KEY,
      'Content-Type': 'application/json',
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  return { ok: res.ok, status: res.status, data };
}

async function fetchProfile(userId: string, email: string): Promise<StoredCloudSession['profile']> {
  try {
    const res = await fetch(
      `${SUPABASE_URL}/rest/v1/profiles?id=eq.${encodeURIComponent(userId)}&select=role,display_name,email`,
      {
        headers: {
          apikey: SUPABASE_ANON_KEY,
          Authorization: `Bearer ${readStored()?.tokens.access_token ?? ''}`,
        },
      }
    );
    if (!res.ok) return null;
    const rows = await res.json();
    const row = Array.isArray(rows) ? rows[0] : null;
    if (row?.role === 'workspace-owner' || row?.role === 'client') {
      return {
        role: row.role,
        displayName: row.display_name || email,
      };
    }
    return null;
  } catch {
    return null;
  }
}

async function ensureProfile(
  userId: string,
  email: string,
  role: UserRole,
  displayName: string,
  accessToken: string
): Promise<void> {
  const headers = {
    apikey: SUPABASE_ANON_KEY,
    Authorization: `Bearer ${accessToken}`,
    'Content-Type': 'application/json',
    Prefer: 'return=minimal',
  };
  // Upsert own profile (RLS allows insert/update of own row).
  await fetch(`${SUPABASE_URL}/rest/v1/profiles`, {
    method: 'POST',
    headers: { ...headers, Prefer: 'resolution=merge-duplicates,return=minimal' },
    body: JSON.stringify({
      id: userId,
      email,
      display_name: displayName,
      role,
    }),
  }).catch(() => undefined);
}

function toAuthSession(
  tokens: CloudTokens,
  profile: NonNullable<StoredCloudSession['profile']>
): AuthSession {
  const now = Date.now();
  return {
    email: tokens.user.email ?? '',
    role: profile.role,
    displayName: profile.displayName,
    loginAt: new Date(now).toISOString(),
    expiresAt: new Date(now + SESSION_TTL_MS).toISOString(),
  };
}

export async function cloudSignIn(
  email: string,
  password: string
): Promise<LoginResult> {
  const res = await gotrue('/token?grant_type=password', { email, password });
  if (!res.ok) {
    const msg =
      res.data?.error_description || res.data?.msg || res.data?.error || '';
    const friendly =
      res.status === 400 || res.status === 401
        ? 'Incorrect email or password.'
        : 'Sign-in failed. Please try again.';
    return { ok: false, error: friendly || String(msg) };
  }
  const tokens: CloudTokens = {
    access_token: res.data.access_token,
    refresh_token: res.data.refresh_token,
    expires_at: res.data.expires_at
      ? res.data.expires_at * 1000
      : Date.now() + 3600_000,
    user: res.data.user,
  };
  storeSession(tokens, null);
  const profile = await fetchProfile(tokens.user.id, tokens.user.email ?? '');
  if (!profile) {
    clearCloudSession();
    return {
      ok: false,
      error:
        'This account has no BriefReady profile yet. Ask the workspace owner to register it, or sign up below.',
    };
  }
  storeSession(tokens, profile);
  return { ok: true, session: toAuthSession(tokens, profile) };
}

export async function cloudSignUp(
  email: string,
  password: string,
  role: UserRole,
  displayName: string
): Promise<LoginResult> {
  const res = await gotrue('/signup', {
    email,
    password,
    data: { display_name: displayName },
  });
  if (!res.ok) {
    const detail = res.data?.msg || res.data?.error_description || res.data?.error;
    return {
      ok: false,
      error:
        typeof detail === 'string' && detail
          ? detail
          : 'Could not create the account. Please try again.',
    };
  }
  const user = res.data.user ?? res.data;
  const userId = user?.id;
  if (!userId) {
    return {
      ok: false,
      error: 'Account created but sign-in is required. Please log in.',
    };
  }
  // If signup auto-confirmed we may already have a session.
  const accessToken =
    res.data.access_token ??
    (await gotrue('/token?grant_type=password', { email, password })).data
      ?.access_token;
  if (!accessToken) {
    return {
      ok: false,
      error:
        'Account created — check your email to confirm, then log in.',
    };
  }
  const tokens: CloudTokens = {
    access_token: accessToken,
    refresh_token: res.data.refresh_token,
    expires_at: Date.now() + 3600_000,
    user: { id: userId, email },
  };
  storeSession(tokens, null);
  await ensureProfile(userId, email, role, displayName, accessToken);
  const profile = (await fetchProfile(userId, email)) ?? {
    role,
    displayName,
  };
  storeSession(tokens, profile);
  return { ok: true, session: toAuthSession(tokens, profile) };
}

/** Returns a valid access token, refreshing when expired. */
export async function getCloudAccessToken(): Promise<string | null> {
  const stored = readStored();
  if (!stored) return null;
  const { tokens } = stored;
  const exp = tokens.expires_at ?? 0;
  if (exp > Date.now() + 30_000) {
    return tokens.access_token;
  }
  if (!tokens.refresh_token) return tokens.access_token;
  try {
    const res = await gotrue('/token?grant_type=refresh_token', {
      refresh_token: tokens.refresh_token,
    });
    if (!res.ok) {
      clearCloudSession();
      return null;
    }
    const next: CloudTokens = {
      ...tokens,
      access_token: res.data.access_token,
      refresh_token: res.data.refresh_token ?? tokens.refresh_token,
      expires_at: res.data.expires_at
        ? res.data.expires_at * 1000
        : Date.now() + 3600_000,
    };
    storeSession(next, stored.profile);
    return next.access_token;
  } catch {
    return tokens.access_token;
  }
}

/** Restore a cloud session as an AuthSession (or null). */
export async function getCloudSession(): Promise<AuthSession | null> {
  const stored = readStored();
  if (!stored) return null;
  // Refresh first so an expired access token doesn't kill the session.
  await getCloudAccessToken();
  const fresh = readStored();
  if (!fresh) return null;
  let profile = fresh.profile;
  if (!profile) {
    profile = await fetchProfile(fresh.tokens.user.id, fresh.tokens.user.email ?? '');
    if (profile) storeSession(fresh.tokens, profile);
  }
  if (!profile) return null;
  return toAuthSession(fresh.tokens, profile);
}

export function cloudSignOut(): void {
  const stored = readStored();
  if (stored?.tokens?.access_token) {
    void fetch(`${SUPABASE_URL}/auth/v1/logout`, {
      method: 'POST',
      headers: {
        apikey: SUPABASE_ANON_KEY,
        Authorization: `Bearer ${stored.tokens.access_token}`,
      },
    }).catch(() => undefined);
  }
  clearCloudSession();
}

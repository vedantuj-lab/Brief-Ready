/**
 * Local authentication service for BriefReady.
 *
 * This is NOT production authentication. It validates credentials entirely
 * in the browser against configured evaluation accounts and persists a
 * session marker in localStorage. No password is ever stored — only session
 * metadata (email, role, timestamps). A real backend auth system should
 * replace this before any public deployment.
 */

import {
  cloudSignIn,
  cloudSignOut,
  cloudSignUp,
  isCloudConfigured,
} from './cloudAuth';

export type UserRole = 'workspace-owner' | 'client';

export interface AuthUser {
  email: string;
  role: UserRole;
  displayName: string;
}

export interface AuthSession extends AuthUser {
  loginAt: string;
  expiresAt: string;
}

export interface LoginResult {
  ok: boolean;
  session?: AuthSession;
  error?: string;
}


const SESSION_STORAGE_KEY = 'briefready_auth_session_v1';
const SESSION_TTL_MS = 12 * 60 * 60 * 1000; // 12 hours

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

interface ConfiguredCredential {
  email: string;
  password: string;
  displayName: string;
  role: UserRole;
  incorrectError: string;
}

/**
 * Hackathon demo accounts. Exported ONLY so the login screens can offer a
 * "Use Demo Credentials" autofill — authentication still runs through
 * login()/loginClient() and is never bypassed. These are demo credentials,
 * not production secrets.
 */
export const DEMO_ACCOUNTS = {
  owner: {
    email: 'owner@briefready.demo',
    password: 'Owner@2027BR',
    label: 'Workspace Owner',
  },
  client: {
    email: 'client@briefready.demo',
    password: 'Client@2027BR',
    label: 'Client',
  },
} as const;

const OWNER_CREDENTIALS: ConfiguredCredential = {
  email: DEMO_ACCOUNTS.owner.email,
  password: DEMO_ACCOUNTS.owner.password,
  displayName: DEMO_ACCOUNTS.owner.label,
  role: 'workspace-owner',
  incorrectError: 'Incorrect email or password.',
};

const CLIENT_CREDENTIALS: ConfiguredCredential = {
  email: DEMO_ACCOUNTS.client.email,
  password: DEMO_ACCOUNTS.client.password,
  displayName: 'Alex Morgan',
  role: 'client',
  incorrectError: 'Incorrect email or password.',
};

async function authenticateAgainst(
  credentials: ConfiguredCredential,
  email: string,
  password: string
): Promise<LoginResult> {
  const trimmedEmail = email.trim().toLowerCase();

  if (!trimmedEmail) {
    return { ok: false, error: 'Please enter your email address.' };
  }
  if (!EMAIL_PATTERN.test(trimmedEmail)) {
    return { ok: false, error: 'Please enter a valid email address.' };
  }
  if (!password) {
    return { ok: false, error: 'Please enter your password.' };
  }

  // Simulated network latency so the loading state is exercised honestly.
  await new Promise((resolve) => setTimeout(resolve, 450));

  const emailMatches = trimmedEmail === credentials.email.toLowerCase();
  const passwordMatches = password === credentials.password;

  if (!emailMatches || !passwordMatches) {
    return { ok: false, error: credentials.incorrectError };
  }

  const now = Date.now();
  const session: AuthSession = {
    email: credentials.email,
    role: credentials.role,
    displayName: credentials.displayName,
    loginAt: new Date(now).toISOString(),
    expiresAt: new Date(now + SESSION_TTL_MS).toISOString(),
  };

  try {
    window.localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
  } catch {
    return { ok: false, error: 'Could not start a session in this browser.' };
  }

  return { ok: true, session };
}

export function login(email: string, password: string): Promise<LoginResult> {
  // Cloud mode: real Supabase Auth. Local mode: demo credentials.
  if (isCloudConfigured()) {
    return cloudSignIn(email, password);
  }
  return authenticateAgainst(OWNER_CREDENTIALS, email, password);
}

export function loginClient(
  email: string,
  password: string
): Promise<LoginResult> {
  if (isCloudConfigured()) {
    return cloudSignIn(email, password);
  }
  return authenticateAgainst(CLIENT_CREDENTIALS, email, password);
}

export function signUpAccount(
  email: string,
  password: string,
  role: UserRole,
  displayName: string
): Promise<LoginResult> {
  if (isCloudConfigured()) {
    return cloudSignUp(email, password, role, displayName);
  }
  return Promise.resolve({
    ok: false,
    error: 'Account registration requires cloud configuration.',
  });
}

export function logout(): void {
  if (isCloudConfigured()) {
    cloudSignOut();
    return;
  }
  try {
    window.localStorage.removeItem(SESSION_STORAGE_KEY);
  } catch {
    // Ignore storage errors on logout
  }
}

export function getSession(): AuthSession | null {
  if (isCloudConfigured()) {
    // Cloud sessions are async (profile fetch) — App resolves them via
    // getCloudSession() in an effect; synchronous callers get null here.
    return null;
  }
  try {
    const raw = window.localStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<AuthSession>;
    if (
      (parsed.role !== 'workspace-owner' && parsed.role !== 'client') ||
      typeof parsed.email !== 'string' ||
      typeof parsed.expiresAt !== 'string'
    ) {
      return null;
    }
    if (new Date(parsed.expiresAt).getTime() <= Date.now()) {
      window.localStorage.removeItem(SESSION_STORAGE_KEY);
      return null;
    }
    return parsed as AuthSession;
  } catch {
    return null;
  }
}

export function isAuthenticated(): boolean {
  return getSession() !== null;
}

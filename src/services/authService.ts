import { getApiBaseUrl } from './openMindAiService';
import { updateCitizenName } from './rewardService';

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  picture: string | null;
}

export interface AuthSession {
  token: string;
  user: AuthUser;
}

const AUTH_SESSION_KEY = 'civiclens_auth_session_v1';
const GOOGLE_CLIENT_ID_KEY = 'civiclens_google_client_id_v1';
const LEGACY_GOOGLE_CLIENT_ID =
  '581028925407-ltujkktdv6nnrkpfvbn0hpf6qd5jqeje.apps.googleusercontent.com';

export const DEFAULT_GOOGLE_CLIENT_ID =
  '1052422014230-8m1n4qgfgmte4j70fl976n7lvd4kh7qp.apps.googleusercontent.com';

function decodeJwtPayload(token: string): Record<string, unknown> | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const b64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const padded = b64.padEnd(Math.ceil(b64.length / 4) * 4, '=');
    return JSON.parse(atob(padded)) as Record<string, unknown>;
  } catch {
    return null;
  }
}

function isTokenExpired(token: string): boolean {
  const payload = decodeJwtPayload(token);
  if (!payload) return true;
  if (typeof payload.exp === 'number' && Date.now() >= payload.exp) return true;
  return false;
}

function authFetchSignal(ms = 15_000): AbortSignal | undefined {
  return typeof AbortSignal !== 'undefined' && typeof AbortSignal.timeout === 'function'
    ? AbortSignal.timeout(ms)
    : undefined;
}

export function getGoogleClientId(): string {
  try {
    const saved = localStorage.getItem(GOOGLE_CLIENT_ID_KEY);
    if (saved && saved.trim()) {
      // Automatically migrate away from the old deprecated client ID
      if (saved.trim() === LEGACY_GOOGLE_CLIENT_ID) {
        localStorage.removeItem(GOOGLE_CLIENT_ID_KEY);
      } else {
        return saved.trim();
      }
    }
  } catch {
    // Ignore
  }
  return (import.meta.env.VITE_GOOGLE_CLIENT_ID || DEFAULT_GOOGLE_CLIENT_ID).trim();
}

export function setGoogleClientId(clientId: string): void {
  const cleaned = clientId.trim();
  if (cleaned && cleaned !== LEGACY_GOOGLE_CLIENT_ID) {
    localStorage.setItem(GOOGLE_CLIENT_ID_KEY, cleaned);
  } else {
    localStorage.removeItem(GOOGLE_CLIENT_ID_KEY);
  }
}

export async function fetchGoogleClientIdFromServer(): Promise<string> {
  try {
    const res = await fetch(`${getApiBaseUrl()}/api/auth/config`, {
      signal: authFetchSignal(8_000),
    });
    if (!res.ok) return getGoogleClientId();
    const data = (await res.json()) as { googleClientId?: string };
    if (data.googleClientId && data.googleClientId.trim()) {
      const id = data.googleClientId.trim();
      setGoogleClientId(id);
      return id;
    }
  } catch {
    // Fallback to local/default
  }
  return getGoogleClientId();
}

export function loadAuthSession(): AuthSession | null {
  try {
    const raw = localStorage.getItem(AUTH_SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AuthSession;
    if (!parsed?.token || !parsed?.user?.email) return null;
    if (isTokenExpired(parsed.token)) {
      localStorage.removeItem(AUTH_SESSION_KEY);
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function saveAuthSession(session: AuthSession): void {
  try {
    localStorage.setItem(AUTH_SESSION_KEY, JSON.stringify(session));
    if (session.user?.name) {
      updateCitizenName(session.user.name);
    }
  } catch {
    // Ignore
  }
}

export function clearAuthSession(): void {
  try {
    localStorage.removeItem(AUTH_SESSION_KEY);
  } catch {
    // Ignore
  }
}

export async function verifySessionOnServer(): Promise<AuthSession | null> {
  const current = loadAuthSession();
  if (!current) return null;
  try {
    const res = await fetch(`${getApiBaseUrl()}/api/auth/me`, {
      headers: { Authorization: `Bearer ${current.token}` },
      signal: authFetchSignal(8_000),
    });
    if (res.status === 401) {
      clearAuthSession();
      return null;
    }
    if (!res.ok) return current;
    const data = (await res.json()) as { user?: Partial<AuthUser> };
    if (data.user?.email && data.user?.id) {
      const updated: AuthSession = {
        token: current.token,
        user: {
          id: data.user.id,
          email: data.user.email,
          name: data.user.name || current.user.name,
          picture: data.user.picture ?? current.user.picture ?? null,
        },
      };
      saveAuthSession(updated);
      return updated;
    }
  } catch {
    // Keep existing session when offline
  }
  return current;
}

export async function deleteAccountOnServer(): Promise<void> {
  const current = loadAuthSession();
  if (!current) throw new Error('You are not signed in.');
  const res = await fetch(`${getApiBaseUrl()}/api/auth/account`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${current.token}` },
    signal: authFetchSignal(15_000),
  });
  const data = (await res.json().catch(() => ({}))) as { error?: string };
  if (!res.ok) {
    throw new Error(data.error || `Failed to delete account (HTTP ${res.status}).`);
  }
  clearAuthSession();
}

export async function loginWithGoogleToken(params: {
  idToken?: string;
  accessToken?: string;
}): Promise<AuthSession> {
  const res = await fetch(`${getApiBaseUrl()}/api/auth/google`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
    signal: authFetchSignal(15_000),
  });

  const data = (await res.json().catch(() => ({}))) as {
    token?: string;
    user?: AuthUser;
    error?: string;
  };

  if (!res.ok || !data.token || !data.user) {
    throw new Error(data.error || `Google sign-in failed (HTTP ${res.status}).`);
  }

  const session: AuthSession = { token: data.token, user: data.user };
  saveAuthSession(session);
  return session;
}

export async function registerWithEmail(params: {
  name: string;
  email: string;
  password: string;
}): Promise<AuthSession> {
  const res = await fetch(`${getApiBaseUrl()}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
    signal: authFetchSignal(15_000),
  });

  const data = (await res.json().catch(() => ({}))) as {
    token?: string;
    user?: AuthUser;
    error?: string;
  };

  if (!res.ok || !data.token || !data.user) {
    throw new Error(data.error || `Sign up failed (HTTP ${res.status}).`);
  }

  const session: AuthSession = { token: data.token, user: data.user };
  saveAuthSession(session);
  return session;
}

export async function loginWithEmail(params: {
  email: string;
  password: string;
}): Promise<AuthSession> {
  const res = await fetch(`${getApiBaseUrl()}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
    signal: authFetchSignal(15_000),
  });

  const data = (await res.json().catch(() => ({}))) as {
    token?: string;
    user?: AuthUser;
    error?: string;
  };

  if (!res.ok || !data.token || !data.user) {
    throw new Error(data.error || `Login failed (HTTP ${res.status}).`);
  }

  const session: AuthSession = { token: data.token, user: data.user };
  saveAuthSession(session);
  return session;
}

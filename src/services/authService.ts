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
export const DEFAULT_GOOGLE_CLIENT_ID =
  '581028925407-ltujkktdv6nnrkpfvbn0hpf6qd5jqeje.apps.googleusercontent.com';

export function getGoogleClientId(): string {
  try {
    const saved = localStorage.getItem(GOOGLE_CLIENT_ID_KEY);
    if (saved && saved.trim()) return saved.trim();
  } catch {
    // Ignore
  }
  return (import.meta.env.VITE_GOOGLE_CLIENT_ID || DEFAULT_GOOGLE_CLIENT_ID).trim();
}

export function setGoogleClientId(clientId: string): void {
  const cleaned = clientId.trim();
  if (cleaned) {
    localStorage.setItem(GOOGLE_CLIENT_ID_KEY, cleaned);
  } else {
    localStorage.removeItem(GOOGLE_CLIENT_ID_KEY);
  }
}

export function loadAuthSession(): AuthSession | null {
  try {
    const raw = localStorage.getItem(AUTH_SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AuthSession;
    if (parsed?.token && parsed?.user?.email) return parsed;
  } catch {
    // Ignore
  }
  return null;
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

export async function loginWithGoogleToken(params: {
  idToken?: string;
  accessToken?: string;
}): Promise<AuthSession> {
  const res = await fetch(`${getApiBaseUrl()}/api/auth/google`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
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

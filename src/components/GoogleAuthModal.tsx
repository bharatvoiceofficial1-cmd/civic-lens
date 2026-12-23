import {
  AlertTriangle,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  LogOut,
  Trash2,
  User,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import {
  clearAuthSession,
  deleteAccountOnServer,
  fetchGoogleClientIdFromServer,
  getGoogleClientId,
  loginWithEmail,
  loginWithGoogleToken,
  registerWithEmail,
  type AuthSession,
} from '../services/authService';

declare global {
  interface Window {
    google?: {
      accounts?: {
        id?: {
          initialize: (cfg: {
            client_id: string;
            callback: (res: { credential?: string }) => void;
            auto_select?: boolean;
            ux_mode?: 'popup' | 'redirect';
            context?: 'signin' | 'signup' | 'use';
          }) => void;
          renderButton: (el: HTMLElement, opts: Record<string, unknown>) => void;
          disableAutoSelect?: () => void;
        };
      };
    };
  }
}

interface GoogleAuthModalProps {
  isOpen: boolean;
  session: AuthSession | null;
  onSessionChanged: (session: AuthSession | null) => void;
  onClose: () => void;
}

export function GoogleAuthModal({
  isOpen,
  session,
  onSessionChanged,
  onClose,
}: GoogleAuthModalProps) {
  const gsiContainerRef = useRef<HTMLDivElement>(null);
  const onSessionChangedRef = useRef(onSessionChanged);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onSessionChangedRef.current = onSessionChanged;
    onCloseRef.current = onClose;
  }, [onSessionChanged, onClose]);

  const [clientId, setClientId] = useState<string>(() => getGoogleClientId());
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [gsiStatus, setGsiStatus] = useState<'loading' | 'ready' | 'unavailable'>('loading');

  useEffect(() => {
    if (!isOpen || session) return;
    let active = true;
    void fetchGoogleClientIdFromServer().then((id) => {
      if (active && id && id !== clientId) {
        setClientId(id);
      }
    });
    return () => {
      active = false;
    };
  }, [isOpen, session, clientId]);

  useEffect(() => {
    if (!isOpen || session || !clientId) return;

    let cancelled = false;
    let attempts = 0;

    if (!document.querySelector('script[src*="accounts.google.com/gsi/client"]')) {
      const s = document.createElement('script');
      s.src = 'https://accounts.google.com/gsi/client';
      s.async = true;
      s.defer = true;
      document.head.appendChild(s);
    }

    const tryInitGsi = (): boolean => {
      if (cancelled || !gsiContainerRef.current || !window.google?.accounts?.id) {
        return false;
      }
      try {
        window.google.accounts.id.initialize({
          client_id: clientId,
          ux_mode: 'popup',
          context: mode === 'signup' ? 'signup' : 'signin',
          callback: async (res) => {
            if (!res.credential) {
              setError('Google did not return a sign-in credential. Please try again.');
              return;
            }
            setLoading(true);
            setError(null);
            try {
              const newSession = await loginWithGoogleToken({ idToken: res.credential });
              onSessionChangedRef.current(newSession);
              onCloseRef.current();
            } catch (err) {
              setError(err instanceof Error ? err.message : 'Google sign-in failed.');
            } finally {
              setLoading(false);
            }
          },
        });
        const containerWidth = gsiContainerRef.current.clientWidth || 300;
        const btnWidth = Math.min(340, Math.max(220, containerWidth));
        gsiContainerRef.current.innerHTML = '';
        window.google.accounts.id.renderButton(gsiContainerRef.current, {
          theme: document.documentElement.getAttribute('data-theme') === 'dark' ? 'filled_black' : 'outline',
          size: 'large',
          shape: 'pill',
          text: 'continue_with',
          width: btnWidth,
        });
        setGsiStatus('ready');
        return true;
      } catch {
        return false;
      }
    };

    if (tryInitGsi()) return;

    const timer = window.setInterval(() => {
      attempts += 1;
      if (tryInitGsi()) {
        window.clearInterval(timer);
      } else if (attempts >= 25) {
        window.clearInterval(timer);
        if (!cancelled) setGsiStatus('unavailable');
      }
    }, 200);

    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [isOpen, session, clientId, mode]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEmail = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError('Please enter a valid email address.');
      return;
    }
    if (mode === 'signup' && !name.trim()) {
      setError('Please enter your full name.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const newSession =
        mode === 'signup'
          ? await registerWithEmail({ name: name.trim(), email: cleanEmail, password })
          : await loginWithEmail({ email: cleanEmail, password });
      onSessionChanged(newSession);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleSignOut = () => {
    try {
      window.google?.accounts?.id?.disableAutoSelect?.();
    } catch {
      // Ignore
    }
    clearAuthSession();
    setConfirmDelete(false);
    setError(null);
    onSessionChanged(null);
  };

  const handleDeleteAccount = async () => {
    setDeleting(true);
    setError(null);
    try {
      await deleteAccountOnServer();
      try {
        window.google?.accounts?.id?.disableAutoSelect?.();
      } catch {
        // Ignore
      }
      setConfirmDelete(false);
      onSessionChanged(null);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not delete account.');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/60 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
    >
      <div className="clay-card w-full max-w-md p-6">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="neu-inset flex h-11 w-11 items-center justify-center text-[var(--cl-ink)]">
              <User className="h-4.5 w-4.5" />
            </div>
            <div>
              <h2 id="auth-modal-title" className="text-lg font-bold text-[var(--cl-ink)]">
                {session ? 'Your Account' : mode === 'login' ? 'Log In' : 'Create Account'}
              </h2>
              <p className="text-xs text-[var(--cl-ink-2)]">
                Private sync across Web &amp; Android
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="clay-btn flex h-9 w-9 cursor-pointer items-center justify-center text-[var(--cl-ink-2)]"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {session ? (
          <div className="mt-5 space-y-4">
            <div className="neu-inset flex items-center gap-3 p-4">
              {session.user.picture ? (
                <img
                  src={session.user.picture}
                  alt={session.user.name}
                  className="h-12 w-12 rounded-xl border border-[var(--cl-line)] object-cover"
                />
              ) : (
                <div className="clay-btn flex h-12 w-12 items-center justify-center text-[var(--cl-ink)]">
                  <User className="h-6 w-6" />
                </div>
              )}
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-bold text-[var(--cl-ink)]">
                  {session.user.name}
                </p>
                <p className="truncate font-mono text-xs text-[var(--cl-ink-2)]">
                  {session.user.email}
                </p>
              </div>
              <CheckCircle2 className="h-4.5 w-4.5 shrink-0 text-emerald-500" />
            </div>

            {error && (
              <div className="flex items-start gap-2 rounded-xl border border-red-500/35 bg-red-500/10 p-3 text-xs font-semibold text-red-500">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="button"
              onClick={handleSignOut}
              className="clay-btn flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 px-4 py-2 text-sm font-bold text-[var(--cl-ink)]"
            >
              <LogOut className="h-4 w-4" />
              Sign Out
            </button>

            <div className="border-t border-[var(--cl-line)] pt-3">
              {!confirmDelete ? (
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  className="flex min-h-[40px] w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs font-bold text-red-500 transition hover:bg-red-500/15"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Delete Account &amp; All Cloud Data
                </button>
              ) : (
                <div className="space-y-2.5 rounded-xl border border-red-500/40 bg-red-500/10 p-3">
                  <p className="text-xs font-semibold text-red-500">
                    This permanently deletes your profile, complaints, history, and climate logs.
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      disabled={deleting}
                      onClick={() => setConfirmDelete(false)}
                      className="clay-btn min-h-[38px] cursor-pointer text-xs font-bold text-[var(--cl-ink)]"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      disabled={deleting}
                      onClick={() => void handleDeleteAccount()}
                      className="flex min-h-[38px] cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-red-600 text-xs font-bold text-white disabled:opacity-60"
                    >
                      {deleting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
                      Confirm Delete
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="mt-5 space-y-4">
            {clientId && (
              <div className="space-y-2">
                <div ref={gsiContainerRef} className="flex min-h-[44px] w-full items-center justify-center" />
                {gsiStatus === 'loading' && (
                  <p className="text-center text-xs text-[var(--cl-ink-2)]">
                    Loading Google Sign-In...
                  </p>
                )}
                {gsiStatus === 'unavailable' && (
                  <p className="text-center text-xs text-[var(--cl-ink-2)]">
                    Google Sign-In is unavailable in this view. Use email &amp; password below.
                  </p>
                )}
                <div className="flex items-center gap-3 pt-1">
                  <div className="h-px flex-1 bg-[var(--cl-line)]" />
                  <span className="text-[11px] font-semibold tracking-wide text-[var(--cl-ink-2)] uppercase">
                    or continue with email
                  </span>
                  <div className="h-px flex-1 bg-[var(--cl-line)]" />
                </div>
              </div>
            )}

            <div className="neu-inset grid grid-cols-2 gap-1.5 p-1">
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError(null);
                }}
                className={`min-h-[38px] cursor-pointer rounded-xl text-xs font-bold transition-all ${
                  mode === 'login' ? 'clay-btn text-[var(--cl-ink)]' : 'text-[var(--cl-ink-2)]'
                }`}
              >
                Log In
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('signup');
                  setError(null);
                }}
                className={`min-h-[38px] cursor-pointer rounded-xl text-xs font-bold transition-all ${
                  mode === 'signup' ? 'clay-btn text-[var(--cl-ink)]' : 'text-[var(--cl-ink-2)]'
                }`}
              >
                Sign Up
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3">
              {mode === 'signup' && (
                <div>
                  <label className="mb-1 block text-xs font-bold text-[var(--cl-ink)]">
                    Full Name
                  </label>
                  <input
                    type="text"
                    required
                    autoComplete="name"
                    value={name}
                    onChange={(e) => {
                      setName(e.target.value);
                      if (error) setError(null);
                    }}
                    placeholder="Enter your name"
                    className="neu-inset min-h-[44px] w-full px-3.5 py-2 text-sm text-[var(--cl-ink)] outline-none"
                  />
                </div>
              )}

              <div>
                <label className="mb-1 block text-xs font-bold text-[var(--cl-ink)]">
                  Email Address
                </label>
                <input
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (error) setError(null);
                  }}
                  placeholder="you@example.com"
                  className="neu-inset min-h-[44px] w-full px-3.5 py-2 text-sm text-[var(--cl-ink)] outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-[var(--cl-ink)]">
                  Password
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (error) setError(null);
                    }}
                    placeholder="Minimum 6 characters"
                    className="neu-inset min-h-[44px] w-full py-2 pr-11 pl-3.5 text-sm text-[var(--cl-ink)] outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((p) => !p)}
                    className="absolute top-1/2 right-2 flex h-8 w-8 -translate-y-1/2 cursor-pointer items-center justify-center rounded-lg text-[var(--cl-ink-2)] hover:text-[var(--cl-ink)]"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              {error && (
                <div className="flex items-start gap-2 rounded-xl border border-red-500/35 bg-red-500/10 p-3 text-xs font-semibold text-red-500">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="clay-btn-primary flex min-h-[46px] w-full cursor-pointer items-center justify-center gap-2 px-4 py-2.5 text-sm font-bold disabled:opacity-60"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Please wait...
                  </>
                ) : mode === 'signup' ? (
                  'Create Account'
                ) : (
                  'Log In'
                )}
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}

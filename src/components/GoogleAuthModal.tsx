import { AlertTriangle, CheckCircle2, Loader2, LogOut, User, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import {
  clearAuthSession,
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
  const clientId = getGoogleClientId();

  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [gsiStatus, setGsiStatus] = useState<'loading' | 'ready' | 'unavailable'>('loading');

  useEffect(() => {
    if (!isOpen || session || !clientId) return;

    let cancelled = false;
    let attempts = 0;

    // Ensure Google Identity Services script exists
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
          callback: async (res) => {
            if (!res.credential) return;
            setLoading(true);
            setError(null);
            try {
              const newSession = await loginWithGoogleToken({ idToken: res.credential });
              onSessionChanged(newSession);
              onClose();
            } catch (err) {
              setError(err instanceof Error ? err.message : 'Google login failed.');
            } finally {
              setLoading(false);
            }
          },
        });
        gsiContainerRef.current.innerHTML = '';
        window.google.accounts.id.renderButton(gsiContainerRef.current, {
          theme: 'filled_black',
          size: 'large',
          shape: 'rectangular',
          text: 'continue_with',
          width: 320,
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
      } else if (attempts >= 30) {
        window.clearInterval(timer);
        if (!cancelled) setGsiStatus('unavailable');
      }
    }, 200);

    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [isOpen, session, clientId, onSessionChanged, onClose]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const newSession =
        mode === 'signup'
          ? await registerWithEmail({ name, email, password })
          : await loginWithEmail({ email, password });
      onSessionChanged(newSession);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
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
    onSessionChanged(null);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
    >
      <div className="clay-card w-full max-w-md p-6">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="neu-inset flex h-11 w-11 items-center justify-center text-white">
              <User className="h-4 w-4" />
            </div>
            <div>
              <h2 id="auth-modal-title" className="text-lg font-bold text-white">
                {session ? 'Your Account' : mode === 'login' ? 'Log In' : 'Create Account'}
              </h2>
              <p className="text-xs text-zinc-400">
                Sync your citizen profile &amp; Civic Sevak Certificate
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="clay-btn flex h-10 w-10 cursor-pointer items-center justify-center text-zinc-400"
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
                  className="h-12 w-12 rounded-xl border border-white/10 object-cover"
                />
              ) : (
                <div className="clay-btn flex h-12 w-12 items-center justify-center text-zinc-100">
                  <User className="h-6 w-6" />
                </div>
              )}
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-bold text-white">{session.user.name}</p>
                <p className="truncate font-mono text-xs text-zinc-400">{session.user.email}</p>
              </div>
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-300" />
            </div>

            <button
              type="button"
              onClick={handleSignOut}
              className="clay-btn flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 px-4 py-2 text-sm font-bold text-red-700"
            >
              <LogOut className="h-4 w-4" />
              Sign Out
            </button>
          </div>
        ) : (
          <div className="mt-5 space-y-4">
            {clientId && (
              <div className="space-y-2">
                <div ref={gsiContainerRef} className="flex min-h-[44px] items-center justify-center" />
                {gsiStatus === 'loading' && (
                  <p className="text-center text-xs text-zinc-400">
                    Loading Google Sign-In...
                  </p>
                )}
                {gsiStatus === 'unavailable' && (
                  <p className="text-center text-xs text-zinc-400">
                    Google Sign-In unavailable offline or in this view. Use email &amp; password below.
                  </p>
                )}
                <div className="flex items-center gap-3 pt-1">
                  <div className="h-px flex-1 bg-white/10" />
                  <span className="text-[11px] font-semibold tracking-wide text-zinc-400 uppercase">
                    or continue with email
                  </span>
                  <div className="h-px flex-1 bg-white/10" />
                </div>
              </div>
            )}

            {/* Mode Switcher */}
            <div className="neu-inset grid grid-cols-2 gap-1.5 p-1">
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError(null);
                }}
                className={`min-h-[38px] cursor-pointer rounded-xl text-xs font-bold transition-all ${
                  mode === 'login' ? 'clay-btn text-zinc-100' : 'text-zinc-400'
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
                  mode === 'signup' ? 'clay-btn text-zinc-100' : 'text-zinc-400'
                }`}
              >
                Sign Up
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3">
              {mode === 'signup' && (
                <div>
                  <label className="mb-1 block text-xs font-bold text-zinc-200">
                    Full Name
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Enter your name"
                    className="neu-inset min-h-[44px] w-full px-3.5 py-2 text-sm text-white outline-none"
                  />
                </div>
              )}

              <div>
                <label className="mb-1 block text-xs font-bold text-zinc-200">
                  Email Address
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="neu-inset min-h-[44px] w-full px-3.5 py-2 text-sm text-white outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-zinc-200">
                  Password
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="neu-inset min-h-[44px] w-full px-3.5 py-2 text-sm text-white outline-none"
                />
              </div>

              {error && (
                <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-bold text-red-800">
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

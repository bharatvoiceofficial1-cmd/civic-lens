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
          }) => void;
          renderButton: (el: HTMLElement, opts: Record<string, unknown>) => void;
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

  useEffect(() => {
    if (!isOpen || session || !clientId || !gsiContainerRef.current) return;
    if (!window.google?.accounts?.id) return;

    try {
      window.google.accounts.id.initialize({
        client_id: clientId,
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
        theme: 'outline',
        size: 'large',
        width: 320,
      });
    } catch {
      // GIS script not loaded yet
    }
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
            <div className="neu-inset flex h-11 w-11 items-center justify-center text-[#5D3A2E]">
              <User className="h-5 w-5" />
            </div>
            <div>
              <h2 id="auth-modal-title" className="text-lg font-bold text-[#2B1D19]">
                {session ? 'Your Account' : mode === 'login' ? 'Log In' : 'Create Account'}
              </h2>
              <p className="text-xs text-[#6D4C41]">
                Sync your citizen profile &amp; Civic Sevak Certificate
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="clay-btn flex h-10 w-10 cursor-pointer items-center justify-center text-[#6D4C41]"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {session ? (
          <div className="mt-5 space-y-4">
            <div className="neu-inset flex items-center gap-3 p-4">
              {session.user.picture ? (
                <img
                  src={session.user.picture}
                  alt={session.user.name}
                  className="h-12 w-12 rounded-xl border border-stone-300 object-cover"
                />
              ) : (
                <div className="clay-btn flex h-12 w-12 items-center justify-center text-[#3E2723]">
                  <User className="h-6 w-6" />
                </div>
              )}
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-bold text-[#2B1D19]">{session.user.name}</p>
                <p className="truncate font-mono text-xs text-[#6D4C41]">{session.user.email}</p>
              </div>
              <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-700" />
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
            {/* Mode Switcher */}
            <div className="neu-inset grid grid-cols-2 gap-1.5 p-1">
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError(null);
                }}
                className={`min-h-[38px] cursor-pointer rounded-xl text-xs font-bold transition-all ${
                  mode === 'login' ? 'clay-btn text-[#3E2723]' : 'text-[#6D4C41]'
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
                  mode === 'signup' ? 'clay-btn text-[#3E2723]' : 'text-[#6D4C41]'
                }`}
              >
                Sign Up
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3">
              {mode === 'signup' && (
                <div>
                  <label className="mb-1 block text-xs font-bold text-[#4E342E]">
                    Full Name
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Enter your name"
                    className="neu-inset min-h-[44px] w-full px-3.5 py-2 text-sm text-[#2B1D19] outline-none"
                  />
                </div>
              )}

              <div>
                <label className="mb-1 block text-xs font-bold text-[#4E342E]">
                  Email Address
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="neu-inset min-h-[44px] w-full px-3.5 py-2 text-sm text-[#2B1D19] outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-[#4E342E]">
                  Password
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="neu-inset min-h-[44px] w-full px-3.5 py-2 text-sm text-[#2B1D19] outline-none"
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

            {clientId && (
              <div className="border-t border-stone-300/60 pt-3">
                <div ref={gsiContainerRef} className="flex justify-center" />
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

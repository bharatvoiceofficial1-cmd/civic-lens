import { AlertTriangle, CheckCircle2, LogOut, Settings, ShieldCheck, User, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import {
  clearAuthSession,
  getGoogleClientId,
  loginWithGoogleToken,
  setGoogleClientId,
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
  const [clientId, setClientIdState] = useState(() => getGoogleClientId());
  const [showConfig, setShowConfig] = useState(() => !getGoogleClientId());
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

  const handleSaveClientId = () => {
    setGoogleClientId(clientId);
    setShowConfig(false);
    setError(null);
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
      aria-labelledby="google-auth-title"
    >
      <div className="clay-card w-full max-w-md p-6">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="neu-inset flex h-11 w-11 items-center justify-center text-[#5D3A2E]">
              <User className="h-5 w-5" />
            </div>
            <div>
              <h2 id="google-auth-title" className="text-lg font-bold text-[#2B1D19]">
                {session ? 'Google Account' : 'Sign in with Google'}
              </h2>
              <p className="text-xs text-[#6D4C41]">
                Sync your citizen identity &amp; Civic Sevak Certificate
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
            {clientId ? (
              <div className="neu-inset flex flex-col items-center justify-center p-4">
                <div ref={gsiContainerRef} className="min-h-[44px]" />
                {loading && (
                  <p className="mt-2 text-xs font-bold text-[#5D3A2E]">
                    Verifying Google session with backend...
                  </p>
                )}
              </div>
            ) : (
              <div className="rounded-xl border border-amber-300 bg-amber-50 p-3.5 text-xs text-amber-950">
                <strong>Google OAuth Client ID needed:</strong> Paste your free Google Cloud Web OAuth Client ID below to enable 1-tap Google Sign-In.
              </div>
            )}

            {error && (
              <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-bold text-red-800">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="button"
              onClick={() => setShowConfig((v) => !v)}
              className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-bold text-[#5D3A2E]"
            >
              <Settings className="h-3.5 w-3.5" />
              {showConfig ? 'Hide OAuth Configuration' : 'Configure Google Client ID'}
            </button>

            {showConfig && (
              <div className="neu-inset space-y-3 p-3.5">
                <label className="block text-[11px] font-bold uppercase tracking-wider text-[#4E342E]">
                  Google OAuth Client ID (Public)
                </label>
                <input
                  type="text"
                  value={clientId}
                  onChange={(e) => setClientIdState(e.target.value)}
                  placeholder="1234567890-xxxx.apps.googleusercontent.com"
                  className="min-h-[40px] w-full rounded-xl border border-stone-300 bg-white px-3 py-1.5 font-mono text-xs text-[#2B1D19]"
                />
                <p className="flex items-start gap-1.5 text-[11px] text-[#6D4C41]">
                  <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-700" />
                  <span>
                    Free in Google Cloud Console → APIs &amp; Services → Credentials → OAuth Client ID (Web application).
                  </span>
                </p>
                <button
                  type="button"
                  onClick={handleSaveClientId}
                  className="clay-btn-primary min-h-[40px] w-full cursor-pointer px-4 py-2 text-xs font-bold"
                >
                  Save Google Client ID
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

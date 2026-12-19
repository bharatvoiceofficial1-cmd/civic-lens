import {
  ArrowLeft,
  Award,
  Bell,
  ChevronRight,
  ClipboardList,
  Coins,
  Droplets,
  Home,
  LayoutGrid,
  Leaf,
  MapPin,
  Moon,
  QrCode,
  ScanBarcode,
  Server,
  ShieldAlert,
  Sun,
  User,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { CivicLensLogo } from './components/CivicLensLogo';
import { DesktopDashboard } from './components/DesktopDashboard';
import { GoogleAuthModal } from './components/GoogleAuthModal';
import { HomeHub, type AppSection } from './components/HomeHub';
import { InstallQrModal } from './components/InstallQrModal';
import { LandingSplash } from './components/LandingSplash';
import { LocationSetupModal } from './components/LocationSetupModal';
import { LostChildAlert } from './components/LostChildAlert';
import { MedicineScanner } from './components/MedicineScanner';
import { MobileReporter } from './components/MobileReporter';
import { ProductScanner } from './components/ProductScanner';
import { RewardsHub } from './components/RewardsHub';
import { ScrollReveal } from './components/ScrollReveal';
import { loadAuthSession, type AuthSession } from './services/authService';
import { syncOfflineDrafts } from './services/offlineDraftService';
import {
  checkBackendHealth,
  fetchComplaintsFromBackend,
  getApiBaseUrl,
  setApiBaseUrl,
} from './services/openMindAiService';
import {
  getRemainingCredits,
  loadRewardSession,
  type RewardSessionState,
} from './services/rewardService';
import type { CivicLocation, CivicReport } from './types/civic';

const SAVED_LOCATION_KEY = 'civiclens_saved_location_v1';
const THEME_STORAGE_KEY = 'civiclens_theme_v1';

const TOOL_TABS = new Set<AppSection>(['mobile', 'medicine', 'barcode', 'child']);

export function App() {
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    try {
      const saved = localStorage.getItem(THEME_STORAGE_KEY);
      if (saved === 'dark' || saved === 'light') return saved;
    } catch {
      // Ignore
    }
    return 'light';
  });
  const [activeTab, setActiveTab] = useState<AppSection>('home');
  const [reports, setReports] = useState<CivicReport[]>([]);
  const [loadingReports, setLoadingReports] = useState(false);
  const [rewardState, setRewardState] = useState<RewardSessionState>(() => loadRewardSession());
  const [backendStatus, setBackendStatus] = useState<{
    online: boolean;
    aiConfigured: boolean;
  }>({ online: false, aiConfigured: false });

  const [savedLocation, setSavedLocation] = useState<CivicLocation | null>(() => {
    try {
      const raw = localStorage.getItem(SAVED_LOCATION_KEY);
      if (raw) return JSON.parse(raw) as CivicLocation;
    } catch {
      // Ignore
    }
    return null;
  });

  const [showLocationModal, setShowLocationModal] = useState<boolean>(() => {
    try {
      return !localStorage.getItem(SAVED_LOCATION_KEY);
    } catch {
      return true;
    }
  });

  const [showServerModal, setShowServerModal] = useState(false);
  const [serverUrlDraft, setServerUrlDraft] = useState(() => getApiBaseUrl());
  const [authSession, setAuthSession] = useState<AuthSession | null>(() => loadAuthSession());
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [showInstallQrModal, setShowInstallQrModal] = useState(false);
  const [showLanding, setShowLanding] = useState<boolean>(() => {
    if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      return false;
    }
    return true;
  });

  const refreshRewards = useCallback(() => {
    setRewardState(loadRewardSession());
  }, []);

  const handleSaveLocation = (loc: CivicLocation) => {
    setSavedLocation(loc);
    try {
      localStorage.setItem(SAVED_LOCATION_KEY, JSON.stringify(loc));
    } catch {
      // Ignore
    }
    setShowLocationModal(false);
  };

  const fetchBackendData = useCallback(async () => {
    const health = await checkBackendHealth();
    if (health?.ok) {
      setBackendStatus({ online: true, aiConfigured: health.aiConfigured });
      await syncOfflineDrafts();
      const data = await fetchComplaintsFromBackend({ page: 1, limit: 50 });
      setReports(data.items || []);
    } else {
      setBackendStatus({ online: false, aiConfigured: false });
    }
  }, []);

  const loadBackendState = useCallback(async () => {
    setLoadingReports(true);
    try {
      await fetchBackendData();
    } catch {
      setBackendStatus({ online: false, aiConfigured: false });
    } finally {
      setLoadingReports(false);
    }
  }, [fetchBackendData]);

  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const health = await checkBackendHealth();
        if (!active) return;
        if (health?.ok) {
          setBackendStatus({ online: true, aiConfigured: health.aiConfigured });
          await syncOfflineDrafts();
          const data = await fetchComplaintsFromBackend({ page: 1, limit: 50 });
          if (active) setReports(data.items || []);
        } else {
          setBackendStatus({ online: false, aiConfigured: false });
        }
      } catch {
        if (active) setBackendStatus({ online: false, aiConfigured: false });
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const handleSaveServerUrl = async () => {
    setApiBaseUrl(serverUrlDraft);
    setShowServerModal(false);
    await loadBackendState();
  };

  const remainingCredits = getRemainingCredits(rewardState);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', theme === 'dark' ? '#0b110e' : '#f4f6f0');
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Ignore
    }
  }, [theme]);

  const navRootTab: AppSection = TOOL_TABS.has(activeTab) ? 'services' : activeTab;

  return (
    <div className="min-h-screen pb-28 text-[var(--cl-ink)] md:pb-12">
      {showLanding && <LandingSplash onFinish={() => setShowLanding(false)} />}

      {/* Header */}
      <header className="safe-top-header sticky top-0 z-30 border-b border-[var(--cl-line)] bg-[var(--cl-paper)]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-4 py-3 sm:px-6">
          <button
            type="button"
            onClick={() => setActiveTab('home')}
            className="flex cursor-pointer items-center gap-2.5 text-left"
          >
            <CivicLensLogo className="h-9 w-9 shrink-0 sm:h-10 sm:w-10" />
            <div>
              <h1 className="font-display text-base font-bold tracking-tight text-[var(--cl-ink)] sm:text-lg">
                CivicLens
              </h1>
              <p className="text-[11px] font-medium tracking-wide text-[var(--cl-ink-2)]">
                Civic &amp; Health Accountability
              </p>
            </div>
          </button>

          {/* Desktop Navigation */}
          <nav
            aria-label="Desktop navigation"
            className="neu-inset hidden p-1 lg:flex lg:gap-1"
          >
            {(
              [
                { id: 'home', label: 'Home', icon: Home },
                { id: 'services', label: 'Services', icon: LayoutGrid },
                { id: 'desktop', label: `Ledger (${reports.length})`, icon: ClipboardList },
                { id: 'rewards', label: 'Rewards', icon: Award },
                { id: 'profile', label: 'Profile', icon: User },
              ] as const
            ).map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                className={`inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-semibold transition-all ${
                  navRootTab === id
                    ? 'clay-nav-active text-[var(--cl-leaf-strong)]'
                    : 'text-[var(--cl-ink-2)] hover:bg-[var(--cl-card-2)] hover:text-[var(--cl-ink)]'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {label}
              </button>
            ))}
          </nav>

          <div className="flex items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={() => setTheme((prev) => (prev === 'light' ? 'dark' : 'light'))}
              className="clay-btn inline-flex h-9 w-9 cursor-pointer items-center justify-center text-[var(--cl-ink)]"
              title={theme === 'light' ? 'Switch to dusk mode' : 'Switch to daylight mode'}
              aria-label={theme === 'light' ? 'Switch to dusk mode' : 'Switch to daylight mode'}
            >
              {theme === 'light' ? (
                <Moon className="h-4 w-4 text-[var(--cl-ink)]" />
              ) : (
                <Sun className="h-4 w-4 text-[#bef264]" />
              )}
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('rewards')}
              className="clay-btn inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 px-2.5 py-1.5 font-mono text-xs font-semibold text-[var(--cl-ink)]"
              title="Daily Credits Remaining"
            >
              <Coins className="h-3.5 w-3.5 text-[var(--cl-leaf-strong)]" />
              <span>{remainingCredits === null ? '∞' : `${remainingCredits} cr`}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setServerUrlDraft(getApiBaseUrl());
                setShowServerModal(true);
              }}
              className="clay-btn relative inline-flex h-9 w-9 cursor-pointer items-center justify-center text-[var(--cl-ink)]"
              title={backendStatus.online ? 'Backend Online' : 'Backend Offline — Tap to configure'}
              aria-label="System notifications and server status"
            >
              <Bell className="h-4 w-4 text-[var(--cl-ink)]" />
              <span
                className={`absolute top-2 right-2 h-2 w-2 rounded-full ${
                  backendStatus.online ? 'bg-emerald-500' : 'bg-red-500'
                }`}
              />
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-6xl px-3.5 py-4 sm:px-6 sm:py-6">
        {TOOL_TABS.has(activeTab) && (
          <div className="mx-auto mb-4 flex max-w-2xl items-center justify-between">
            <button
              type="button"
              onClick={() => setActiveTab('home')}
              className="clay-btn inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[var(--cl-ink)]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Back to Home</span>
            </button>
            <button
              type="button"
              onClick={() => setShowLocationModal(true)}
              className="clay-btn inline-flex cursor-pointer items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[var(--cl-ink)]"
            >
              <MapPin className="h-3 w-3 text-[var(--cl-leaf-strong)]" />
              <span className="max-w-[140px] truncate">
                {savedLocation?.city || savedLocation?.ward || 'Set Location'}
              </span>
            </button>
          </div>
        )}

        <div key={activeTab} className="panel-enter">
          {activeTab === 'home' ? (
            <HomeHub
              reportsCount={reports.length}
              cityLabel={savedLocation ? `${savedLocation.ward}${savedLocation.city ? `, ${savedLocation.city}` : ''}` : undefined}
              onNavigate={setActiveTab}
              onOpenLocationModal={() => setShowLocationModal(true)}
            />
          ) : activeTab === 'services' ? (
            <div className="mx-auto max-w-2xl space-y-4">
              <ScrollReveal>
                <div className="clay-card p-5">
                  <h2 className="font-display text-lg font-bold text-white">All CivicLens Services</h2>
                  <p className="mt-1 text-xs text-slate-400">
                    Choose a civic, health, or emergency tool below.
                  </p>
                </div>
              </ScrollReveal>

              <div className="grid gap-3 sm:grid-cols-2">
                {[
                  {
                    id: 'mobile' as AppSection,
                    title: 'Municipal Issue Reporter',
                    desc: 'Snap potholes, garbage, water leaks & send directly to municipal authorities.',
                    icon: Droplets,
                    tint: 'bg-blue-500/15 text-blue-400 border-blue-400/25',
                  },
                  {
                    id: 'medicine' as AppSection,
                    title: 'MedScan & Pharmacies',
                    desc: 'Identify medicines, usage timing, warnings, and nearby medical stores.',
                    icon: Leaf,
                    tint: 'bg-emerald-500/15 text-emerald-400 border-emerald-400/25',
                  },
                  {
                    id: 'barcode' as AppSection,
                    title: 'Product & Barcode Scan',
                    desc: 'Scan EAN/UPC/ISBN barcodes for MRP, brief, precautions, and Amazon links.',
                    icon: ScanBarcode,
                    tint: 'bg-indigo-500/15 text-indigo-400 border-indigo-400/25',
                  },
                  {
                    id: 'child' as AppSection,
                    title: '112 Lost Child Alert',
                    desc: 'Generate a formal police application & instant 112 WhatsApp emergency alert.',
                    icon: ShieldAlert,
                    tint: 'bg-red-500/15 text-red-400 border-red-400/25',
                  },
                  {
                    id: 'desktop' as AppSection,
                    title: 'Complaint Ledger',
                    desc: `Track ${reports.length} submitted reports and live resolution timelines.`,
                    icon: ClipboardList,
                    tint: 'bg-amber-500/15 text-amber-400 border-amber-400/25',
                  },
                  {
                    id: 'rewards' as AppSection,
                    title: 'Civic Sevak Rewards',
                    desc: 'Earn Junior & Senior Civic Sevak certificates and daily scan credits.',
                    icon: Award,
                    tint: 'bg-sky-500/15 text-sky-400 border-sky-400/25',
                  },
                ].map(({ id, title, desc, icon: Icon, tint }, idx) => (
                  <ScrollReveal key={id} delayMs={idx * 45}>
                    <button
                      type="button"
                      onClick={() => setActiveTab(id)}
                      className="clay-card flex h-full w-full cursor-pointer flex-col justify-between p-4 text-left transition-all duration-200 hover:-translate-y-0.5 hover:border-white/20 active:scale-[0.99]"
                    >
                      <div className="flex items-start gap-3">
                        <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full border ${tint}`}>
                          <Icon className="h-5 w-5" />
                        </div>
                        <div>
                          <p className="font-display text-sm font-bold text-white">{title}</p>
                          <p className="mt-1 text-xs leading-relaxed text-slate-400">{desc}</p>
                        </div>
                      </div>
                      <div className="mt-3 flex items-center justify-end text-xs font-semibold text-blue-400">
                        <span>Open</span>
                        <ChevronRight className="h-3.5 w-3.5" />
                      </div>
                    </button>
                  </ScrollReveal>
                ))}
              </div>
            </div>
          ) : activeTab === 'mobile' ? (
            <MobileReporter
              savedLocation={savedLocation}
              onLocationUpdated={handleSaveLocation}
              onReportSaved={loadBackendState}
              onRewardUpdated={refreshRewards}
            />
          ) : activeTab === 'medicine' ? (
            <MedicineScanner
              savedLocation={savedLocation}
              onOpenLocationModal={() => setShowLocationModal(true)}
              onRewardUpdated={refreshRewards}
            />
          ) : activeTab === 'barcode' ? (
            <ProductScanner onRewardUpdated={refreshRewards} />
          ) : activeTab === 'child' ? (
            <LostChildAlert
              savedLocation={savedLocation}
              onOpenLocationModal={() => setShowLocationModal(true)}
              onRewardUpdated={refreshRewards}
            />
          ) : activeTab === 'rewards' ? (
            <RewardsHub
              rewardState={rewardState}
              authSession={authSession}
              onOpenAuthModal={() => setShowAuthModal(true)}
              onRewardUpdated={refreshRewards}
            />
          ) : activeTab === 'profile' ? (
            <div className="mx-auto max-w-2xl space-y-4">
              <ScrollReveal>
                <div className="clay-card p-5">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3.5">
                      {authSession?.user.picture ? (
                        <img
                          src={authSession.user.picture}
                          alt={authSession.user.name}
                          className="h-12 w-12 rounded-2xl object-cover"
                        />
                      ) : (
                        <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-white/10 bg-[#111829]">
                          <User className="h-6 w-6 text-blue-400" />
                        </div>
                      )}
                      <div>
                        <h2 className="font-display text-base font-bold text-white">
                          {authSession ? authSession.user.name : 'Guest Citizen'}
                        </h2>
                        <p className="text-xs text-slate-400">
                          {authSession ? authSession.user.email : 'Sign in to sync reports across Web & Android'}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowAuthModal(true)}
                      className="clay-btn-primary min-h-[38px] cursor-pointer px-3.5 py-1.5 text-xs font-bold"
                    >
                      {authSession ? 'Account' : 'Log In'}
                    </button>
                  </div>
                </div>
              </ScrollReveal>

              <ScrollReveal delayMs={50}>
                <div className="space-y-2.5">
                  <button
                    type="button"
                    onClick={() => setShowLocationModal(true)}
                    className="clay-card flex w-full cursor-pointer items-center justify-between p-4 text-left hover:border-white/20"
                  >
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-full border border-blue-400/25 bg-blue-500/15">
                        <MapPin className="h-5 w-5 text-blue-400" />
                      </div>
                      <div>
                        <p className="font-display text-sm font-bold text-white">Saved Location</p>
                        <p className="text-xs text-slate-400">
                          {savedLocation ? `${savedLocation.ward}, ${savedLocation.city}` : 'Tap to set your ward & city'}
                        </p>
                      </div>
                    </div>
                    <ChevronRight className="h-4 w-4 text-slate-400" />
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowInstallQrModal(true)}
                    className="clay-card flex w-full cursor-pointer items-center justify-between p-4 text-left hover:border-white/20"
                  >
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-full border border-emerald-400/25 bg-emerald-500/15">
                        <QrCode className="h-5 w-5 text-emerald-400" />
                      </div>
                      <div>
                        <p className="font-display text-sm font-bold text-white">Share Auto-Updating APK QR</p>
                        <p className="text-xs text-slate-400">
                          Anyone who scans installs the latest CivicLens APK
                        </p>
                      </div>
                    </div>
                    <ChevronRight className="h-4 w-4 text-slate-400" />
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setServerUrlDraft(getApiBaseUrl());
                      setShowServerModal(true);
                    }}
                    className="clay-card flex w-full cursor-pointer items-center justify-between p-4 text-left hover:border-white/20"
                  >
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-white/5">
                        {backendStatus.online ? (
                          <Wifi className="h-5 w-5 text-emerald-400" />
                        ) : (
                          <WifiOff className="h-5 w-5 text-red-400" />
                        )}
                      </div>
                      <div>
                        <p className="font-display text-sm font-bold text-white">Cloud Backend Status</p>
                        <p className="text-xs text-slate-400">
                          {backendStatus.online ? 'Connected to CivicLens Cloudflare API' : 'Offline — Tap to configure'}
                        </p>
                      </div>
                    </div>
                    <ChevronRight className="h-4 w-4 text-slate-400" />
                  </button>
                </div>
              </ScrollReveal>
            </div>
          ) : (
            <DesktopDashboard
              reports={reports}
              loading={loadingReports}
              onRefresh={loadBackendState}
            />
          )}
        </div>
      </main>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile navigation"
        className="safe-bottom-nav fixed right-0 bottom-0 left-0 z-30 border-t border-[var(--cl-line)] bg-[var(--cl-paper)]/95 px-2 pt-1.5 backdrop-blur-md lg:hidden"
      >
        <div className="mx-auto grid max-w-lg grid-cols-5 gap-1">
          {(
            [
              { id: 'home', label: 'Home', icon: Home },
              { id: 'services', label: 'Services', icon: LayoutGrid },
              { id: 'desktop', label: 'Ledger', icon: ClipboardList },
              { id: 'rewards', label: 'Rewards', icon: Award },
              { id: 'profile', label: 'Profile', icon: User },
            ] as const
          ).map(({ id, label, icon: Icon }) => {
            const isActive = navRootTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                className={`relative flex min-h-[52px] cursor-pointer flex-col items-center justify-center gap-1 rounded-xl text-[11px] font-semibold transition-all duration-200 ${
                  isActive ? 'text-[var(--cl-leaf-strong)]' : 'text-[var(--cl-ink-2)] hover:text-[var(--cl-ink)]'
                }`}
              >
                {isActive && (
                  <span className="absolute top-0 h-[2px] w-7 rounded-full bg-[var(--cl-leaf)] transition-all duration-300" />
                )}
                <Icon className={`h-[18px] w-[18px] ${isActive ? 'text-[var(--cl-leaf-strong)]' : 'text-[var(--cl-ink-2)]'}`} />
                <span>{label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Google Sign-In & Configuration Modal */}
      <GoogleAuthModal
        isOpen={showAuthModal}
        session={authSession}
        onSessionChanged={(next) => {
          setAuthSession(next);
          refreshRewards();
          loadBackendState();
        }}
        onClose={() => setShowAuthModal(false)}
      />

      {/* App Install QR Code Modal */}
      <InstallQrModal
        isOpen={showInstallQrModal}
        onClose={() => setShowInstallQrModal(false)}
      />

      {/* First-time & Reusable Location Onboarding Modal */}
      <LocationSetupModal
        isOpen={showLocationModal && !showLanding}
        isFirstTime={!savedLocation}
        currentLocation={savedLocation}
        onSave={handleSaveLocation}
        onClose={() => setShowLocationModal(false)}
      />

      {/* Backend Server URL Modal */}
      {showServerModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
        >
          <div className="clay-card w-full max-w-md p-6">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="neu-inset flex h-10 w-10 items-center justify-center text-white">
                  <Server className="h-4 w-4 text-blue-400" />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-white">Backend Server URL</h2>
                  <p className="text-xs text-slate-400">
                    Connected to CivicLens cloud API
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowServerModal(false)}
                className="clay-btn flex h-9 w-9 cursor-pointer items-center justify-center text-white"
                aria-label="Close"
              >
                <X className="h-4 w-4 text-white" />
              </button>
            </div>

            <div className="mt-5 space-y-3">
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-300">
                Server Base URL
              </label>
              <input
                type="url"
                value={serverUrlDraft}
                onChange={(e) => setServerUrlDraft(e.target.value)}
                placeholder="https://civiclens-api.civiclens-bharatvoice.workers.dev"
                className="neu-inset min-h-[44px] w-full px-3.5 py-2 font-mono text-sm text-white outline-none"
              />
            </div>

            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowServerModal(false)}
                className="clay-btn min-h-[44px] cursor-pointer px-4 py-2 text-sm font-bold text-white"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveServerUrl}
                className="clay-btn-primary min-h-[44px] cursor-pointer px-5 py-2 text-sm font-bold"
              >
                Connect
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;

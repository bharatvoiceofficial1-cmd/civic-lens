import {
  Award,
  Coins,
  LayoutDashboard,
  MapPin,
  Pill,
  QrCode,
  ScanBarcode,
  Server,
  Smartphone,
  User,
  UserCheck,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { CivicLensLogo } from './components/CivicLensLogo';
import { DesktopDashboard } from './components/DesktopDashboard';
import { GoogleAuthModal } from './components/GoogleAuthModal';
import { InstallQrModal } from './components/InstallQrModal';
import { LandingSplash } from './components/LandingSplash';
import { LocationSetupModal } from './components/LocationSetupModal';
import { LostChildAlert } from './components/LostChildAlert';
import { MedicineScanner } from './components/MedicineScanner';
import { MobileReporter } from './components/MobileReporter';
import { ProductScanner } from './components/ProductScanner';
import { RewardsHub } from './components/RewardsHub';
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

export function App() {
  const [activeTab, setActiveTab] = useState<'mobile' | 'medicine' | 'barcode' | 'child' | 'desktop' | 'rewards'>('mobile');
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

  const loadBackendState = useCallback(async () => {
    setLoadingReports(true);
    try {
      const health = await checkBackendHealth();
      if (health?.ok) {
        setBackendStatus({ online: true, aiConfigured: health.aiConfigured });
        await syncOfflineDrafts();
        const data = await fetchComplaintsFromBackend({ page: 1, limit: 50 });
        setReports(data.items || []);
      } else {
        setBackendStatus({ online: false, aiConfigured: false });
      }
    } catch {
      setBackendStatus({ online: false, aiConfigured: false });
    } finally {
      setLoadingReports(false);
    }
  }, []);

  useEffect(() => {
    loadBackendState();
  }, [loadBackendState]);

  const handleSaveServerUrl = async () => {
    setApiBaseUrl(serverUrlDraft);
    setShowServerModal(false);
    await loadBackendState();
  };

  const remainingCredits = getRemainingCredits(rewardState);

  return (
    <div className="min-h-screen bg-black pb-28 text-zinc-100 md:pb-10">
      {showLanding && <LandingSplash onFinish={() => setShowLanding(false)} />}

      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-white/10 bg-black/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2.5">
            <CivicLensLogo className="h-9 w-9 shrink-0 sm:h-10 sm:w-10" />
            <div>
              <h1 className="font-display text-base font-bold tracking-tight text-white sm:text-lg">
                CivicLens
              </h1>
              <p className="hidden text-[11px] font-medium tracking-wider text-zinc-400 uppercase sm:block">
                Civic &amp; Health Accountability
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="neu-inset hidden p-1 lg:flex lg:gap-1">
              {(
                [
                  { id: 'mobile', label: 'Report', icon: Smartphone },
                  { id: 'medicine', label: 'Medicine', icon: Pill },
                  { id: 'barcode', label: 'Barcode', icon: ScanBarcode },
                  { id: 'child', label: '112 Alert', icon: UserCheck },
                  { id: 'desktop', label: `Ledger (${reports.length})`, icon: LayoutDashboard },
                  { id: 'rewards', label: 'Rewards', icon: Award },
                ] as const
              ).map(({ id, label, icon: Icon }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setActiveTab(id)}
                  className={`inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition-all ${
                    activeTab === id
                      ? 'clay-nav-active text-white'
                      : 'text-zinc-400 hover:bg-white/5 hover:text-white'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5 text-white" />
                  {label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setActiveTab('rewards')}
              className="clay-btn inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 px-2.5 py-1.5 font-mono text-xs font-semibold text-white"
              title="Daily Credits Remaining"
            >
              <Coins className="h-3.5 w-3.5 text-white" />
              <span>{remainingCredits === null ? '∞' : `${remainingCredits} cr`}</span>
            </button>

            <button
              type="button"
              onClick={() => setShowInstallQrModal(true)}
              className="clay-btn inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-white"
              title="Share App Install QR Code"
              aria-label="Share App Install QR Code"
            >
              <QrCode className="h-3.5 w-3.5 text-white" />
              <span className="hidden sm:inline">Share QR</span>
            </button>

            <button
              type="button"
              onClick={() => setShowLocationModal(true)}
              className="clay-btn hidden min-h-[38px] cursor-pointer items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-white sm:inline-flex"
              title="Change Saved Location"
            >
              <MapPin className="h-3.5 w-3.5 text-white" />
              <span className="max-w-[96px] truncate">
                {savedLocation?.city || 'Location'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setShowAuthModal(true)}
              className="clay-btn inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-white"
              title="Account"
            >
              {authSession?.user.picture ? (
                <img
                  src={authSession.user.picture}
                  alt={authSession.user.name}
                  className="h-4 w-4 rounded-sm object-cover"
                />
              ) : (
                <User className="h-3.5 w-3.5 text-white" />
              )}
              <span className="max-w-[72px] truncate">
                {authSession ? authSession.user.name.split(' ')[0] : 'Log In'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                setServerUrlDraft(getApiBaseUrl());
                setShowServerModal(true);
              }}
              className="clay-btn hidden min-h-[38px] cursor-pointer items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-white sm:inline-flex"
              title="Backend Connection Status"
            >
              {backendStatus.online ? (
                <Wifi className="h-3.5 w-3.5 text-white" />
              ) : (
                <WifiOff className="h-3.5 w-3.5 text-zinc-400" />
              )}
            </button>
          </div>
        </div>

        {/* Mobile-only Location Strip so header never crowds */}
        <div className="flex items-center justify-between border-t border-white/10 px-4 py-2 sm:hidden">
          <button
            type="button"
            onClick={() => setShowLocationModal(true)}
            className="flex min-w-0 items-center gap-1.5 text-xs font-medium text-zinc-300"
          >
            <MapPin className="h-3 w-3 shrink-0 text-white" />
            <span className="truncate">
              {savedLocation ? `${savedLocation.ward}` : 'Tap to set your location'}
            </span>
          </button>
          <span
            className={`inline-flex shrink-0 items-center gap-1 text-[11px] font-medium ${
              backendStatus.online ? 'text-zinc-200' : 'text-zinc-500'
            }`}
          >
            {backendStatus.online ? (
              <Wifi className="h-3 w-3 text-white" />
            ) : (
              <WifiOff className="h-3 w-3 text-zinc-500" />
            )}
            {backendStatus.online ? 'Online' : 'Offline'}
          </span>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-7xl px-3.5 py-4 sm:px-6 sm:py-6">
        <div key={activeTab} className="panel-enter">
        {activeTab === 'mobile' ? (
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
        className="safe-bottom-nav fixed right-0 bottom-0 left-0 z-30 border-t border-white/10 bg-black/95 px-1.5 pt-2 backdrop-blur-md lg:hidden"
      >
        <div className="mx-auto grid max-w-lg grid-cols-6 gap-1">
          {(
            [
              { id: 'mobile', label: 'Report', icon: Smartphone },
              { id: 'medicine', label: 'Meds', icon: Pill },
              { id: 'barcode', label: 'Barcode', icon: ScanBarcode },
              { id: 'child', label: '112', icon: UserCheck },
              { id: 'desktop', label: 'Ledger', icon: LayoutDashboard },
              { id: 'rewards', label: 'Rewards', icon: Award },
            ] as const
          ).map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setActiveTab(id)}
              className={`flex min-h-[50px] cursor-pointer flex-col items-center justify-center gap-1 rounded-xl text-[10px] font-semibold transition-all ${
                activeTab === id
                  ? 'clay-nav-active text-white'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              <Icon className="h-3.5 w-3.5 text-white" />
              {label}
            </button>
          ))}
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
                  <Server className="h-4 w-4 text-white" />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-white">Backend Server URL</h2>
                  <p className="text-xs text-zinc-400">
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
              <label className="block text-xs font-bold uppercase tracking-wider text-zinc-300">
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

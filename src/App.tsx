import {
  Award,
  Coins,
  LayoutDashboard,
  MapPin,
  Pill,
  Server,
  ShieldAlert,
  Smartphone,
  User,
  UserCheck,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { DesktopDashboard } from './components/DesktopDashboard';
import { GoogleAuthModal } from './components/GoogleAuthModal';
import { LocationSetupModal } from './components/LocationSetupModal';
import { LostChildAlert } from './components/LostChildAlert';
import { MedicineScanner } from './components/MedicineScanner';
import { MobileReporter } from './components/MobileReporter';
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
  const [activeTab, setActiveTab] = useState<'mobile' | 'medicine' | 'child' | 'desktop' | 'rewards'>('mobile');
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
    <div className="min-h-screen bg-[#F6F1EC] pb-24 text-[#2B1D19] md:pb-10">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-[#E5DDD4] bg-[#F6F1EC]/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="clay-btn-dark flex h-11 w-11 items-center justify-center text-amber-300">
              <ShieldAlert className="h-5 w-5" />
            </div>
            <div>
              <h1 className="font-display text-lg font-bold tracking-tight text-[#2B1D19]">
                CivicLens AI
              </h1>
              <p className="text-xs text-[#6D4C41]">
                Civic &amp; Health Accountability
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="neu-inset hidden p-1 lg:flex lg:gap-1">
              <button
                type="button"
                onClick={() => setActiveTab('mobile')}
                className={`inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition-all ${
                  activeTab === 'mobile'
                    ? 'clay-btn text-[#3E2723]'
                    : 'text-[#6D4C41] hover:text-[#2B1D19]'
                }`}
              >
                <Smartphone className="h-3.5 w-3.5" />
                Report
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('medicine')}
                className={`inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition-all ${
                  activeTab === 'medicine'
                    ? 'clay-btn text-[#3E2723]'
                    : 'text-[#6D4C41] hover:text-[#2B1D19]'
                }`}
              >
                <Pill className="h-3.5 w-3.5" />
                Medicine
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('child')}
                className={`inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition-all ${
                  activeTab === 'child'
                    ? 'clay-btn text-[#3E2723]'
                    : 'text-[#6D4C41] hover:text-[#2B1D19]'
                }`}
              >
                <UserCheck className="h-3.5 w-3.5" />
                112 Alert
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('desktop')}
                className={`inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition-all ${
                  activeTab === 'desktop'
                    ? 'clay-btn text-[#3E2723]'
                    : 'text-[#6D4C41] hover:text-[#2B1D19]'
                }`}
              >
                <LayoutDashboard className="h-3.5 w-3.5" />
                Ledger ({reports.length})
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('rewards')}
                className={`inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition-all ${
                  activeTab === 'rewards'
                    ? 'clay-btn text-[#3E2723]'
                    : 'text-[#6D4C41] hover:text-[#2B1D19]'
                }`}
              >
                <Award className="h-3.5 w-3.5" />
                Rewards
              </button>
            </div>

            <button
              type="button"
              onClick={() => setActiveTab('rewards')}
              className="clay-btn inline-flex min-h-[40px] cursor-pointer items-center gap-1 px-2.5 py-1.5 font-mono text-xs font-bold text-[#3E2723]"
              title="Daily Credits Remaining"
            >
              <Coins className="h-3.5 w-3.5 text-amber-700" />
              <span>{remainingCredits === null ? 'Unlimited' : `${remainingCredits} cr`}</span>
            </button>

            <button
              type="button"
              onClick={() => setShowLocationModal(true)}
              className="clay-btn inline-flex min-h-[40px] cursor-pointer items-center gap-1 px-2.5 py-1.5 text-xs font-bold text-[#3E2723]"
              title="Change Saved Location"
            >
              <MapPin className="h-3.5 w-3.5 text-amber-800" />
              <span className="hidden max-w-[84px] truncate sm:inline">
                {savedLocation?.city || 'Location'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setShowAuthModal(true)}
              className="clay-btn inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 px-2.5 py-1.5 text-xs font-bold text-[#3E2723]"
              title="Google Sign-In & Configuration"
            >
              {authSession?.user.picture ? (
                <img
                  src={authSession.user.picture}
                  alt={authSession.user.name}
                  className="h-5 w-5 rounded-md object-cover"
                />
              ) : (
                <User className="h-3.5 w-3.5 text-[#5D3A2E]" />
              )}
              <span className="hidden max-w-[80px] truncate sm:inline">
                {authSession ? authSession.user.name.split(' ')[0] : 'Sign In'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                setServerUrlDraft(getApiBaseUrl());
                setShowServerModal(true);
              }}
              className={`clay-btn inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 px-2.5 py-1.5 text-xs font-bold ${
                backendStatus.online ? 'text-emerald-800' : 'text-amber-900'
              }`}
              title="Backend Connection Status"
            >
              {backendStatus.online ? (
                <Wifi className="h-3.5 w-3.5" />
              ) : (
                <WifiOff className="h-3.5 w-3.5" />
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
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
      </main>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile navigation"
        className="fixed right-0 bottom-0 left-0 z-30 border-t border-[#E5DDD4] bg-[#F6F1EC]/95 px-2 py-2.5 backdrop-blur-md lg:hidden"
      >
        <div className="mx-auto grid max-w-lg grid-cols-5 gap-1">
          <button
            type="button"
            onClick={() => setActiveTab('mobile')}
            className={`flex min-h-[44px] cursor-pointer flex-col items-center justify-center gap-0.5 rounded-xl text-[10px] font-bold transition-all ${
              activeTab === 'mobile'
                ? 'clay-btn text-[#4E342E]'
                : 'text-[#6D4C41] hover:text-[#2B1D19]'
            }`}
          >
            <Smartphone className="h-4 w-4" />
            Report
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('medicine')}
            className={`flex min-h-[44px] cursor-pointer flex-col items-center justify-center gap-0.5 rounded-xl text-[10px] font-bold transition-all ${
              activeTab === 'medicine'
                ? 'clay-btn text-[#4E342E]'
                : 'text-[#6D4C41] hover:text-[#2B1D19]'
            }`}
          >
            <Pill className="h-4 w-4" />
            Medicine
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('child')}
            className={`flex min-h-[44px] cursor-pointer flex-col items-center justify-center gap-0.5 rounded-xl text-[10px] font-bold transition-all ${
              activeTab === 'child'
                ? 'clay-btn text-[#4E342E]'
                : 'text-[#6D4C41] hover:text-[#2B1D19]'
            }`}
          >
            <UserCheck className="h-4 w-4" />
            112 Alert
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('desktop')}
            className={`flex min-h-[44px] cursor-pointer flex-col items-center justify-center gap-0.5 rounded-xl text-[10px] font-bold transition-all ${
              activeTab === 'desktop'
                ? 'clay-btn text-[#4E342E]'
                : 'text-[#6D4C41] hover:text-[#2B1D19]'
            }`}
          >
            <LayoutDashboard className="h-4 w-4" />
            Ledger
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('rewards')}
            className={`flex min-h-[44px] cursor-pointer flex-col items-center justify-center gap-0.5 rounded-xl text-[10px] font-bold transition-all ${
              activeTab === 'rewards'
                ? 'clay-btn text-[#4E342E]'
                : 'text-[#6D4C41] hover:text-[#2B1D19]'
            }`}
          >
            <Award className="h-4 w-4" />
            Rewards
          </button>
        </div>
      </nav>

      {/* Google Sign-In & Configuration Modal */}
      <GoogleAuthModal
        isOpen={showAuthModal}
        session={authSession}
        onSessionChanged={(next) => {
          setAuthSession(next);
          refreshRewards();
        }}
        onClose={() => setShowAuthModal(false)}
      />

      {/* First-time & Reusable Location Onboarding Modal */}
      <LocationSetupModal
        isOpen={showLocationModal}
        isFirstTime={!savedLocation}
        currentLocation={savedLocation}
        onSave={handleSaveLocation}
        onClose={() => setShowLocationModal(false)}
      />

      {/* Backend Server URL Modal */}
      {showServerModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/45 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
        >
          <div className="clay-card w-full max-w-md p-6">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="neu-inset flex h-11 w-11 items-center justify-center text-[#5D3A2E]">
                  <Server className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-[#2B1D19]">Backend Server URL</h2>
                  <p className="text-xs text-[#6D4C41]">
                    Connected to CivicLens cloud API
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowServerModal(false)}
                className="clay-btn flex h-10 w-10 cursor-pointer items-center justify-center text-[#6D4C41]"
                aria-label="Close"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-5 space-y-3">
              <label className="block text-xs font-bold uppercase tracking-wider text-[#4E342E]">
                Server Base URL
              </label>
              <input
                type="url"
                value={serverUrlDraft}
                onChange={(e) => setServerUrlDraft(e.target.value)}
                placeholder="https://civiclens-api.civiclens-bharatvoice.workers.dev"
                className="neu-inset min-h-[44px] w-full px-3.5 py-2 font-mono text-sm text-[#2B1D19] outline-none"
              />
            </div>

            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowServerModal(false)}
                className="clay-btn min-h-[44px] cursor-pointer px-4 py-2 text-sm font-bold text-[#4E342E]"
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

import {
  LayoutDashboard,
  MapPin,
  Pill,
  Server,
  ShieldAlert,
  Smartphone,
  UserCheck,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { DesktopDashboard } from './components/DesktopDashboard';
import { LocationSetupModal } from './components/LocationSetupModal';
import { LostChildAlert } from './components/LostChildAlert';
import { MedicineScanner } from './components/MedicineScanner';
import { MobileReporter } from './components/MobileReporter';
import { syncOfflineDrafts } from './services/offlineDraftService';
import {
  checkBackendHealth,
  fetchComplaintsFromBackend,
  getApiBaseUrl,
  setApiBaseUrl,
} from './services/openMindAiService';
import type { CivicLocation, CivicReport } from './types/civic';

const SAVED_LOCATION_KEY = 'civiclens_saved_location_v1';

export function App() {
  const [activeTab, setActiveTab] = useState<'mobile' | 'medicine' | 'child' | 'desktop'>('mobile');
  const [reports, setReports] = useState<CivicReport[]>([]);
  const [loadingReports, setLoadingReports] = useState(false);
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
            <div className="neu-inset hidden p-1 md:flex md:gap-1.5">
              <button
                type="button"
                onClick={() => setActiveTab('mobile')}
                className={`inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-bold transition-all ${
                  activeTab === 'mobile'
                    ? 'clay-btn text-[#3E2723]'
                    : 'text-[#6D4C41] hover:text-[#2B1D19]'
                }`}
              >
                <Smartphone className="h-3.5 w-3.5" />
                Report Issue
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('medicine')}
                className={`inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-bold transition-all ${
                  activeTab === 'medicine'
                    ? 'clay-btn text-[#3E2723]'
                    : 'text-[#6D4C41] hover:text-[#2B1D19]'
                }`}
              >
                <Pill className="h-3.5 w-3.5" />
                Medicine Scan
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('child')}
                className={`inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-bold transition-all ${
                  activeTab === 'child'
                    ? 'clay-btn text-[#3E2723]'
                    : 'text-[#6D4C41] hover:text-[#2B1D19]'
                }`}
              >
                <UserCheck className="h-3.5 w-3.5" />
                Child Alert (112)
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('desktop')}
                className={`inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-bold transition-all ${
                  activeTab === 'desktop'
                    ? 'clay-btn text-[#3E2723]'
                    : 'text-[#6D4C41] hover:text-[#2B1D19]'
                }`}
              >
                <LayoutDashboard className="h-3.5 w-3.5" />
                Complaints ({reports.length})
              </button>
            </div>

            <button
              type="button"
              onClick={() => setShowLocationModal(true)}
              className="clay-btn inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-[#3E2723]"
              title="Change Saved Location"
            >
              <MapPin className="h-3.5 w-3.5 text-amber-800" />
              <span className="max-w-[96px] truncate">
                {savedLocation?.city || 'Set Location'}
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
          />
        ) : activeTab === 'medicine' ? (
          <MedicineScanner
            savedLocation={savedLocation}
            onOpenLocationModal={() => setShowLocationModal(true)}
          />
        ) : activeTab === 'child' ? (
          <LostChildAlert
            savedLocation={savedLocation}
            onOpenLocationModal={() => setShowLocationModal(true)}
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
        className="fixed right-0 bottom-0 left-0 z-30 border-t border-[#E5DDD4] bg-[#F6F1EC]/95 px-2 py-2.5 backdrop-blur-md md:hidden"
      >
        <div className="mx-auto grid max-w-md grid-cols-4 gap-1.5">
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
            Ledger ({reports.length})
          </button>
        </div>
      </nav>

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

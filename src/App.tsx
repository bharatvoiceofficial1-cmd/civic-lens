import {
  ArrowLeft,
  Award,
  ChevronRight,
  ClipboardList,
  Droplets,
  Flame,
  Home,
  Layers,
  LayoutGrid,
  Leaf,
  Map as MapIcon,
  MapPin,
  Moon,
  QrCode,
  ScanBarcode,
  ShieldAlert,
  Snowflake,
  Sparkles,
  Sun,
  Thermometer,
  User,
  Utensils,
  Wind,
} from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AiModelsHub } from './components/AiModelsHub';
import { AiStudioPage } from './components/AiStudioPage';
import { CivicLensLogo } from './components/CivicLensLogo';
import { ClimateMonitorModal } from './components/ClimateMonitorModal';
import { DesktopDashboard } from './components/DesktopDashboard';
import { EmergencyRadarModal } from './components/EmergencyRadarModal';
import { FoodFssaiScanner } from './components/FoodFssaiScanner';
import { GoogleAuthModal } from './components/GoogleAuthModal';
import { HomeHub, type AppSection } from './components/HomeHub';
import { InstallQrModal } from './components/InstallQrModal';
import { LandingSplash } from './components/LandingSplash';
import { LiveMap } from './components/LiveMap';
import { LocationSetupModal } from './components/LocationSetupModal';
import { LostChildAlert } from './components/LostChildAlert';
import { MedicineScanner } from './components/MedicineScanner';
import { MobileReporter } from './components/MobileReporter';
import { ProductScanner } from './components/ProductScanner';
import { RewardsHub } from './components/RewardsHub';
import { ScrollReveal } from './components/ScrollReveal';
import { loadAuthSession, verifySessionOnServer, type AuthSession } from './services/authService';
import { syncOfflineDrafts } from './services/offlineDraftService';
import {
  checkBackendHealth,
  fetchActiveEmergencies,
  fetchClimateLogs,
  fetchComplaintsFromBackend,
  fetchLiveClimate,
} from './services/openMindAiService';
import {
  loadRewardSession,
  type RewardSessionState,
} from './services/rewardService';
import type {
  CivicLocation,
  CivicReport,
  ClimateLiveSnapshot,
  ClimateLogEntry,
  EmergencyAlertItem,
} from './types/civic';

const SAVED_LOCATION_KEY = 'civiclens_saved_location_v1';
const THEME_STORAGE_KEY = 'civiclens_theme_v1';

const TOOL_TABS = new Set<AppSection>(['mobile', 'medicine', 'barcode', 'food', 'map', 'child', 'studio', 'models']);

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
  const [emergencyAlerts, setEmergencyAlerts] = useState<EmergencyAlertItem[]>([]);
  const [selectedMapPin, setSelectedMapPin] = useState<{ lat: number; lng: number } | null>(null);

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

  const [authSession, setAuthSession] = useState<AuthSession | null>(() => loadAuthSession());
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [showInstallQrModal, setShowInstallQrModal] = useState(false);
  const [climateSnapshot, setClimateSnapshot] = useState<ClimateLiveSnapshot | null>(null);
  const [climateLogs, setClimateLogs] = useState<ClimateLogEntry[]>([]);
  const [climateLoading, setClimateLoading] = useState(false);
  const [climateError, setClimateError] = useState<string | null>(null);
  const [showClimateModal, setShowClimateModal] = useState(false);
  const [climateBannerDismissed, setClimateBannerDismissed] = useState(false);
  const [testAlertBanner, setTestAlertBanner] = useState<{
    kind: 'heat' | 'cold';
    title: string;
    message: string;
  } | null>(null);
  const [heatLimit, setHeatLimit] = useState<number>(() => {
    try {
      const v = Number(localStorage.getItem('civiclens_heat_limit_c'));
      return v >= 30 && v <= 52 ? v : 40;
    } catch {
      return 40;
    }
  });
  const [coldLimit, setColdLimit] = useState<number>(() => {
    try {
      const v = Number(localStorage.getItem('civiclens_cold_limit_c'));
      return v >= -15 && v <= 20 ? v : 8;
    } catch {
      return 8;
    }
  });
  const lastVibratedKeyRef = useRef<string>('');
  const [showLanding, setShowLanding] = useState<boolean>(() => {
    if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      return false;
    }
    try {
      return sessionStorage.getItem('civiclens_splash_seen') !== '1';
    } catch {
      return false;
    }
  });

  const handleFinishLanding = useCallback(() => {
    setShowLanding(false);
    try {
      sessionStorage.setItem('civiclens_splash_seen', '1');
    } catch {
      // Ignore
    }
  }, []);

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
      await syncOfflineDrafts();
      const data = await fetchComplaintsFromBackend({ page: 1, limit: 50 });
      setReports(data.items || []);
    }
  }, []);

  const loadBackendState = useCallback(async () => {
    setLoadingReports(true);
    try {
      await fetchBackendData();
    } catch {
      // Ignore transient network errors
    } finally {
      setLoadingReports(false);
    }
  }, [fetchBackendData]);

  const refreshEmergencies = useCallback(async () => {
    try {
      const list = await fetchActiveEmergencies();
      setEmergencyAlerts(list);
    } catch {
      // Ignore transient network errors
    }
  }, []);

  useEffect(() => {
    let active = true;
    void fetchActiveEmergencies()
      .then((list) => {
        if (active) setEmergencyAlerts(list);
      })
      .catch(() => {
        // Ignore transient network errors
      });
    const id = window.setInterval(() => {
      void refreshEmergencies();
    }, 8000);
    return () => {
      active = false;
      window.clearInterval(id);
    };
  }, [refreshEmergencies]);

  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const [verifiedSession, complaintsRes] = await Promise.all([
          verifySessionOnServer(),
          fetchComplaintsFromBackend({ page: 1, limit: 50 }),
        ]);
        if (!active) return;
        setAuthSession(verifiedSession);
        setReports(complaintsRes.items || []);
        void syncOfflineDrafts().then(() => {
          if (active) {
            void fetchComplaintsFromBackend({ page: 1, limit: 50 })
              .then((res) => {
                if (active) setReports(res.items || []);
              })
              .catch(() => {});
          }
        });
      } catch {
        // Ignore transient network errors
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const triggerDangerVibration = useCallback(() => {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate([450, 150, 450, 150, 650]);
    }
  }, []);

  const refreshClimate = useCallback(
    async (shouldLog = true) => {
      setClimateLoading(true);
      setClimateError(null);
      try {
        const lat = savedLocation?.latitude || 25.3176;
        const lng = savedLocation?.longitude || 82.9739;
        const city = savedLocation?.city || savedLocation?.ward || 'India Monitor';
        const snap = await fetchLiveClimate({
          latitude: lat,
          longitude: lng,
          city,
          heatLimit,
          coldLimit,
          log: shouldLog,
        });
        setClimateSnapshot(snap);
        if (snap.should_vibrate) {
          const alertKey = `${snap.alert_level}:${snap.temperature_c}:${heatLimit}:${coldLimit}`;
          if (lastVibratedKeyRef.current !== alertKey) {
            lastVibratedKeyRef.current = alertKey;
            setClimateBannerDismissed(false);
            triggerDangerVibration();
          }
        }
        const logs = await fetchClimateLogs();
        setClimateLogs(logs);
      } catch (err) {
        setClimateError(err instanceof Error ? err.message : 'Unable to load live climate data.');
      } finally {
        setClimateLoading(false);
      }
    },
    [savedLocation, heatLimit, coldLimit, triggerDangerVibration]
  );

  useEffect(() => {
    let active = true;
    const lat = savedLocation?.latitude || 25.3176;
    const lng = savedLocation?.longitude || 82.9739;
    const city = savedLocation?.city || savedLocation?.ward || 'India Monitor';

    void fetchLiveClimate({
      latitude: lat,
      longitude: lng,
      city,
      heatLimit,
      coldLimit,
      log: true,
    })
      .then((snap) => {
        if (!active) return;
        setClimateSnapshot(snap);
        setClimateError(null);
        if (snap.should_vibrate) {
          const alertKey = `${snap.alert_level}:${snap.temperature_c}:${heatLimit}:${coldLimit}`;
          if (lastVibratedKeyRef.current !== alertKey) {
            lastVibratedKeyRef.current = alertKey;
            setClimateBannerDismissed(false);
            triggerDangerVibration();
          }
        }
        return fetchClimateLogs();
      })
      .then((logs) => {
        if (active && logs) setClimateLogs(logs);
      })
      .catch(() => {
        // Ignore transient network errors on background poll
      });

    const id = window.setInterval(() => {
      void refreshClimate(true);
    }, 180000);
    return () => {
      active = false;
      window.clearInterval(id);
    };
  }, [savedLocation, heatLimit, coldLimit, refreshClimate, triggerDangerVibration]);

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
      {showLanding && <LandingSplash onFinish={handleFinishLanding} />}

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
                { id: 'studio', label: 'AI Studio', icon: Sparkles },
                { id: 'models', label: 'Models', icon: Layers },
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

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setShowClimateModal(true)}
              className={`clay-btn inline-flex h-9 cursor-pointer items-center gap-1.5 px-2.5 text-xs font-bold ${
                climateSnapshot?.should_vibrate
                  ? 'border-red-500/50 text-red-600'
                  : 'text-[var(--cl-ink)]'
              }`}
              title="Open Live Climate, AQI & School Ground Safety Window"
            >
              <Thermometer className="h-3.5 w-3.5 text-orange-500" />
              <span>
                {climateSnapshot ? `${climateSnapshot.temperature_c}°C` : 'Climate'}
              </span>
              {climateSnapshot && (
                <span className="hidden rounded-md bg-[var(--cl-card-2)] px-1.5 py-0.5 font-mono text-[10px] sm:inline">
                  AQI {climateSnapshot.aqi}
                </span>
              )}
            </button>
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
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-6xl px-3.5 py-4 sm:px-6 sm:py-6">
        {/* Severe Heat / Severe Cold / Hazardous AQI Vibration Alert Banner */}
        {(testAlertBanner || (climateSnapshot?.should_vibrate && !climateBannerDismissed)) && (
          <div className="mx-auto mb-4 max-w-2xl rounded-2xl border border-red-500/50 bg-gradient-to-r from-[#3a0d0d] via-[#5b1414] to-[#3a0d0d] p-4 text-white shadow-lg">
            <div className="flex items-start gap-3">
              {testAlertBanner?.kind === 'cold' || climateSnapshot?.alert_level === 'severe_cold' ? (
                <Snowflake className="mt-0.5 h-5 w-5 shrink-0 text-sky-300" />
              ) : (
                <Flame className="mt-0.5 h-5 w-5 shrink-0 text-amber-300" />
              )}
              <div className="flex-1">
                <p className="font-mono text-[10px] font-bold tracking-wider text-red-200 uppercase">
                  Severe Climate Alert · Phone Vibrated
                </p>
                <p className="font-display text-sm font-bold text-white">
                  {testAlertBanner ? testAlertBanner.title : climateSnapshot?.alert_title}
                </p>
                <p className="mt-0.5 text-xs text-red-100/90">
                  {testAlertBanner ? testAlertBanner.message : climateSnapshot?.ground_advisory}
                </p>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setShowClimateModal(true)}
                    className="cursor-pointer rounded-xl bg-white px-3 py-1.5 text-xs font-bold text-red-900"
                  >
                    Open Climate Window
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setTestAlertBanner(null);
                      setClimateBannerDismissed(true);
                    }}
                    className="cursor-pointer rounded-xl border border-white/25 bg-white/10 px-3 py-1.5 text-xs font-bold text-white"
                  >
                    Dismiss
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Always-On Live Climate & Ground Safety Strip */}
        <div className="mx-auto mb-4 max-w-2xl">
          <button
            type="button"
            onClick={() => setShowClimateModal(true)}
            className="clay-card flex w-full cursor-pointer items-center justify-between gap-3 px-4 py-3 text-left transition hover:border-[var(--cl-leaf)]/40"
          >
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-500/15 text-amber-600">
                <Thermometer className="h-4.5 w-4.5" />
              </div>
              <div>
                <p className="text-xs font-bold text-[var(--cl-ink)]">
                  {climateSnapshot
                    ? `${climateSnapshot.city}: ${climateSnapshot.temperature_c}°C (Feels ${climateSnapshot.apparent_temp_c}°C) · ${climateSnapshot.weather_label}`
                    : 'All-Time Climate, AQI & School Ground Monitor'}
                </p>
                <p className="text-[11px] text-[var(--cl-ink-2)]">
                  {climateSnapshot
                    ? `AQI ${climateSnapshot.aqi} (${climateSnapshot.aqi_category}) · Wind ${climateSnapshot.wind_speed_kmh} km/h · Tap for forecast & logs`
                    : 'Loading real-time weather, AQI & heat/cold alerts...'}
                </p>
              </div>
            </div>
            <span className="inline-flex items-center gap-1 rounded-lg bg-[var(--cl-card-2)] px-2 py-1 text-[10px] font-bold text-[var(--cl-leaf-strong)]">
              <Wind className="h-3 w-3" />
              Details
            </span>
          </button>
        </div>

        <EmergencyRadarModal
          alerts={emergencyAlerts}
          savedLocation={savedLocation}
          citizenName={authSession?.user.name || rewardState.citizenName || 'CivicLens Citizen'}
          onRefresh={refreshEmergencies}
        />

        {TOOL_TABS.has(activeTab) && (
          <div className="mx-auto mb-4 flex max-w-2xl items-center">
            <button
              type="button"
              onClick={() => setActiveTab('home')}
              className="clay-btn inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[var(--cl-ink)]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Back to Home</span>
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
                    id: 'food' as AppSection,
                    title: 'Packaged Food & FSSAI',
                    desc: 'Check FSSAI license, expiry usability, sugar/sodium alerts & allergens.',
                    icon: Utensils,
                    tint: 'bg-lime-500/15 text-lime-600 border-lime-500/25',
                  },
                  {
                    id: 'map' as AppSection,
                    title: 'Live Civic Issues Map',
                    desc: 'Explore reported civic issues on OpenStreetMap and report at any map pin.',
                    icon: MapIcon,
                    tint: 'bg-teal-500/15 text-teal-600 border-teal-500/25',
                  },
                  {
                    id: 'child' as AppSection,
                    title: '112 Lost Child Alert',
                    desc: 'Generate a formal police application & instant 112 WhatsApp emergency alert.',
                    icon: ShieldAlert,
                    tint: 'bg-red-500/15 text-red-400 border-red-400/25',
                  },
                  {
                    id: 'studio' as AppSection,
                    title: 'AI Studio & Plugins',
                    desc: 'Start your next idea, launch any AI module, and add custom web plugins.',
                    icon: Sparkles,
                    tint: 'bg-lime-500/15 text-lime-500 border-lime-500/30',
                  },
                  {
                    id: 'models' as AppSection,
                    title: 'AI Models Directory (60)',
                    desc: 'Top 10 ranked models each for coding, video, image, reasoning, audio & vision with HF links.',
                    icon: Layers,
                    tint: 'bg-emerald-500/15 text-emerald-500 border-emerald-500/30',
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
              initialPin={selectedMapPin}
              onLocationUpdated={handleSaveLocation}
              onReportSaved={loadBackendState}
              onRewardUpdated={refreshRewards}
              onEmergencyBroadcasted={() => void refreshEmergencies()}
            />
          ) : activeTab === 'medicine' ? (
            <MedicineScanner
              savedLocation={savedLocation}
              onOpenLocationModal={() => setShowLocationModal(true)}
              onRewardUpdated={refreshRewards}
            />
          ) : activeTab === 'barcode' ? (
            <ProductScanner onRewardUpdated={refreshRewards} />
          ) : activeTab === 'food' ? (
            <FoodFssaiScanner onRewardUpdated={refreshRewards} />
          ) : activeTab === 'map' ? (
            <LiveMap
              savedLocation={savedLocation}
              onReportAtPin={(lat, lng) => {
                setSelectedMapPin({ lat, lng });
                setActiveTab('mobile');
              }}
            />
          ) : activeTab === 'child' ? (
            <LostChildAlert
              savedLocation={savedLocation}
              onOpenLocationModal={() => setShowLocationModal(true)}
              onRewardUpdated={refreshRewards}
            />
          ) : activeTab === 'studio' ? (
            <AiStudioPage reportsCount={reports.length} onNavigate={setActiveTab} />
          ) : activeTab === 'models' ? (
            <AiModelsHub />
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
                        <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-[var(--cl-line)] bg-[var(--cl-card-2)]">
                          <User className="h-6 w-6 text-[var(--cl-leaf-strong)]" />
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

      {/* All-Time Climate, AQI & Severe Heat/Cold Monitor Window */}
      <ClimateMonitorModal
        isOpen={showClimateModal}
        snapshot={climateSnapshot}
        logs={climateLogs}
        loading={climateLoading}
        error={climateError}
        heatLimit={heatLimit}
        coldLimit={coldLimit}
        onChangeHeatLimit={(next) => {
          setHeatLimit(next);
          try {
            localStorage.setItem('civiclens_heat_limit_c', String(next));
          } catch {
            // Ignore
          }
        }}
        onChangeColdLimit={(next) => {
          setColdLimit(next);
          try {
            localStorage.setItem('civiclens_cold_limit_c', String(next));
          } catch {
            // Ignore
          }
        }}
        onRefresh={() => void refreshClimate(true)}
        onTestVibration={(kind) => {
          triggerDangerVibration();
          setTestAlertBanner(
            kind === 'heat'
              ? {
                  kind: 'heat',
                  title: `TEST SEVERE HEAT ALERT (≥ ${heatLimit}°C)`,
                  message:
                    'Severe heat threshold reached! Suspend outdoor school/ground activities and hydrate immediately.',
                }
              : {
                  kind: 'cold',
                  title: `TEST SEVERE COLD ALERT (≤ ${coldLimit}°C)`,
                  message:
                    'Severe cold wave threshold reached! Avoid prolonged outdoor ground exposure and wear thermal layers.',
                }
          );
          setShowClimateModal(false);
        }}
        onClose={() => setShowClimateModal(false)}
      />
    </div>
  );
}

export default App;

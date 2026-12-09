import { KeyRound, LayoutDashboard, ShieldAlert, Smartphone } from 'lucide-react';
import { useEffect, useState } from 'react';
import { ApiKeyModal } from './components/ApiKeyModal';
import { DesktopDashboard } from './components/DesktopDashboard';
import { MobileReporter } from './components/MobileReporter';
import { locationFromPreset } from './services/geoAndContractorService';
import type { CivicReport } from './types/civic';

const STORAGE_REPORTS_KEY = 'civiclens_reports_v1';
const STORAGE_API_KEY = 'civiclens_gemini_key_v1';

const SEED_IMAGE_SVG =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="240" viewBox="0 0 400 240"><rect width="400" height="240" fill="#0f172a"/><path d="M0 160 Q120 140 210 175 T400 150 L400 240 L0 240 Z" fill="#334155"/><ellipse cx="195" cy="182" rx="58" ry="18" fill="#020617" stroke="#0369a1" stroke-width="2"/><text x="200" y="95" text-anchor="middle" fill="#cbd5e1" font-family="sans-serif" font-size="14">Sample Road Hazard Capture</text></svg>`
  );

const INITIAL_SEED_REPORTS: CivicReport[] = [
  {
    id: 'CIV-104821',
    createdAt: new Date(Date.now() - 1000 * 60 * 90).toISOString(),
    imageUrl: SEED_IMAGE_SVG,
    location: locationFromPreset('ahmedabad_navrangpura'),
    analysis: {
      is_valid_civic_issue: true,
      rejection_reason: null,
      issue_title: 'Deep Asphalt Pothole Near Crossroad',
      issue_description:
        'A deep crater-like pothole on newly laid asphalt posing severe risk to two-wheelers.',
      responsible_department: 'Roads & Public Works (PWD)',
      severity: 'High',
      safety_hazard_note: 'Located near St. Xavier’s College junction with heavy student traffic.',
      warranty_flag: true,
      application_language: 'English',
      whatsapp_application_text:
        "To, The Ward Officer, Ahmedabad Municipal Corporation (AMC).\n\nReporting a deep pothole near St. Xavier's Cross Road, Navrangpura Ward 14. Road was built on 2024-04-18 by Vardhman InfraBuild Pvt. Ltd. (+91 98250 44120) under 5-Year DLP Warranty. Kindly enforce repair at contractor cost.",
    },
    status: 'Sent via WhatsApp',
    mode: 'demo-simulation',
  },
  {
    id: 'CIV-104790',
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 5).toISOString(),
    imageUrl: SEED_IMAGE_SVG,
    location: locationFromPreset('bengaluru_indiranagar'),
    analysis: {
      is_valid_civic_issue: true,
      rejection_reason: null,
      issue_title: 'Exposed Live Streetlight Junction Box',
      issue_description:
        'Open electrical junction panel on pedestrian footpath with exposed wiring.',
      responsible_department: 'Electrical & Streetlighting Dept',
      severity: 'Critical',
      safety_hazard_note: 'High electrocution hazard during rain for pedestrians.',
      warranty_flag: true,
      application_language: 'English',
      whatsapp_application_text:
        'Urgent: Exposed streetlight junction box on 100 Feet Road, Indiranagar (Ward 80). Immediate electrical isolation and sealing requested.',
    },
    status: 'Resolved',
    mode: 'demo-simulation',
  },
];

export function App() {
  const [activeTab, setActiveTab] = useState<'mobile' | 'desktop'>('mobile');
  const [apiKey, setApiKey] = useState<string>(() => localStorage.getItem(STORAGE_API_KEY) || '');
  const [isKeyModalOpen, setIsKeyModalOpen] = useState(false);

  const [reports, setReports] = useState<CivicReport[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_REPORTS_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // Ignore corrupted localStorage
    }
    return INITIAL_SEED_REPORTS;
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_REPORTS_KEY, JSON.stringify(reports));
    } catch {
      // Ignore quota errors
    }
  }, [reports]);

  const handleSaveApiKey = (newKey: string) => {
    setApiKey(newKey);
    if (newKey) {
      localStorage.setItem(STORAGE_API_KEY, newKey);
    } else {
      localStorage.removeItem(STORAGE_API_KEY);
    }
  };

  const handleReportCreated = (report: CivicReport) => {
    setReports((prev) => [report, ...prev]);
  };

  const handleMarkSent = (reportId: string) => {
    setReports((prev) =>
      prev.map((r) => (r.id === reportId ? { ...r, status: 'Sent via WhatsApp' } : r))
    );
  };

  const handleUpdateStatus = (reportId: string, status: CivicReport['status']) => {
    setReports((prev) => prev.map((r) => (r.id === reportId ? { ...r, status } : r)));
  };

  return (
    <div className="min-h-screen bg-slate-50 pb-20 text-slate-950 md:pb-8">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-900 text-sky-400">
              <ShieldAlert className="h-5 w-5" />
            </div>
            <div>
              <h1 className="font-display text-lg font-bold tracking-tight text-slate-950">
                CivicLens AI
              </h1>
              <p className="text-xs text-slate-600">
                Open-Mind Civic Vision · Ward & Contractor Accountability
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="hidden rounded-xl border border-slate-200 bg-slate-100 p-1 md:flex">
              <button
                type="button"
                onClick={() => setActiveTab('mobile')}
                className={`inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-bold transition-all ${
                  activeTab === 'mobile'
                    ? 'bg-white text-slate-950 shadow-xs'
                    : 'text-slate-600 hover:text-slate-950'
                }`}
              >
                <Smartphone className="h-3.5 w-3.5" />
                Citizen Reporter
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('desktop')}
                className={`inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-bold transition-all ${
                  activeTab === 'desktop'
                    ? 'bg-white text-slate-950 shadow-xs'
                    : 'text-slate-600 hover:text-slate-950'
                }`}
              >
                <LayoutDashboard className="h-3.5 w-3.5" />
                Accountability Desk
              </button>
            </div>

            <button
              type="button"
              onClick={() => setIsKeyModalOpen(true)}
              className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-800 transition-colors hover:bg-slate-100"
              title="Configure Gemini API Key"
            >
              <KeyRound className="h-3.5 w-3.5 text-sky-700" />
              <span className="hidden sm:inline">{apiKey ? 'API Connected' : 'Add Gemini Key'}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-7xl px-4 py-5 sm:px-6">
        {activeTab === 'mobile' ? (
          <MobileReporter
            apiKey={apiKey}
            onOpenApiKeyModal={() => setIsKeyModalOpen(true)}
            onReportCreated={handleReportCreated}
            onMarkSent={handleMarkSent}
          />
        ) : (
          <DesktopDashboard reports={reports} onUpdateStatus={handleUpdateStatus} />
        )}
      </main>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile navigation"
        className="fixed right-0 bottom-0 left-0 z-30 border-t border-slate-200 bg-white/95 px-4 py-2 backdrop-blur-md md:hidden"
      >
        <div className="mx-auto grid max-w-md grid-cols-3 gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('mobile')}
            className={`flex min-h-[44px] cursor-pointer flex-col items-center justify-center gap-0.5 rounded-xl text-[11px] font-bold transition-colors ${
              activeTab === 'mobile'
                ? 'bg-sky-50 text-sky-800'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <Smartphone className="h-4 w-4" />
            Report
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('desktop')}
            className={`flex min-h-[44px] cursor-pointer flex-col items-center justify-center gap-0.5 rounded-xl text-[11px] font-bold transition-colors ${
              activeTab === 'desktop'
                ? 'bg-sky-50 text-sky-800'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <LayoutDashboard className="h-4 w-4" />
            Ledger ({reports.length})
          </button>
          <button
            type="button"
            onClick={() => setIsKeyModalOpen(true)}
            className="flex min-h-[44px] cursor-pointer flex-col items-center justify-center gap-0.5 rounded-xl text-[11px] font-bold text-slate-600 transition-colors hover:bg-slate-100"
          >
            <KeyRound className="h-4 w-4 text-sky-700" />
            {apiKey ? 'Key Active' : 'AI Key'}
          </button>
        </div>
      </nav>

      <ApiKeyModal
        isOpen={isKeyModalOpen}
        currentKey={apiKey}
        onSave={handleSaveApiKey}
        onClose={() => setIsKeyModalOpen(false)}
      />
    </div>
  );
}

export default App;

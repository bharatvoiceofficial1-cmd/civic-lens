import { KeyRound, LayoutDashboard, ShieldAlert, Smartphone } from 'lucide-react';
import { useEffect, useState } from 'react';
import { ApiKeyModal } from './components/ApiKeyModal';
import { DesktopDashboard } from './components/DesktopDashboard';
import { MobileReporter } from './components/MobileReporter';
import type { CivicReport } from './types/civic';

const STORAGE_REPORTS_KEY = 'civiclens_reports_v2';
const STORAGE_API_KEY = 'civiclens_gemini_key_v1';

export function App() {
  const [activeTab, setActiveTab] = useState<'mobile' | 'desktop'>('mobile');
  const [apiKey, setApiKey] = useState<string>(() => localStorage.getItem(STORAGE_API_KEY) || '');
  const [isKeyModalOpen, setIsKeyModalOpen] = useState(false);

  const [reports, setReports] = useState<CivicReport[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_REPORTS_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // Ignore corrupted localStorage
    }
    return [];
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
    <div className="min-h-screen bg-[#F6F1EC] pb-24 text-[#2B1D19] md:pb-10">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-[#E5DDD4] bg-[#F6F1EC]/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="clay-btn-dark flex h-11 w-11 items-center justify-center text-amber-300">
              <ShieldAlert className="h-5 w-5" />
            </div>
            <div>
              <h1 className="font-display text-lg font-bold tracking-tight text-[#2B1D19]">
                CivicLens AI
              </h1>
              <p className="text-xs text-[#6D4C41]">
                Open-Mind Civic Vision · Ward & Contractor Accountability
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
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
                Citizen Reporter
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
                Accountability Desk ({reports.length})
              </button>
            </div>

            <button
              type="button"
              onClick={() => setIsKeyModalOpen(true)}
              className="clay-btn inline-flex min-h-[42px] cursor-pointer items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-[#3E2723]"
              title="Configure Gemini API Key"
            >
              <KeyRound className="h-3.5 w-3.5 text-amber-700" />
              <span className="hidden sm:inline">{apiKey ? 'API Connected' : 'Add Gemini Key'}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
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
        className="fixed right-0 bottom-0 left-0 z-30 border-t border-[#E5DDD4] bg-[#F6F1EC]/95 px-4 py-2.5 backdrop-blur-md md:hidden"
      >
        <div className="mx-auto grid max-w-md grid-cols-3 gap-2.5">
          <button
            type="button"
            onClick={() => setActiveTab('mobile')}
            className={`flex min-h-[44px] cursor-pointer flex-col items-center justify-center gap-0.5 rounded-xl text-[11px] font-bold transition-all ${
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
            onClick={() => setActiveTab('desktop')}
            className={`flex min-h-[44px] cursor-pointer flex-col items-center justify-center gap-0.5 rounded-xl text-[11px] font-bold transition-all ${
              activeTab === 'desktop'
                ? 'clay-btn text-[#4E342E]'
                : 'text-[#6D4C41] hover:text-[#2B1D19]'
            }`}
          >
            <LayoutDashboard className="h-4 w-4" />
            Ledger ({reports.length})
          </button>
          <button
            type="button"
            onClick={() => setIsKeyModalOpen(true)}
            className="flex min-h-[44px] cursor-pointer flex-col items-center justify-center gap-0.5 rounded-xl text-[11px] font-bold text-[#6D4C41] transition-all hover:text-[#2B1D19]"
          >
            <KeyRound className="h-4 w-4 text-amber-700" />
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

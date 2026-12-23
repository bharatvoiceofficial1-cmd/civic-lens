import {
  Activity,
  ArrowRight,
  ArrowUpRight,
  Blocks,
  CheckCircle2,
  ClipboardList,
  Download,
  ExternalLink,
  Landmark,
  Map as MapIcon,
  Plus,
  Puzzle,
  ScanBarcode,
  ShieldCheck,
  ShieldPlus,
  Siren,
  Sparkles,
  Trash2,
  Upload,
  Utensils,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { checkBackendHealth, getApiBaseUrl, type BackendHealth } from '../services/openMindAiService';
import {
  addCustomPlugin,
  exportPluginsJson,
  importPluginsJson,
  loadPlugins,
  removeCustomPlugin,
  togglePluginById,
  type CivicPlugin,
  type PluginCategory,
} from '../services/pluginService';
import type { AppSection } from './HomeHub';
import { ScrollReveal } from './ScrollReveal';

interface AiStudioPageProps {
  reportsCount: number;
  onNavigate: (tab: AppSection) => void;
}

interface QuickIdea {
  id: string;
  label: string;
  prompt: string;
  target: AppSection;
  endpoint: string;
}

const STARTER_IDEAS: QuickIdea[] = [
  {
    id: 'pothole',
    label: 'Road & Pothole',
    prompt: 'Deep pothole near main market road causing waterlogging after rain',
    target: 'mobile',
    endpoint: 'POST /api/analyze',
  },
  {
    id: 'medscan',
    label: 'Medicine Check',
    prompt: 'Identify active salt, best timing after meals & Jan Aushadhi option',
    target: 'medicine',
    endpoint: 'POST /api/analyze-medicine',
  },
  {
    id: 'fssai',
    label: 'FSSAI & Expiry',
    prompt: 'Verify 14-digit FSSAI license, expiry date usability & hidden sugar',
    target: 'food',
    endpoint: 'POST /api/analyze-food',
  },
  {
    id: 'emergency',
    label: '112 Child Alert',
    prompt: 'Draft urgent police application letter & WhatsApp alert for 112/1098',
    target: 'child',
    endpoint: 'POST /api/analyze-missing-child',
  },
];

const SHOWCASE_CAPABILITIES = [
  {
    id: 'mobile' as AppSection,
    code: 'AI-01',
    title: 'Civic Issue Analyzer',
    desc: 'Vision triage, severity scoring, municipal department routing & formal grievance drafting.',
    icon: Landmark,
  },
  {
    id: 'medicine' as AppSection,
    code: 'AI-02',
    title: 'MedScan & Pharmacies',
    desc: 'Salt composition reader, dosage precautions, affordable generics & 4 km live pharmacy map.',
    icon: ShieldPlus,
  },
  {
    id: 'food' as AppSection,
    code: 'AI-03',
    title: 'FSSAI Label Inspector',
    desc: '14-digit license check, expiry date comparison, allergen alerts & child-safety review.',
    icon: Utensils,
  },
  {
    id: 'barcode' as AppSection,
    code: 'AI-04',
    title: 'Product & ISBN Intel',
    desc: 'Barcode/ISBN lookup paired with OpenFoodFacts, OpenLibrary, Amazon & Flipkart links.',
    icon: ScanBarcode,
  },
  {
    id: 'child' as AppSection,
    code: 'AI-05',
    title: 'SafeGuard 112 Desk',
    desc: 'Structured lost-child observation summary, police application & instant WhatsApp alert.',
    icon: Siren,
  },
  {
    id: 'map' as AppSection,
    code: 'DATA-06',
    title: 'Privacy-Safe Live Map',
    desc: 'Public OpenStreetMap civic pins automatically rounded to ~110m for resident safety.',
    icon: MapIcon,
  },
];

function inferBestRoute(input: string): { route: AppSection; label: string; endpoint: string; reason: string } {
  const q = input.toLowerCase();
  if (/medicine|tablet|syrup|capsule|dose|salt|pharmacy|medscan|paracetamol|drug/.test(q)) {
    return {
      route: 'medicine',
      label: 'MedScan & Pharmacies',
      endpoint: 'POST /api/analyze-medicine',
      reason: 'Detected health/medication query. Ready to scan strip or label photo.',
    };
  }
  if (/child|lost|missing|police|112|1098|emergency|rescue|kid/.test(q)) {
    return {
      route: 'child',
      label: 'SafeGuard 112 Emergency Desk',
      endpoint: 'POST /api/analyze-missing-child',
      reason: 'Priority safety query. Opens the 112 police & WhatsApp alert drafter.',
    };
  }
  if (/food|fssai|expiry|snack|drink|allergen|sugar|sodium|packet|milk|label/.test(q)) {
    return {
      route: 'food',
      label: 'Packaged Food & FSSAI Checker',
      endpoint: 'POST /api/analyze-food',
      reason: 'Detected food safety query. Ready to verify FSSAI & expiry usability.',
    };
  }
  if (/barcode|isbn|mrp|price|amazon|flipkart|book|product|buy/.test(q)) {
    return {
      route: 'barcode',
      label: 'Product & Barcode Scanner',
      endpoint: 'POST /api/analyze-product',
      reason: 'Detected consumer/barcode query. Opens live MRP & catalog scanner.',
    };
  }
  if (/map|nearby|location|pin|area|ward/.test(q)) {
    return {
      route: 'map',
      label: 'Live Civic Issues Map',
      endpoint: 'GET /api/map/issues',
      reason: 'Opens privacy-safe OpenStreetMap issue pins (~110m rounded).',
    };
  }
  if (/ledger|status|track|history|certificate|reward|sevak/.test(q)) {
    return {
      route: 'desktop',
      label: 'Accountability Ledger',
      endpoint: 'GET /api/complaints',
      reason: 'Opens your private cross-device complaint timeline.',
    };
  }
  return {
    route: 'mobile',
    label: 'Citizen Reporter & Municipal Registry',
    endpoint: 'POST /api/analyze',
    reason: 'Best matched to the civic issue photo analyzer & municipal dispatch pipeline.',
  };
}

export function AiStudioPage({ reportsCount, onNavigate }: AiStudioPageProps) {
  const [health, setHealth] = useState<BackendHealth | null>(null);
  const [prompt, setPrompt] = useState('');
  const [routed, setRouted] = useState<ReturnType<typeof inferBestRoute> | null>(null);

  const [plugins, setPlugins] = useState<CivicPlugin[]>(() => loadPlugins());
  const [pluginFilter, setPluginFilter] = useState<'all' | PluginCategory>('all');
  const [showAddPlugin, setShowAddPlugin] = useState(false);
  const [pluginName, setPluginName] = useState('');
  const [pluginVendor, setPluginVendor] = useState('');
  const [pluginCategory, setPluginCategory] = useState<PluginCategory>('custom');
  const [pluginUrl, setPluginUrl] = useState('');
  const [pluginDesc, setPluginDesc] = useState('');
  const [pluginError, setPluginError] = useState<string | null>(null);
  const [pluginNotice, setPluginNotice] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    void checkBackendHealth().then((res) => {
      if (active) setHealth(res);
    });
    return () => {
      active = false;
    };
  }, []);

  const enabledCount = plugins.filter((p) => p.enabled).length;
  const visiblePlugins =
    pluginFilter === 'all' ? plugins : plugins.filter((p) => p.category === pluginFilter);

  const handleRunIdea = (text?: string) => {
    const value = (text ?? prompt).trim();
    if (!value) return;
    setPrompt(value);
    setRouted(inferBestRoute(value));
  };

  const handleAddPlugin = (e: React.FormEvent) => {
    e.preventDefault();
    setPluginError(null);
    setPluginNotice(null);
    const res = addCustomPlugin({
      name: pluginName,
      vendor: pluginVendor,
      category: pluginCategory,
      endpointUrl: pluginUrl,
      description: pluginDesc,
    });
    if (!res.ok) {
      setPluginError(res.error);
      return;
    }
    setPlugins(res.plugins);
    setPluginName('');
    setPluginVendor('');
    setPluginUrl('');
    setPluginDesc('');
    setPluginCategory('custom');
    setShowAddPlugin(false);
    setPluginNotice(`Added "${res.plugin.name}" to your web plugin registry.`);
  };

  const handleExport = () => {
    const blob = new Blob([exportPluginsJson(plugins)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'civiclens-plugins.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportFile = (file: File | undefined) => {
    if (!file) return;
    setPluginError(null);
    setPluginNotice(null);
    const reader = new FileReader();
    reader.onload = () => {
      const res = importPluginsJson(String(reader.result || ''));
      if (!res.ok) {
        setPluginError(res.error);
        return;
      }
      setPlugins(res.plugins);
      setPluginNotice(`Imported ${res.added} custom plugin(s).`);
    };
    reader.readAsText(file);
  };

  return (
    <div className="mx-auto max-w-6xl space-y-8 pb-6">
      {/* ================================================================= */}
      {/* Framer "Start your next idea" Hero + Live AI Command Launcher     */}
      {/* ================================================================= */}
      <ScrollReveal>
        <section className="arch-grid relative overflow-hidden rounded-[22px] border border-white/12 bg-[#090d0a] px-6 py-10 text-white shadow-[0_28px_70px_rgba(0,0,0,0.4)] sm:px-10 sm:py-12">
          <div
            aria-hidden="true"
            className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#9fe83c]/60 to-transparent"
          />

          <div className="mx-auto max-w-3xl text-center">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/12 bg-white/[0.04] px-3 py-1 font-mono text-[11px] font-medium text-[#a6eb46]">
              <Sparkles className="h-3.5 w-3.5" />
              <span>BHARAT VOICE · AI STUDIO &amp; PLUGINS</span>
            </div>

            <h2 className="mt-5 font-display text-[34px] leading-[1.06] font-extrabold tracking-[-0.03em] text-white sm:text-[50px]">
              Start your next{' '}
              <span className="font-serif-editorial font-normal text-[#9fe83c] italic">
                civic idea.
              </span>
            </h2>

            <p className="mx-auto mt-3.5 max-w-xl text-sm leading-relaxed text-[#a6b0a1]">
              Describe any street, health, food safety, or 112 emergency task. Route directly into our AI modules, explore what CivicLens ships, or extend the web with your own plugins.
            </p>

            {/* Framer-inspired Command Prompt Bar */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleRunIdea();
              }}
              className="mx-auto mt-7 flex max-w-2xl flex-col gap-2 rounded-[18px] border border-white/15 bg-[#0e1410] p-2 sm:flex-row sm:items-center"
            >
              <input
                type="text"
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="Ask what you want to scan, report, check, or automate..."
                className="min-h-[44px] flex-1 bg-transparent px-3 text-sm text-white placeholder-[#73806e] outline-none"
              />
              <button
                type="submit"
                className="inline-flex min-h-[44px] shrink-0 cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#9fe83c] px-5 text-xs font-extrabold text-[#090d0a] transition hover:bg-[#b2f25b] active:scale-[0.98]"
              >
                <span>Launch AI Flow</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>

            {/* Starter Chips */}
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              {STARTER_IDEAS.map((idea) => (
                <button
                  key={idea.id}
                  type="button"
                  onClick={() => handleRunIdea(idea.prompt)}
                  className="cursor-pointer rounded-full border border-white/12 bg-white/[0.04] px-3 py-1.5 font-mono text-[11px] font-medium text-[#cbd4c6] transition hover:border-[#9fe83c]/45 hover:text-white"
                >
                  {idea.label}
                </button>
              ))}
            </div>

            {/* Routed Result Preview */}
            {routed && (
              <div className="mx-auto mt-5 flex max-w-2xl flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#9fe83c]/35 bg-[#9fe83c]/10 p-4 text-left">
                <div className="min-w-0 flex-1">
                  <p className="font-mono text-[10.5px] font-semibold tracking-wider text-[#b5f262] uppercase">
                    Recommended Route · {routed.endpoint}
                  </p>
                  <p className="mt-0.5 font-display text-sm font-bold text-white">{routed.label}</p>
                  <p className="text-xs text-[#d6e0cf]">{routed.reason}</p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate(routed.route)}
                  className="inline-flex min-h-[38px] shrink-0 cursor-pointer items-center gap-1.5 rounded-full bg-[#9fe83c] px-4 text-xs font-extrabold text-[#090d0a] transition hover:bg-[#b2f25b]"
                >
                  <span>Open Now</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </button>
              </div>
            )}

            {/* Live Edge Runtime Row */}
            <div className="mt-7 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 border-t border-white/10 pt-5 font-mono text-[11px] text-[#8d9888]">
              <span className="inline-flex items-center gap-1.5">
                <Activity className={`h-3.5 w-3.5 ${health?.ok ? 'text-[#9fe83c]' : 'text-amber-400'}`} />
                API: {health?.ok ? 'Online (v2.0.0)' : 'Connecting...'}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Puzzle className="h-3.5 w-3.5 text-[#9fe83c]" />
                {enabledCount} Active Plugins
              </span>
              <span className="inline-flex items-center gap-1.5">
                <ClipboardList className="h-3.5 w-3.5 text-[#9fe83c]" />
                {reportsCount} Saved Reports
              </span>
              <span className="hidden truncate sm:inline">{getApiBaseUrl().replace('https://', '')}</span>
            </div>
          </div>
        </section>
      </ScrollReveal>

      {/* ================================================================= */}
      {/* What We Have — Full Platform Showcase                             */}
      {/* ================================================================= */}
      <ScrollReveal delayMs={40}>
        <section className="space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-2 px-0.5">
            <div>
              <p className="font-mono text-[11px] font-semibold tracking-wider text-[var(--cl-leaf-strong)] uppercase">
                ( 01 ) What We Have
              </p>
              <h3 className="mt-1 font-display text-2xl font-bold text-[var(--cl-ink)]">
                Six live AI &amp; data tools ready to use
              </h3>
            </div>
            <span className="font-mono text-[11px] text-[var(--cl-ink-2)]">
              Cloudflare Edge · Cross-device sync
            </span>
          </div>

          <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
            {SHOWCASE_CAPABILITIES.map(({ id, code, title, desc, icon: Icon }) => (
              <button
                key={code}
                type="button"
                onClick={() => onNavigate(id)}
                className="group flex h-full cursor-pointer flex-col justify-between rounded-[20px] border border-[var(--cl-line)] bg-[var(--cl-card)] p-5 text-left transition-all duration-200 hover:-translate-y-0.5 hover:border-[var(--cl-leaf)]/45 active:scale-[0.99]"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--cl-soft)] text-[var(--cl-leaf-strong)]">
                      <Icon className="h-5 w-5" />
                    </div>
                    <span className="rounded border border-[var(--cl-line)] bg-[var(--cl-card-2)] px-2 py-0.5 font-mono text-[10px] font-semibold text-[var(--cl-ink-2)]">
                      {code}
                    </span>
                  </div>
                  <h4 className="mt-4 font-display text-base font-bold text-[var(--cl-ink)]">
                    {title}
                  </h4>
                  <p className="mt-1.5 text-xs leading-relaxed text-[var(--cl-ink-2)]">{desc}</p>
                </div>
                <div className="mt-4 flex items-center justify-between border-t border-[var(--cl-line)] pt-3 font-mono text-[11px] font-semibold text-[var(--cl-leaf-strong)]">
                  <span>Open module</span>
                  <ArrowUpRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </div>
              </button>
            ))}
          </div>
        </section>
      </ScrollReveal>

      {/* ================================================================= */}
      {/* Plugin & Extension Hub (Add, Toggle, Import, Export)              */}
      {/* ================================================================= */}
      <ScrollReveal delayMs={80}>
        <section className="space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-3 px-0.5">
            <div>
              <p className="font-mono text-[11px] font-semibold tracking-wider text-[var(--cl-leaf-strong)] uppercase">
                ( 02 ) Plugins &amp; Extensions
              </p>
              <h3 className="mt-1 font-display text-2xl font-bold text-[var(--cl-ink)]">
                Extend CivicLens with your own tools
              </h3>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleExport}
                className="clay-btn inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 px-3 text-xs font-semibold text-[var(--cl-ink)]"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Export JSON</span>
              </button>

              <label className="clay-btn inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 px-3 text-xs font-semibold text-[var(--cl-ink)]">
                <Upload className="h-3.5 w-3.5" />
                <span>Import</span>
                <input
                  type="file"
                  accept="application/json,.json"
                  className="hidden"
                  onChange={(e) => {
                    handleImportFile(e.target.files?.[0]);
                    e.target.value = '';
                  }}
                />
              </label>

              <button
                type="button"
                onClick={() => {
                  setShowAddPlugin((v) => !v);
                  setPluginError(null);
                }}
                className="clay-btn-primary inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 px-4 text-xs font-bold"
              >
                {showAddPlugin ? <X className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
                <span>{showAddPlugin ? 'Close' : 'Add Plugin'}</span>
              </button>
            </div>
          </div>

          {pluginNotice && (
            <div className="flex items-center gap-2 rounded-xl border border-emerald-500/35 bg-emerald-500/10 px-4 py-2.5 text-xs font-semibold text-emerald-600 dark:text-emerald-300">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>{pluginNotice}</span>
            </div>
          )}

          {pluginError && (
            <div className="rounded-xl border border-red-500/35 bg-red-500/10 px-4 py-2.5 text-xs font-semibold text-red-500">
              {pluginError}
            </div>
          )}

          {/* Add Custom Plugin Form */}
          {showAddPlugin && (
            <form
              onSubmit={handleAddPlugin}
              className="rounded-[20px] border border-[var(--cl-leaf)]/35 bg-[var(--cl-card)] p-5 shadow-[var(--cl-shadow)]"
            >
              <div className="flex items-center gap-2">
                <Blocks className="h-4.5 w-4.5 text-[var(--cl-leaf-strong)]" />
                <h4 className="font-display text-base font-bold text-[var(--cl-ink)]">
                  Register Custom Web Plugin
                </h4>
              </div>
              <p className="mt-1 text-xs text-[var(--cl-ink-2)]">
                Only HTTPS links (or localhost for dev) are accepted. Plugins stay private in your browser and never receive your auth token automatically.
              </p>

              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-bold text-[var(--cl-ink)]">
                    Plugin Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={pluginName}
                    onChange={(e) => setPluginName(e.target.value)}
                    placeholder="e.g., Ward Water Tank Tracker"
                    className="neu-inset min-h-[42px] w-full px-3 text-sm text-[var(--cl-ink)] outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-[var(--cl-ink)]">
                    Author / Source
                  </label>
                  <input
                    type="text"
                    value={pluginVendor}
                    onChange={(e) => setPluginVendor(e.target.value)}
                    placeholder="e.g., Community Team"
                    className="neu-inset min-h-[42px] w-full px-3 text-sm text-[var(--cl-ink)] outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-[var(--cl-ink)]">
                    Category
                  </label>
                  <select
                    value={pluginCategory}
                    onChange={(e) => setPluginCategory(e.target.value as PluginCategory)}
                    className="neu-inset min-h-[42px] w-full px-3 text-sm text-[var(--cl-ink)] outline-none"
                  >
                    <option value="custom">Custom</option>
                    <option value="civic">Civic</option>
                    <option value="health">Health</option>
                    <option value="safety">Safety</option>
                    <option value="data">Data</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-[var(--cl-ink)]">
                    HTTPS Link / Endpoint (optional)
                  </label>
                  <input
                    type="url"
                    value={pluginUrl}
                    onChange={(e) => setPluginUrl(e.target.value)}
                    placeholder="https://example.com/tool"
                    className="neu-inset min-h-[42px] w-full px-3 text-sm text-[var(--cl-ink)] outline-none"
                  />
                </div>
              </div>

              <div className="mt-3">
                <label className="mb-1 block text-xs font-bold text-[var(--cl-ink)]">
                  Description *
                </label>
                <textarea
                  required
                  rows={2}
                  value={pluginDesc}
                  onChange={(e) => setPluginDesc(e.target.value)}
                  placeholder="Describe what this plugin helps citizens or volunteers do..."
                  className="neu-inset w-full px-3 py-2 text-sm text-[var(--cl-ink)] outline-none"
                />
              </div>

              <div className="mt-4 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddPlugin(false)}
                  className="clay-btn min-h-[40px] cursor-pointer px-4 text-xs font-bold text-[var(--cl-ink)]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="clay-btn-primary min-h-[40px] cursor-pointer px-5 text-xs font-bold"
                >
                  Save Plugin
                </button>
              </div>
            </form>
          )}

          {/* Filter Pills */}
          <div className="flex flex-wrap items-center gap-1.5">
            {(['all', 'civic', 'health', 'safety', 'data', 'custom'] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setPluginFilter(cat)}
                className={`cursor-pointer rounded-full border px-3 py-1 font-mono text-[11px] font-semibold uppercase transition ${
                  pluginFilter === cat
                    ? 'border-[var(--cl-leaf)] bg-[var(--cl-soft)] text-[var(--cl-leaf-strong)]'
                    : 'border-[var(--cl-line)] bg-[var(--cl-card)] text-[var(--cl-ink-2)] hover:text-[var(--cl-ink)]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          {/* Plugin List */}
          <div className="grid gap-3 md:grid-cols-2">
            {visiblePlugins.map((plugin) => (
              <div
                key={plugin.id}
                className="flex flex-col justify-between rounded-[18px] border border-[var(--cl-line)] bg-[var(--cl-card)] p-4.5"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h4 className="font-display text-sm font-bold text-[var(--cl-ink)]">
                          {plugin.name}
                        </h4>
                        <span className="rounded border border-[var(--cl-line)] bg-[var(--cl-card-2)] px-1.5 py-0.5 font-mono text-[9.5px] font-semibold text-[var(--cl-ink-2)] uppercase">
                          {plugin.category}
                        </span>
                        {plugin.builtIn && (
                          <span className="inline-flex items-center gap-1 font-mono text-[9.5px] font-semibold text-[var(--cl-leaf-strong)] uppercase">
                            <ShieldCheck className="h-3 w-3" />
                            Core
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 font-mono text-[10.5px] text-[var(--cl-ink-2)]">
                        {plugin.vendor} · v{plugin.version}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => setPlugins(togglePluginById(plugin.id))}
                      aria-pressed={plugin.enabled}
                      className={`shrink-0 cursor-pointer rounded-full border px-3 py-1 font-mono text-[10.5px] font-bold transition ${
                        plugin.enabled
                          ? 'border-[var(--cl-leaf)]/45 bg-[var(--cl-soft)] text-[var(--cl-leaf-strong)]'
                          : 'border-[var(--cl-line)] bg-[var(--cl-card-2)] text-[var(--cl-ink-2)]'
                      }`}
                    >
                      {plugin.enabled ? 'Enabled' : 'Disabled'}
                    </button>
                  </div>

                  <p className="mt-2.5 text-xs leading-relaxed text-[var(--cl-ink-2)]">
                    {plugin.description}
                  </p>
                </div>

                <div className="mt-3.5 flex items-center justify-between gap-2 border-t border-[var(--cl-line)] pt-3">
                  {plugin.endpointUrl || plugin.docsUrl ? (
                    <a
                      href={plugin.endpointUrl || plugin.docsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-mono text-[11px] font-semibold text-[var(--cl-leaf-strong)] hover:underline"
                    >
                      <span>{plugin.endpointUrl ? 'Open Plugin' : 'Docs'}</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  ) : (
                    <span className="font-mono text-[10.5px] text-[var(--cl-ink-2)]">
                      Built-in runtime integration
                    </span>
                  )}

                  {!plugin.builtIn && (
                    <button
                      type="button"
                      onClick={() => {
                        setPlugins(removeCustomPlugin(plugin.id));
                        setPluginNotice(`Removed "${plugin.name}".`);
                      }}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold text-red-500 hover:bg-red-500/10"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>Remove</span>
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>
      </ScrollReveal>
    </div>
  );
}

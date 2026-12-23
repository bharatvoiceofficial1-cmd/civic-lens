import {
  Activity,
  ArrowRight,
  ArrowUpRight,
  ChevronDown,
  ClipboardList,
  Globe2,
  Landmark,
  Lock,
  MapPin,
  PhoneCall,
  ScanBarcode,
  ShieldAlert,
  ShieldPlus,
  Siren,
  Terminal,
  Utensils,
} from 'lucide-react';
import { useState } from 'react';
import { ScrollReveal } from './ScrollReveal';

export type AppSection =
  | 'home'
  | 'services'
  | 'mobile'
  | 'medicine'
  | 'barcode'
  | 'food'
  | 'map'
  | 'child'
  | 'desktop'
  | 'studio'
  | 'models'
  | 'rewards'
  | 'profile';

interface HomeHubProps {
  reportsCount: number;
  cityLabel?: string;
  onNavigate: (tab: AppSection) => void;
  onOpenLocationModal?: () => void;
}

type PipelineTabId = 'civic' | 'medicine' | 'emergency' | 'food';

interface PipelinePreview {
  id: PipelineTabId;
  label: string;
  endpoint: string;
  route: AppSection;
  latencyLabel: string;
  snippet: string[];
}

const PIPELINE_PREVIEWS: PipelinePreview[] = [
  {
    id: 'civic',
    label: 'Civic',
    endpoint: 'POST /api/analyze',
    route: 'mobile',
    latencyLabel: 'Edge Worker · D1 Indexed',
    snippet: [
      '{',
      '  "is_valid_civic_issue": true,',
      '  "issue_category": "Potholes",',
      '  "severity": "High",',
      '  "responsible_department": "Road & Engineering",',
      '  "authority_verified": true,',
      '  "dispatch": ["WhatsApp", "CPGRAMS"]',
      '}',
    ],
  },
  {
    id: 'medicine',
    label: 'MedScan',
    endpoint: 'POST /api/analyze-medicine',
    route: 'medicine',
    latencyLabel: 'Composition + OSM Pharmacies',
    snippet: [
      '{',
      '  "is_valid_medicine": true,',
      '  "generic_composition": "Salt & strength verified",',
      '  "best_time_to_take": "After meals (label guide)",',
      '  "generic_alternative": "Jan Aushadhi equivalent",',
      '  "nearby_pharmacies": "Live 4 km Overpass lookup"',
      '}',
    ],
  },
  {
    id: 'emergency',
    label: '112 Desk',
    endpoint: 'POST /api/analyze-missing-child',
    route: 'child',
    latencyLabel: 'Immediate Priority · 112 / 1098',
    snippet: [
      '{',
      '  "urgency_level": "Immediate Emergency",',
      '  "helplines": ["112 (Police)", "1098 (Childline)"],',
      '  "outputs": [',
      '    "police_application_letter",',
      '    "whatsapp_alert_text"',
      '  ]',
      '}',
    ],
  },
  {
    id: 'food',
    label: 'FSSAI',
    endpoint: 'POST /api/analyze-food',
    route: 'food',
    latencyLabel: 'Label + Expiry + Allergens',
    snippet: [
      '{',
      '  "is_valid_food": true,',
      '  "fssai_status": "Verified Format (14-digit)",',
      '  "is_still_usable": true,',
      '  "allergen_warnings": "Milk, soy, wheat checked",',
      '  "overall_safety": "Safe | Caution | Avoid"',
      '}',
    ],
  },
];

interface CoreModuleItem {
  num: string;
  id: AppSection;
  badge: string;
  title: string;
  summary: string;
  tags: string[];
  ctaLabel: string;
}

const CORE_MODULES: CoreModuleItem[] = [
  {
    num: '01',
    id: 'mobile',
    badge: 'Primary',
    title: 'Citizen Reporter & Municipal Registry',
    summary:
      'Capture a road, garbage, drainage, or sanitation photo, attach verified GPS coordinates, match your Municipal Corporation from 20+ registries, and dispatch via WhatsApp or CPGRAMS.',
    tags: ['Photo Scan', 'GPS Registry', '20+ Cities', 'WhatsApp'],
    ctaLabel: 'Open Reporter',
  },
  {
    num: '02',
    id: 'medicine',
    badge: 'Health',
    title: 'MedScan & Nearby Pharmacies',
    summary:
      'Read any medicine strip, bottle, or box for generic salt composition, usage timing, Jan Aushadhi alternatives, safety warnings, and live nearby medical stores on OpenStreetMap.',
    tags: ['Composition', 'Generic Alt', 'Safety Notes', 'Maps'],
    ctaLabel: 'Open MedScan',
  },
  {
    num: '03',
    id: 'child',
    badge: 'Emergency',
    title: 'SafeGuard 112 Lost Child Alert',
    summary:
      'Combine visual observations with citizen notes and GPS timestamp to draft a formal Police Application Letter and direct WhatsApp Alert for India’s 112 & 1098 helplines.',
    tags: ['112 Helpline', 'Police Letter', 'Childline 1098'],
    ctaLabel: 'Open 112 Desk',
  },
  {
    num: '04',
    id: 'barcode',
    badge: 'Consumer',
    title: 'Product Scanner & Price Check',
    summary:
      'Scan or enter any EAN/UPC/ISBN barcode for groceries, books, or packaged goods to verify printed MRP ranges, safety precautions, and compare offers on Amazon & Flipkart.',
    tags: ['Barcode / ISBN', 'MRP Check', 'Amazon', 'Flipkart'],
    ctaLabel: 'Open Scanner',
  },
  {
    num: '05',
    id: 'food',
    badge: 'Food Safety',
    title: 'Packaged Food & FSSAI Checker',
    summary:
      'Inspect packaged food labels for 14-digit FSSAI license, Mfg/Expiry usability, added sugar/sodium warnings, allergens, and child-safety guidance.',
    tags: ['FSSAI 14-Digit', 'Expiry Check', 'Allergens'],
    ctaLabel: 'Open Food Checker',
  },
  {
    num: '06',
    id: 'map',
    badge: 'Live Map',
    title: 'Privacy-Safe Civic Issues Map',
    summary:
      'Explore reported civic issues across India with coordinates automatically rounded to ~110m for residential privacy. Filter by category or severity and tap anywhere to report.',
    tags: ['OpenStreetMap', '~110m Privacy', 'Filters'],
    ctaLabel: 'Open Live Map',
  },
  {
    num: '07',
    id: 'desktop',
    badge: 'Ledger',
    title: 'Accountability Ledger & Sevak Certificate',
    summary:
      'Track every complaint across a 4-stage resolution timeline, reopen incomplete municipal work, sync across Web & Android, and earn your Civic Sevak PNG Certificate.',
    tags: ['Timeline', 'Cross-Device Sync', 'PNG Certificate'],
    ctaLabel: 'View Ledger',
  },
];

const WORKFLOW_STEPS = [
  { num: '01', title: 'Capture', desc: 'Photo & GPS' },
  { num: '02', title: 'Structure', desc: 'Registry match' },
  { num: '03', title: 'Dispatch', desc: 'WA / 112 / CPGRAMS' },
  { num: '04', title: 'Verify', desc: 'Ledger timeline' },
];

const FEATURED_REGISTRIES = [
  { code: 'AMC', city: 'Ahmedabad' },
  { code: 'BMC', city: 'Mumbai' },
  { code: 'MCD', city: 'Delhi 311' },
  { code: 'BBMP', city: 'Bengaluru' },
  { code: 'GCC', city: 'Chennai' },
  { code: 'GHMC', city: 'Hyderabad' },
  { code: 'PMC', city: 'Pune' },
  { code: 'SMC', city: 'Surat' },
  { code: 'KMC', city: 'Kolkata' },
  { code: 'JMC', city: 'Jaipur' },
  { code: 'CPG', city: 'CPGRAMS' },
  { code: '112', city: 'Police Desk' },
];

export function HomeHub({
  reportsCount,
  cityLabel,
  onNavigate,
  onOpenLocationModal,
}: HomeHubProps) {
  const [activePipeline, setActivePipeline] = useState<PipelineTabId>('civic');
  const [expandedModule, setExpandedModule] = useState<string>('01');

  const currentPipeline =
    PIPELINE_PREVIEWS.find((p) => p.id === activePipeline) || PIPELINE_PREVIEWS[0];

  return (
    <div className="mx-auto max-w-6xl space-y-8 pb-6">
      {/* ================================================================= */}
      {/* Asymmetric Split Hero (Modal / Neon / Northflank / Lambda taste)  */}
      {/* ================================================================= */}
      <ScrollReveal>
        <section className="arch-grid relative overflow-hidden rounded-[22px] border border-white/12 bg-[#090d0a] text-[#edf2e8] shadow-[0_28px_70px_rgba(0,0,0,0.38)]">
          {/* Subtle top lime hairline */}
          <div
            aria-hidden="true"
            className="h-px w-full bg-gradient-to-r from-transparent via-[#9fe83c]/60 to-transparent"
          />

          <div className="grid gap-8 p-6 sm:p-9 lg:grid-cols-12 lg:items-center lg:gap-10 lg:p-11">
            {/* Left Column (7/12) — Editorial Copy & Primary Actions */}
            <div className="lg:col-span-7">
              <div className="inline-flex items-center gap-2 rounded-full border border-white/12 bg-white/[0.04] px-3 py-1 font-mono text-[11px] font-medium tracking-[0.06em] text-[#a6eb46]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#9fe83c]" />
                <span>PROJECT BHARAT VOICE · V2.0</span>
              </div>

              <h2 className="mt-5 font-display text-[34px] leading-[1.06] font-extrabold tracking-[-0.03em] text-white sm:text-[48px]">
                Civic action engineered for{' '}
                <span className="font-serif-editorial font-normal text-[#9fe83c] italic">
                  edge speed.
                </span>
              </h2>

              <p className="mt-4 max-w-xl text-sm leading-relaxed text-[#a6b0a1] sm:text-[15px]">
                One fast platform for Indian citizens to document municipal issues, inspect medicine &amp; FSSAI labels, draft 112 child-safety alerts, and track every complaint privately across Web and Android.
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => onNavigate('mobile')}
                  className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-full bg-[#9fe83c] px-5 py-2.5 text-xs font-extrabold tracking-wide text-[#090d0a] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#b2f25b] active:scale-[0.98]"
                >
                  <span>Report Civic Issue</span>
                  <ArrowRight className="h-4 w-4" />
                </button>

                <button
                  type="button"
                  onClick={onOpenLocationModal}
                  className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-full border border-white/15 bg-white/[0.04] px-4 py-2.5 text-xs font-semibold text-white transition-all duration-200 hover:border-white/30 hover:bg-white/[0.08] active:scale-[0.98]"
                >
                  <MapPin className="h-3.5 w-3.5 text-[#9fe83c]" />
                  <span>{cityLabel || 'Set Ward & City'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => onNavigate('studio')}
                  className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-full border border-[#9fe83c]/40 bg-[#9fe83c]/10 px-4 py-2.5 text-xs font-semibold text-[#c5f57b] transition-all duration-200 hover:bg-[#9fe83c]/20 active:scale-[0.98]"
                >
                  <Terminal className="h-3.5 w-3.5 text-[#9fe83c]" />
                  <span>AI Studio &amp; Plugins</span>
                </button>

                <button
                  type="button"
                  onClick={() => onNavigate('models')}
                  className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.04] px-4 py-2.5 text-xs font-semibold text-white transition-all duration-200 hover:border-white/30 hover:bg-white/[0.08] active:scale-[0.98]"
                >
                  <Activity className="h-3.5 w-3.5 text-[#9fe83c]" />
                  <span>60 AI Models</span>
                </button>

                <button
                  type="button"
                  onClick={() => onNavigate('child')}
                  className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-full border border-red-500/35 bg-red-500/10 px-4 py-2.5 text-xs font-semibold text-red-200 transition-all duration-200 hover:bg-red-500/20 active:scale-[0.98]"
                >
                  <Siren className="h-3.5 w-3.5 text-red-300" />
                  <span>112 Desk</span>
                </button>
              </div>

              {/* Technical Trust Bar */}
              <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-white/10 pt-5 font-mono text-[11px] text-[#8d9888]">
                <span className="inline-flex items-center gap-1.5">
                  <Activity className="h-3.5 w-3.5 text-[#9fe83c]" />
                  Cloudflare Workers + D1
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Lock className="h-3.5 w-3.5 text-[#9fe83c]" />
                  PBKDF2 Auth &amp; Google OAuth
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Globe2 className="h-3.5 w-3.5 text-[#9fe83c]" />
                  20+ Municipal Registries
                </span>
              </div>
            </div>

            {/* Right Column (5/12) — Interactive API Pipeline Console (Modal / Northflank style) */}
            <div className="lg:col-span-5">
              <div className="overflow-hidden rounded-[16px] border border-white/12 bg-[#0d120f] shadow-[0_20px_50px_rgba(0,0,0,0.45)]">
                {/* Console Header */}
                <div className="flex items-center justify-between gap-2 border-b border-white/10 bg-white/[0.02] px-3.5 py-2.5">
                  <div className="flex items-center gap-2 font-mono text-[11px] text-[#a6b0a1]">
                    <Terminal className="h-3.5 w-3.5 text-[#9fe83c]" />
                    <span className="truncate">{currentPipeline.endpoint}</span>
                  </div>
                  <span className="shrink-0 rounded border border-[#9fe83c]/30 bg-[#9fe83c]/10 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#a6eb46]">
                    v2
                  </span>
                </div>

                {/* Switcher Tabs */}
                <div className="grid grid-cols-4 border-b border-white/10 bg-[#0a0e0b]">
                  {PIPELINE_PREVIEWS.map((tab) => {
                    const active = tab.id === activePipeline;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setActivePipeline(tab.id)}
                        className={`cursor-pointer border-b-2 px-2 py-2.5 font-mono text-[11px] font-semibold transition-colors ${
                          active
                            ? 'border-[#9fe83c] bg-white/[0.04] text-white'
                            : 'border-transparent text-[#859080] hover:text-white'
                        }`}
                      >
                        {tab.label}
                      </button>
                    );
                  })}
                </div>

                {/* Structured Payload View */}
                <pre className="overflow-x-auto p-4 font-mono text-[11.5px] leading-[1.65] text-[#dce4d6]">
                  {currentPipeline.snippet.map((line, idx) => (
                    <div key={idx} className="whitespace-pre">
                      <span className="mr-3 inline-block w-4 select-none text-right text-[#4e594a]">
                        {idx + 1}
                      </span>
                      <span>{line}</span>
                    </div>
                  ))}
                </pre>

                {/* Console Footer */}
                <div className="flex items-center justify-between border-t border-white/10 bg-white/[0.02] px-4 py-2.5">
                  <span className="font-mono text-[10.5px] text-[#8d9888]">
                    {currentPipeline.latencyLabel}
                  </span>
                  <button
                    type="button"
                    onClick={() => onNavigate(currentPipeline.route)}
                    className="inline-flex cursor-pointer items-center gap-1 font-mono text-[11px] font-semibold text-[#9fe83c] hover:underline"
                  >
                    <span>Try tool</span>
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>
      </ScrollReveal>

      {/* ================================================================= */}
      {/* Bordered KPI Rail (Neon / Northflank hairline metric strip)       */}
      {/* ================================================================= */}
      <ScrollReveal delayMs={40}>
        <section
          aria-label="Platform metrics"
          className="grid grid-cols-2 divide-x divide-y divide-[var(--cl-line)] overflow-hidden rounded-[18px] border border-[var(--cl-line)] bg-[var(--cl-card)] sm:grid-cols-4 sm:divide-y-0"
        >
          {[
            { value: '20+', label: 'Verified Municipal Registries' },
            { value: '07', label: 'Integrated Citizen Modules' },
            { value: '~110m', label: 'Public Map Privacy Radius' },
            { value: String(reportsCount), label: 'Reports in Your Ledger' },
          ].map((kpi) => (
            <div key={kpi.label} className="p-5">
              <p className="font-display text-3xl font-extrabold tracking-[-0.03em] text-[var(--cl-ink)]">
                {kpi.value}
              </p>
              <p className="mt-1 font-mono text-[11px] tracking-wide text-[var(--cl-ink-2)] uppercase">
                {kpi.label}
              </p>
            </div>
          ))}
        </section>
      </ScrollReveal>

      {/* ================================================================= */}
      {/* Asymmetric Bento Architecture Grid (Lambda / Modal layout)        */}
      {/* ================================================================= */}
      <ScrollReveal delayMs={70}>
        <section className="space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-2 px-0.5">
            <div>
              <p className="font-mono text-[11px] font-semibold tracking-wider text-[var(--cl-leaf-strong)] uppercase">
                ( 01 ) System Architecture
              </p>
              <h3 className="mt-1 font-display text-2xl font-bold tracking-tight text-[var(--cl-ink)]">
                Built for daily civic, health &amp; safety workflows
              </h3>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('services')}
              className="inline-flex cursor-pointer items-center gap-1 font-mono text-xs font-semibold text-[var(--cl-ink-2)] hover:text-[var(--cl-ink)]"
            >
              <span>All services</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          {/* Row 1: Dominant 2-col card + 1-col stacked pair */}
          <div className="grid gap-3.5 lg:grid-cols-3">
            {/* Lead Dominant Card */}
            <div className="flex flex-col justify-between rounded-[20px] border border-[var(--cl-line)] bg-[var(--cl-card)] p-6 shadow-[var(--cl-shadow)] lg:col-span-2 lg:p-7">
              <div>
                <div className="flex items-center justify-between gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--cl-line)] bg-[var(--cl-soft)] text-[var(--cl-leaf-strong)]">
                    <Landmark className="h-5 w-5" />
                  </div>
                  <span className="rounded-full border border-[var(--cl-line)] bg-[var(--cl-card-2)] px-2.5 py-0.5 font-mono text-[10px] font-semibold text-[var(--cl-ink-2)] uppercase">
                    Core Pipeline
                  </span>
                </div>
                <h4 className="mt-4 font-display text-xl font-bold tracking-tight text-[var(--cl-ink)]">
                  Citizen Reporter &amp; Municipal Registry
                </h4>
                <p className="mt-2 max-w-xl text-sm leading-relaxed text-[var(--cl-ink-2)]">
                  Turn a single road, garbage, drainage, or streetlight photograph into a formal municipal grievance addressed to your verified local corporation—ready to dispatch via WhatsApp, Email, or CPGRAMS.
                </p>

                <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {WORKFLOW_STEPS.map((s) => (
                    <div
                      key={s.num}
                      className="rounded-xl border border-[var(--cl-line)] bg-[var(--cl-card-2)] p-3"
                    >
                      <span className="font-mono text-[10px] font-bold text-[var(--cl-leaf-strong)]">
                        {s.num}
                      </span>
                      <p className="mt-0.5 font-display text-xs font-bold text-[var(--cl-ink)]">
                        {s.title}
                      </p>
                      <p className="text-[11px] text-[var(--cl-ink-2)]">{s.desc}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--cl-line)] pt-4">
                <span className="font-mono text-[11px] text-[var(--cl-ink-2)]">
                  Synced privately to your account across Web &amp; Android
                </span>
                <button
                  type="button"
                  onClick={() => onNavigate('mobile')}
                  className="clay-btn-primary inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 px-4 py-1.5 text-xs font-bold"
                >
                  <span>Open Reporter</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {/* Right Stacked Pair */}
            <div className="flex flex-col gap-3.5">
              <button
                type="button"
                onClick={() => onNavigate('medicine')}
                className="group flex flex-1 cursor-pointer flex-col justify-between rounded-[20px] border border-[var(--cl-line)] bg-[var(--cl-card)] p-5 text-left transition-all duration-200 hover:-translate-y-0.5 hover:border-[var(--cl-leaf)]/40 active:scale-[0.99]"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--cl-soft)] text-[var(--cl-leaf-strong)]">
                      <ShieldPlus className="h-4.5 w-4.5" />
                    </div>
                    <ArrowUpRight className="h-4 w-4 text-[var(--cl-ink-2)] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  </div>
                  <h4 className="mt-3 font-display text-base font-bold text-[var(--cl-ink)]">
                    MedScan &amp; Pharmacies
                  </h4>
                  <p className="mt-1 text-xs leading-relaxed text-[var(--cl-ink-2)]">
                    Active salt composition, timing guidance, generic alternatives &amp; nearby medical stores.
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => onNavigate('food')}
                className="group flex flex-1 cursor-pointer flex-col justify-between rounded-[20px] border border-[var(--cl-line)] bg-[var(--cl-card)] p-5 text-left transition-all duration-200 hover:-translate-y-0.5 hover:border-[var(--cl-leaf)]/40 active:scale-[0.99]"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--cl-soft)] text-[var(--cl-leaf-strong)]">
                      <Utensils className="h-4.5 w-4.5" />
                    </div>
                    <ArrowUpRight className="h-4 w-4 text-[var(--cl-ink-2)] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  </div>
                  <h4 className="mt-3 font-display text-base font-bold text-[var(--cl-ink)]">
                    Food &amp; FSSAI Checker
                  </h4>
                  <p className="mt-1 text-xs leading-relaxed text-[var(--cl-ink-2)]">
                    14-digit FSSAI check, expiry usability, sugar/sodium warnings &amp; allergen breakdown.
                  </p>
                </div>
              </button>
            </div>
          </div>

          {/* Row 2: 1-col Barcode + 2-col Accountability Ledger & Map */}
          <div className="grid gap-3.5 lg:grid-cols-3">
            <button
              type="button"
              onClick={() => onNavigate('barcode')}
              className="group flex cursor-pointer flex-col justify-between rounded-[20px] border border-[var(--cl-line)] bg-[var(--cl-card)] p-5 text-left transition-all duration-200 hover:-translate-y-0.5 hover:border-[var(--cl-leaf)]/40 active:scale-[0.99]"
            >
              <div>
                <div className="flex items-center justify-between">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--cl-soft)] text-[var(--cl-leaf-strong)]">
                    <ScanBarcode className="h-4.5 w-4.5" />
                  </div>
                  <ArrowUpRight className="h-4 w-4 text-[var(--cl-ink-2)] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </div>
                <h4 className="mt-3 font-display text-base font-bold text-[var(--cl-ink)]">
                  Product &amp; Barcode Scan
                </h4>
                <p className="mt-1 text-xs leading-relaxed text-[var(--cl-ink-2)]">
                  EAN/UPC/ISBN lookup for printed MRP, safety notes &amp; instant Amazon / Flipkart links.
                </p>
              </div>
              <span className="mt-4 font-mono text-[10.5px] font-semibold text-[var(--cl-leaf-strong)] uppercase">
                Open Scanner →
              </span>
            </button>

            <div className="flex flex-col justify-between rounded-[20px] border border-[var(--cl-line)] bg-[var(--cl-card)] p-5 sm:flex-row sm:items-center sm:gap-6 lg:col-span-2 lg:p-6">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <ClipboardList className="h-4.5 w-4.5 text-[var(--cl-leaf-strong)]" />
                  <span className="font-mono text-[11px] font-semibold tracking-wider text-[var(--cl-ink-2)] uppercase">
                    Live Map &amp; Ledger
                  </span>
                </div>
                <h4 className="mt-2 font-display text-lg font-bold text-[var(--cl-ink)]">
                  Track every complaint with residential privacy intact
                </h4>
                <p className="mt-1 text-xs leading-relaxed text-[var(--cl-ink-2)]">
                  Public map pins are automatically rounded to ~110m precision. Signed-in citizens see their full cross-device ledger and unlock Civic Sevak certificates.
                </p>
              </div>
              <div className="mt-4 flex shrink-0 flex-wrap gap-2 sm:mt-0 sm:flex-col">
                <button
                  type="button"
                  onClick={() => onNavigate('map')}
                  className="clay-btn inline-flex min-h-[38px] cursor-pointer items-center justify-center gap-1.5 px-4 py-1.5 text-xs font-bold text-[var(--cl-ink)]"
                >
                  Open Live Map
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('desktop')}
                  className="clay-btn-primary inline-flex min-h-[38px] cursor-pointer items-center justify-center gap-1.5 px-4 py-1.5 text-xs font-bold"
                >
                  View Ledger ({reportsCount})
                </button>
              </div>
            </div>
          </div>
        </section>
      </ScrollReveal>

      {/* ================================================================= */}
      {/* Interactive Module Spec Sheet (Northflank accordion aesthetic)    */}
      {/* ================================================================= */}
      <ScrollReveal delayMs={95}>
        <section className="space-y-3">
          <div className="px-0.5">
            <span className="font-mono text-[11px] font-semibold tracking-wider text-[var(--cl-ink-2)] uppercase">
              ( 02 ) Module Index
            </span>
          </div>

          <div className="divide-y divide-[var(--cl-line)] overflow-hidden rounded-[20px] border border-[var(--cl-line)] bg-[var(--cl-card)]">
            {CORE_MODULES.map((mod) => {
              const isOpen = expandedModule === mod.num;
              return (
                <div key={mod.num} className={isOpen ? 'bg-[var(--cl-card-2)]/60' : ''}>
                  <button
                    type="button"
                    onClick={() => setExpandedModule(isOpen ? '' : mod.num)}
                    className="flex w-full cursor-pointer items-center justify-between gap-3 px-5 py-4 text-left transition-colors hover:bg-[var(--cl-card-2)]/70"
                    aria-expanded={isOpen}
                  >
                    <div className="flex min-w-0 items-center gap-4">
                      <span className="font-mono text-xs font-bold text-[var(--cl-leaf-strong)]">
                        {mod.num}
                      </span>
                      <p className="truncate font-display text-sm font-bold text-[var(--cl-ink)]">
                        {mod.title}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2.5">
                      <span className="hidden rounded border border-[var(--cl-line)] bg-[var(--cl-card)] px-2 py-0.5 font-mono text-[10px] font-semibold text-[var(--cl-ink-2)] uppercase sm:inline">
                        {mod.badge}
                      </span>
                      <ChevronDown
                        className={`h-4 w-4 text-[var(--cl-ink-2)] transition-transform duration-200 ${
                          isOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </div>
                  </button>

                  {isOpen && (
                    <div className="border-t border-[var(--cl-line)] px-5 pt-3.5 pb-4">
                      <p className="max-w-2xl text-xs leading-relaxed text-[var(--cl-ink-2)] sm:text-[13px]">
                        {mod.summary}
                      </p>
                      <div className="mt-3.5 flex flex-wrap items-center justify-between gap-3">
                        <div className="flex flex-wrap gap-1.5">
                          {mod.tags.map((tag) => (
                            <span
                              key={tag}
                              className="rounded border border-[var(--cl-line)] bg-[var(--cl-card)] px-2 py-0.5 font-mono text-[10px] font-medium text-[var(--cl-ink)]"
                            >
                              {tag}
                            </span>
                          ))}
                        </div>
                        <button
                          type="button"
                          onClick={() => onNavigate(mod.id)}
                          className="clay-btn-primary inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 px-4 py-1.5 text-xs font-bold"
                        >
                          <span>{mod.ctaLabel}</span>
                          <ArrowRight className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      </ScrollReveal>

      {/* ================================================================= */}
      {/* Municipal Registry Matrix (Neon / Lambda ecosystem grid)          */}
      {/* ================================================================= */}
      <ScrollReveal delayMs={120}>
        <section className="space-y-3">
          <div className="flex flex-wrap items-end justify-between gap-2 px-0.5">
            <div>
              <span className="font-mono text-[11px] font-semibold tracking-wider text-[var(--cl-ink-2)] uppercase">
                ( 03 ) Verified Coverage
              </span>
              <h3 className="mt-1 font-display text-lg font-bold text-[var(--cl-ink)]">
                Municipal Corporations &amp; National Helplines
              </h3>
            </div>
            <span className="font-mono text-[11px] text-[var(--cl-ink-2)]">
              20+ pre-mapped registries
            </span>
          </div>

          <div className="grid grid-cols-2 divide-x divide-y divide-[var(--cl-line)] overflow-hidden rounded-[18px] border border-[var(--cl-line)] bg-[var(--cl-card)] sm:grid-cols-3 lg:grid-cols-6">
            {FEATURED_REGISTRIES.map((item) => (
              <div key={item.code} className="p-3.5">
                <p className="font-mono text-[11px] font-bold text-[var(--cl-leaf-strong)]">
                  {item.code}
                </p>
                <p className="mt-0.5 text-xs font-semibold text-[var(--cl-ink)]">{item.city}</p>
              </div>
            ))}
          </div>
        </section>
      </ScrollReveal>

      {/* ================================================================= */}
      {/* SafeGuard 112 Emergency Dispatch Strip                            */}
      {/* ================================================================= */}
      <ScrollReveal delayMs={140}>
        <section className="rounded-[20px] border border-red-500/35 bg-[#1b090c] p-5 text-white shadow-[0_14px_32px_rgba(127,29,29,0.22)]">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <button
              type="button"
              onClick={() => onNavigate('child')}
              className="flex min-w-0 flex-1 cursor-pointer items-center gap-3.5 text-left"
            >
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-red-400/35 bg-red-500/15">
                <ShieldAlert className="h-5 w-5 text-red-300" />
              </div>
              <div className="min-w-0">
                <p className="font-mono text-[10px] font-semibold tracking-wider text-red-300 uppercase">
                  Immediate Emergency · 112 / 1098
                </p>
                <p className="font-display text-sm font-bold text-white sm:text-base">
                  SafeGuard 112 Lost Child &amp; Police Dispatch
                </p>
              </div>
            </button>

            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={() => onNavigate('child')}
                className="cursor-pointer rounded-full border border-white/20 bg-white/10 px-4 py-2 text-xs font-bold text-white transition hover:bg-white/15"
              >
                Open Desk
              </button>
              <a
                href="tel:112"
                aria-label="Call 112 Police Emergency"
                className="inline-flex h-10 items-center gap-1.5 rounded-full bg-red-600 px-4 text-xs font-bold text-white transition hover:bg-red-500 active:scale-95"
              >
                <PhoneCall className="h-3.5 w-3.5" />
                <span>Call 112</span>
              </a>
            </div>
          </div>
        </section>
      </ScrollReveal>
    </div>
  );
}

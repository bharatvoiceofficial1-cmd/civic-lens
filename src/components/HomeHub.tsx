import {
  ArrowRight,
  Award,
  ChevronDown,
  ChevronRight,
  ClipboardList,
  Landmark,
  LayoutGrid,
  Leaf,
  MapPin,
  PhoneCall,
  ScanBarcode,
  ShieldAlert,
  ShieldPlus,
  Siren,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { CivicMotionGraphic } from './CivicMotionGraphic';
import { ScrollReveal } from './ScrollReveal';

export type AppSection =
  | 'home'
  | 'services'
  | 'mobile'
  | 'medicine'
  | 'barcode'
  | 'child'
  | 'desktop'
  | 'rewards'
  | 'profile';

interface HomeHubProps {
  reportsCount: number;
  cityLabel?: string;
  onNavigate: (tab: AppSection) => void;
  onOpenLocationModal?: () => void;
}

const HERO_WORDS = ['Civic', 'Health', 'Safety', 'Citizen'];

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
    badge: 'Step 1–3',
    title: 'Citizen Reporter & GPS Registry',
    summary:
      'Upload a road, garbage, or sanitation photo, auto-detect GPS coordinates, match your Municipal Corporation from 20+ verified registries, and dispatch via WhatsApp or CPGRAMS.',
    tags: ['Photo Scan', 'GPS Check', '20+ Cities', 'WhatsApp Dispatch'],
    ctaLabel: 'Open Reporter',
  },
  {
    num: '02',
    id: 'medicine',
    badge: 'Health',
    title: 'MedScan & Nearby Pharmacies',
    summary:
      'Inspect any medicine strip, box, or bottle for composition, dosage timing, affordable generic alternatives, safety precautions, and nearby medical shops on Maps.',
    tags: ['Composition', 'Generic Alt', 'Safety', 'Maps'],
    ctaLabel: 'Open MedScan',
  },
  {
    num: '03',
    id: 'child',
    badge: 'Emergency',
    title: 'SafeGuard 112 Emergency Alert',
    summary:
      'Upload a lost child photo with observed clothing and location details to draft a formal Police Application Letter and direct WhatsApp Alert for India’s 112 helpline.',
    tags: ['112 Helpline', 'Police Letter', 'WhatsApp Alert'],
    ctaLabel: 'Open 112 Desk',
  },
  {
    num: '04',
    id: 'barcode',
    badge: 'Consumer',
    title: 'Product Scanner & Price Check',
    summary:
      'Scan or enter any Barcode/ISBN for groceries, books, or packaged goods to verify printed MRP ranges, safety precautions, and compare live offers on Amazon & Flipkart.',
    tags: ['Barcode / ISBN', 'MRP Check', 'Amazon', 'Flipkart'],
    ctaLabel: 'Open Scanner',
  },
  {
    num: '05',
    id: 'desktop',
    badge: 'Rewards',
    title: 'Accountability Ledger & Sevak Certificate',
    summary:
      'Track every complaint through a 4-stage status timeline, reopen incomplete municipal work, and unlock a downloadable PNG Certificate as Junior or Senior Civic Sevak.',
    tags: ['Status Timeline', 'Reopen Flow', 'PNG Certificate'],
    ctaLabel: 'View Ledger',
  },
];

const WORKFLOW_STEPS = [
  { num: '01', title: 'Capture', desc: 'Upload photo & detect GPS' },
  { num: '02', title: 'Analyze', desc: 'Structure & registry match' },
  { num: '03', title: 'Dispatch', desc: 'WhatsApp, 112, or CPGRAMS' },
  { num: '04', title: 'Verify', desc: 'Track timeline & earn Sevak' },
];

const FEATURED_REGISTRIES = [
  'Ahmedabad · AMC',
  'Mumbai · BMC',
  'Delhi · MCD 311',
  'Bengaluru · BBMP',
  'Chennai · GCC',
  'Hyderabad · GHMC',
  'Pune · PMC',
  'Surat · SMC',
  'Kolkata · KMC',
  'Jaipur · JMC',
  'CPGRAMS National',
  '112 Police Desk',
];

export function HomeHub({
  reportsCount,
  cityLabel,
  onNavigate,
  onOpenLocationModal,
}: HomeHubProps) {
  const [wordIndex, setWordIndex] = useState(0);
  const [expandedModule, setExpandedModule] = useState<string>('01');

  useEffect(() => {
    const id = window.setInterval(() => {
      setWordIndex((prev) => (prev + 1) % HERO_WORDS.length);
    }, 2800);
    return () => window.clearInterval(id);
  }, []);

  const quickActions = [
    { id: 'mobile' as AppSection, label: 'Report Issue', icon: Landmark },
    { id: 'medicine' as AppSection, label: 'MedScan', icon: ShieldPlus },
    { id: 'child' as AppSection, label: '112 Alert', icon: Siren },
    { id: 'barcode' as AppSection, label: 'Barcode', icon: ScanBarcode },
  ];

  return (
    <div className="mx-auto max-w-2xl space-y-6 pb-4">
      {/* Canopy-Inspired Editorial Hero Card */}
      <ScrollReveal>
        <section className="relative overflow-hidden rounded-[26px] border border-black/10 bg-[#0e1a10] p-5 text-white shadow-[0_22px_50px_rgba(14,26,16,0.22)] sm:p-7">
          {/* Subtle leaf-canopy atmospheric glow */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 -right-20 h-72 w-72 rounded-full bg-[#6f9a2a]/30 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-24 -left-16 h-64 w-64 rounded-full bg-[#84b83b]/15 blur-3xl"
          />

          <div className="relative z-10 flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="max-w-md flex-1">
              <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[11px] font-semibold tracking-wide text-[#d9f99d]">
                <Leaf className="h-3.5 w-3.5 text-[#a3e635]" />
                <span>Civic &amp; Health Accountability</span>
              </div>

              <h2 className="mt-3.5 font-display text-[30px] leading-[1.08] font-bold tracking-tight text-white sm:text-[36px]">
                Accountability For{' '}
                <span className="font-serif-editorial text-[34px] font-normal italic text-[#bef264] sm:text-[40px]">
                  {HERO_WORDS[wordIndex]}
                </span>{' '}
                Action.
              </h2>

              <p className="mt-2.5 text-xs leading-relaxed text-[#cbd5c0] sm:text-sm">
                Turn a single photo into structured municipal action, decode medicine labels, draft 112 child-safety alerts, and track every report privately.
              </p>

              <div className="mt-3 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={onOpenLocationModal}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-2.5 py-1 text-[11px] font-medium text-[#e7f2d6] transition hover:bg-white/15"
                >
                  <MapPin className="h-3 w-3 text-[#a3e635]" />
                  <span>{cityLabel || 'Set Ward & City'}</span>
                </button>
                <span className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-black/25 px-2.5 py-1 text-[11px] font-medium text-[#b5c4a8]">
                  Built with pride by Happy Model School
                </span>
              </div>

              <div className="mt-5 flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => onNavigate('mobile')}
                  className="inline-flex min-h-[42px] cursor-pointer items-center gap-2 rounded-full bg-[#84b83b] px-5 py-2 text-xs font-bold text-[#09110a] shadow-lg transition hover:bg-[#99cc4c] active:scale-[0.98]"
                >
                  <span>Report Civic Issue</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('services')}
                  className="inline-flex min-h-[42px] cursor-pointer items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-4 py-2 text-xs font-semibold text-white transition hover:bg-white/15 active:scale-[0.98]"
                >
                  <span>Explore Modules</span>
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            <div className="hidden shrink-0 sm:block">
              <CivicMotionGraphic className="h-40 w-40" />
            </div>
          </div>
        </section>
      </ScrollReveal>

      {/* 4-Tile Quick Action Grid */}
      <ScrollReveal delayMs={40}>
        <section aria-label="Quick actions" className="grid grid-cols-4 gap-2.5">
          {quickActions.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => onNavigate(id)}
              className="clay-card flex cursor-pointer flex-col items-center justify-center gap-2 px-2 py-3.5 text-center transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.97]"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[var(--cl-soft)] text-[var(--cl-leaf-strong)]">
                <Icon className="h-5 w-5" />
              </div>
              <span className="text-[11px] leading-tight font-semibold text-[var(--cl-ink)]">
                {label}
              </span>
            </button>
          ))}
        </section>
      </ScrollReveal>

      {/* ( 01 ) Impact & Live KPI Strip */}
      <ScrollReveal delayMs={70}>
        <section className="space-y-3">
          <div className="flex items-center justify-between px-0.5">
            <span className="font-mono text-[11px] font-semibold tracking-wider text-[var(--cl-ink-2)] uppercase">
              ( 01 ) Why CivicLens
            </span>
            <button
              type="button"
              onClick={() => onNavigate('rewards')}
              className="inline-flex cursor-pointer items-center gap-1 text-xs font-semibold text-[var(--cl-leaf-strong)] hover:underline"
            >
              <Award className="h-3.5 w-3.5" />
              <span>Sevak Rewards</span>
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            {[
              { value: '20+', label: 'Municipal Registries' },
              { value: '5', label: 'Integrated Modules' },
              { value: '112', label: 'Police Emergency Desk' },
              { value: String(reportsCount), label: 'Your Ledger Reports' },
            ].map((kpi) => (
              <div key={kpi.label} className="clay-card p-3.5">
                <p className="font-display text-2xl font-extrabold tracking-tight text-[var(--cl-ink)]">
                  {kpi.value}
                </p>
                <p className="mt-0.5 text-[11px] leading-snug text-[var(--cl-ink-2)]">
                  {kpi.label}
                </p>
              </div>
            ))}
          </div>
        </section>
      </ScrollReveal>

      {/* ( 02 ) Core Modules Interactive Accordion */}
      <ScrollReveal delayMs={100}>
        <section className="space-y-3">
          <div className="flex items-center justify-between px-0.5">
            <span className="font-mono text-[11px] font-semibold tracking-wider text-[var(--cl-ink-2)] uppercase">
              ( 02 ) Core Modules
            </span>
            <button
              type="button"
              onClick={() => onNavigate('services')}
              className="inline-flex cursor-pointer items-center gap-0.5 text-xs font-semibold text-[var(--cl-leaf-strong)] hover:underline"
            >
              <span>See All</span>
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="space-y-2.5">
            {CORE_MODULES.map((mod) => {
              const isOpen = expandedModule === mod.num;
              return (
                <div
                  key={mod.num}
                  className={`rounded-[22px] border transition-all duration-200 ${
                    isOpen
                      ? 'border-[var(--cl-leaf)]/45 bg-[var(--cl-soft)] shadow-sm'
                      : 'border-[var(--cl-line)] bg-[var(--cl-card)]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setExpandedModule(isOpen ? '' : mod.num)}
                    className="flex w-full cursor-pointer items-center justify-between gap-3 p-4 text-left"
                    aria-expanded={isOpen}
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="font-mono text-xs font-bold text-[var(--cl-leaf-strong)]">
                        {mod.num}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate font-display text-sm font-bold text-[var(--cl-ink)]">
                          {mod.title}
                        </p>
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <span className="rounded-full border border-[var(--cl-line)] bg-[var(--cl-card)] px-2.5 py-0.5 text-[10px] font-semibold text-[var(--cl-ink-2)]">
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
                    <div className="border-t border-[var(--cl-line)] px-4 pt-3 pb-4">
                      <p className="text-xs leading-relaxed text-[var(--cl-ink-2)]">
                        {mod.summary}
                      </p>
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {mod.tags.map((tag) => (
                          <span
                            key={tag}
                            className="rounded-full border border-[var(--cl-line)] bg-[var(--cl-card)] px-2.5 py-0.5 text-[10px] font-semibold text-[var(--cl-ink)]"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                      <div className="mt-3.5 flex justify-end">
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

      {/* ( 03 ) How CivicLens Works */}
      <ScrollReveal delayMs={130}>
        <section className="clay-card p-5">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[11px] font-semibold tracking-wider text-[var(--cl-ink-2)] uppercase">
              ( 03 ) How CivicLens Works
            </span>
            <button
              type="button"
              onClick={() => onNavigate('desktop')}
              className="inline-flex cursor-pointer items-center gap-1 text-xs font-semibold text-[var(--cl-leaf-strong)] hover:underline"
            >
              <ClipboardList className="h-3.5 w-3.5" />
              <span>Ledger</span>
            </button>
          </div>

          <div className="mt-3.5 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            {WORKFLOW_STEPS.map((step) => (
              <div key={step.num} className="neu-inset p-3">
                <span className="font-mono text-[11px] font-bold text-[var(--cl-leaf-strong)]">
                  {step.num}
                </span>
                <p className="mt-1 font-display text-xs font-bold text-[var(--cl-ink)]">
                  {step.title}
                </p>
                <p className="mt-0.5 text-[11px] leading-snug text-[var(--cl-ink-2)]">
                  {step.desc}
                </p>
              </div>
            ))}
          </div>
        </section>
      </ScrollReveal>

      {/* Verified Municipal Registry Snapshot */}
      <ScrollReveal delayMs={150}>
        <section className="clay-card p-5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-sm font-bold text-[var(--cl-ink)]">
                Verified Municipal &amp; Helpline Registry
              </h3>
              <p className="mt-0.5 text-xs text-[var(--cl-ink-2)]">
                20+ pre-mapped Indian corporations, CPGRAMS &amp; 112 emergency desk
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('mobile')}
              className="clay-btn inline-flex shrink-0 cursor-pointer items-center gap-1 px-3 py-1.5 text-xs font-semibold"
            >
              <LayoutGrid className="h-3.5 w-3.5 text-[var(--cl-leaf-strong)]" />
              <span>Use</span>
            </button>
          </div>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {FEATURED_REGISTRIES.map((city) => (
              <span
                key={city}
                className="rounded-full border border-[var(--cl-line)] bg-[var(--cl-card-2)] px-2.5 py-1 text-[11px] font-medium text-[var(--cl-ink)]"
              >
                {city}
              </span>
            ))}
          </div>
        </section>
      </ScrollReveal>

      {/* Police Emergency 112 Callout Card */}
      <ScrollReveal delayMs={170}>
        <section className="relative overflow-hidden rounded-[22px] border border-red-500/35 bg-gradient-to-r from-[#2b0b12] via-[#4a1019] to-[#2b0b12] p-4 text-white shadow-[0_14px_32px_rgba(127,29,29,0.28)]">
          <div className="flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => onNavigate('child')}
              className="flex min-w-0 flex-1 cursor-pointer items-center gap-3.5 text-left"
            >
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-red-300/30 bg-white/15">
                <ShieldAlert className="h-5 w-5 text-white" />
              </div>
              <div className="min-w-0">
                <p className="font-display text-sm font-bold text-white">
                  Police Emergency · 112
                </p>
                <p className="truncate text-xs text-red-100/85">
                  Draft lost child alert &amp; reach 112 immediately
                </p>
              </div>
            </button>

            <a
              href="tel:112"
              aria-label="Call 112 Police Emergency"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-red-600 text-white shadow-lg transition hover:bg-red-500 active:scale-95"
            >
              <PhoneCall className="h-5 w-5" />
            </a>
          </div>
        </section>
      </ScrollReveal>
    </div>
  );
}

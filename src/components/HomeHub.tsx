import {
  ArrowRight,
  ChevronDown,
  Landmark,
  MapPin,
  PhoneCall,
  ScanBarcode,
  ShieldAlert,
  ShieldPlus,
  Siren,
} from 'lucide-react';
import { useEffect, useState, type CSSProperties } from 'react';
import canopyDay from '../assets/canopy-day.jpg';
import canopyNight from '../assets/canopy-night.jpg';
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
  | 'rewards'
  | 'profile';

interface HomeHubProps {
  reportsCount: number;
  cityLabel?: string;
  onNavigate: (tab: AppSection) => void;
  onOpenLocationModal?: () => void;
}

const HERO_WORDS = ['Civic', 'Health', 'Safety', 'Citizen'];

const FALLING_LEAVES = [
  { left: '8%', dur: '13s', delay: '0s', size: 15 },
  { left: '22%', dur: '16s', delay: '-4s', size: 13 },
  { left: '38%', dur: '14s', delay: '-8s', size: 16 },
  { left: '54%', dur: '17s', delay: '-2s', size: 14 },
  { left: '69%', dur: '12.5s', delay: '-6s', size: 15 },
  { left: '82%', dur: '15s', delay: '-10s', size: 13 },
  { left: '92%', dur: '14.5s', delay: '-3s', size: 14 },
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
    id: 'food',
    badge: 'Food Safety',
    title: 'Packaged Food & FSSAI Checker',
    summary:
      'Inspect packaged food labels for 14-digit FSSAI license, Mfg/Expiry usability (whether still usable), hidden sugar/sodium, allergens, and child-safety notes.',
    tags: ['FSSAI 14-Digit', 'Expiry Usability', 'Allergens', 'Child Safe'],
    ctaLabel: 'Open Food Checker',
  },
  {
    num: '06',
    id: 'map',
    badge: 'Live Map',
    title: 'Live Civic Issues Map',
    summary:
      'Explore privacy-safe reported civic issues across India on OpenStreetMap, filter by category or severity, and tap anywhere to report at a custom pin.',
    tags: ['OpenStreetMap', 'Category Filter', 'Tap to Report'],
    ctaLabel: 'Open Live Map',
  },
  {
    num: '07',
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
      {/* Website Canopy Hero Card (Daylight & Night Canopy + Slow-Falling Leaves) */}
      <ScrollReveal>
        <section className="relative overflow-hidden rounded-[26px] border border-[var(--cl-line)] p-5 shadow-[var(--cl-shadow)] sm:p-7">
          {/* Daylight & Night Canopy Backgrounds */}
          <img
            src={canopyDay}
            alt=""
            aria-hidden="true"
            className="canopy-img-day pointer-events-none absolute inset-0 h-full w-full object-cover object-top"
          />
          <img
            src={canopyNight}
            alt=""
            aria-hidden="true"
            className="canopy-img-night pointer-events-none absolute inset-0 h-full w-full object-cover object-top"
          />

          {/* Adaptive Readability Scrim (Light Sage in Day / Deep Twilight in Night) */}
          <div
            aria-hidden="true"
            className="canopy-img-day pointer-events-none absolute inset-0 bg-gradient-to-b from-[#f4f6f0]/70 via-[#f4f6f0]/82 to-[#f4f6f0]/95"
          />
          <div
            aria-hidden="true"
            className="canopy-img-night pointer-events-none absolute inset-0 bg-gradient-to-b from-[#0b110e]/55 via-[#0b110e]/70 to-[#0b110e]/90"
          />

          {/* Slow-Falling Canopy Leaves */}
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
            {FALLING_LEAVES.map((leaf, idx) => (
              <svg
                key={idx}
                viewBox="0 0 24 24"
                width={leaf.size}
                height={leaf.size}
                fill="none"
                style={
                  {
                    left: leaf.left,
                    top: '-20px',
                    '--leaf-dur': leaf.dur,
                    '--leaf-delay': leaf.delay,
                  } as CSSProperties
                }
                className="leaf-fall absolute text-[#6f9a2a] opacity-80"
              >
                <path
                  d="M19 4C12 4 6 8.5 6 15.5C6 17.5 7 19.5 8.5 20.5C9.5 16 12.5 12 17 9.5C13.5 13 11.5 16.5 11 20.5C16.5 20 20 15.5 20 9.5C20 7.5 19.6 5.6 19 4Z"
                  fill="currentColor"
                />
              </svg>
            ))}
          </div>

          <div className="relative z-10 max-w-xl">
            <p className="font-mono text-[11px] font-semibold tracking-wider text-[var(--cl-leaf-strong)] uppercase">
              Civic &amp; Health Accountability · Produced by Happy Model School
            </p>

            <h2 className="mt-3 font-display text-[30px] leading-[1.08] font-bold tracking-tight text-[var(--cl-ink)] sm:text-[36px]">
              Accountability For{' '}
              <span className="font-serif-editorial text-[34px] font-normal italic text-[var(--cl-leaf-strong)] sm:text-[40px]">
                {HERO_WORDS[wordIndex]}
              </span>{' '}
              Action.
            </h2>

            <p className="mt-2.5 text-xs leading-relaxed text-[var(--cl-ink-2)] sm:text-sm">
              Turn a single photo into structured municipal action, decode medicine labels, draft 112 child-safety alerts, and track every report privately.
            </p>

            <div className="mt-5 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onNavigate('mobile')}
                className="clay-btn-primary inline-flex min-h-[42px] cursor-pointer items-center gap-2 px-5 py-2 text-xs font-bold"
              >
                <span>Report Civic Issue</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>

              <button
                type="button"
                onClick={onOpenLocationModal}
                className="clay-btn inline-flex min-h-[42px] cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-medium text-[var(--cl-ink)]"
              >
                <MapPin className="h-3.5 w-3.5 text-[var(--cl-leaf-strong)]" />
                <span>{cityLabel || 'Set Ward & City'}</span>
              </button>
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
          <div className="px-0.5">
            <span className="font-mono text-[11px] font-semibold tracking-wider text-[var(--cl-ink-2)] uppercase">
              ( 01 ) Why CivicLens
            </span>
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
          <div className="px-0.5">
            <span className="font-mono text-[11px] font-semibold tracking-wider text-[var(--cl-ink-2)] uppercase">
              ( 02 ) Core Modules
            </span>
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
          <span className="font-mono text-[11px] font-semibold tracking-wider text-[var(--cl-ink-2)] uppercase">
            ( 03 ) How CivicLens Works
          </span>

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
          <div>
            <h3 className="font-display text-sm font-bold text-[var(--cl-ink)]">
              Verified Municipal &amp; Helpline Registry
            </h3>
            <p className="mt-0.5 text-xs text-[var(--cl-ink-2)]">
              20+ pre-mapped Indian corporations, CPGRAMS &amp; 112 emergency desk
            </p>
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

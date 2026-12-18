import {
  Award,
  ChevronRight,
  ClipboardList,
  Droplets,
  Landmark,
  LayoutGrid,
  Leaf,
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
}

const HERO_SLIDES = [
  {
    titleLine1: 'A Smarter City.',
    titleLine2: 'A Better Tomorrow.',
    subtitle: 'Report civic issues, scan medicines, and reach authorities directly.',
    cta: 'Explore Services',
    target: 'services' as AppSection,
  },
  {
    titleLine1: 'Snap Road &',
    titleLine2: 'Sanitation Issues.',
    subtitle: 'AI drafts your formal complaint with GPS ward detection and WhatsApp dispatch.',
    cta: 'Report Issue',
    target: 'mobile' as AppSection,
  },
  {
    titleLine1: 'MedScan &',
    titleLine2: '112 Emergency.',
    subtitle: 'Identify medicines with nearby pharmacies or generate an instant 112 police alert.',
    cta: 'Open MedScan',
    target: 'medicine' as AppSection,
  },
];

export function HomeHub({ reportsCount, cityLabel, onNavigate }: HomeHubProps) {
  const [slideIndex, setSlideIndex] = useState(0);

  useEffect(() => {
    const id = window.setInterval(() => {
      setSlideIndex((prev) => (prev + 1) % HERO_SLIDES.length);
    }, 5500);
    return () => window.clearInterval(id);
  }, []);

  const currentSlide = HERO_SLIDES[slideIndex];

  const quickActions = [
    {
      id: 'mobile' as AppSection,
      label: 'Municipal Services',
      icon: Landmark,
    },
    {
      id: 'medicine' as AppSection,
      label: 'Medicine',
      icon: ShieldPlus,
    },
    {
      id: 'child' as AppSection,
      label: 'Police Emergency',
      icon: Siren,
    },
    {
      id: 'services' as AppSection,
      label: 'More Services',
      icon: LayoutGrid,
    },
  ];

  const serviceRows = [
    {
      id: 'mobile' as AppSection,
      title: 'Water & Sanitation',
      subtitle: 'Report potholes, water & civic issues',
      icon: Droplets,
      badgeBg: 'bg-blue-500/15 border-blue-400/25',
      iconColor: 'text-blue-400',
    },
    {
      id: 'medicine' as AppSection,
      title: 'Health & Medicine',
      subtitle: 'Scan medicines & find nearby pharmacies',
      icon: Leaf,
      badgeBg: 'bg-emerald-500/15 border-emerald-400/25',
      iconColor: 'text-emerald-400',
    },
    {
      id: 'barcode' as AppSection,
      title: 'Product & Barcode',
      subtitle: 'Check MRP, brief & Amazon offers',
      icon: ScanBarcode,
      badgeBg: 'bg-indigo-500/15 border-indigo-400/25',
      iconColor: 'text-indigo-400',
    },
    {
      id: 'desktop' as AppSection,
      title: 'Complaint Ledger',
      subtitle: `${reportsCount} saved ${reportsCount === 1 ? 'report' : 'reports'} & live status`,
      icon: ClipboardList,
      badgeBg: 'bg-amber-500/15 border-amber-400/25',
      iconColor: 'text-amber-400',
    },
    {
      id: 'rewards' as AppSection,
      title: 'Civic Sevak Rewards',
      subtitle: 'Certificates & daily AI credits',
      icon: Award,
      badgeBg: 'bg-sky-500/15 border-sky-400/25',
      iconColor: 'text-sky-400',
    },
  ];

  return (
    <div className="mx-auto max-w-2xl space-y-5 pb-4">
      {/* Hero Banner with Groovy SVG Motion Graphic (no building photo) */}
      <ScrollReveal delayMs={0}>
        <section className="relative overflow-hidden rounded-[22px] border border-white/10 bg-[#0b1120] p-5 shadow-[0_24px_50px_rgba(0,0,0,0.65)] sm:p-7">
          <div className="pointer-events-none absolute -top-10 -right-10 h-56 w-56 opacity-90 sm:right-2 sm:top-1/2 sm:h-60 sm:w-60 sm:-translate-y-1/2">
            <CivicMotionGraphic className="h-full w-full" />
          </div>

          <div className="relative z-10 max-w-[68%] sm:max-w-[60%]">
            {cityLabel && (
              <p className="mb-2 text-[11px] font-semibold tracking-wider text-blue-400 uppercase">
                {cityLabel}
              </p>
            )}
            <h2 className="font-display text-xl leading-tight font-bold tracking-tight text-white sm:text-2xl">
              {currentSlide.titleLine1}
              <br />
              {currentSlide.titleLine2}
            </h2>
            <p className="mt-2.5 text-xs leading-relaxed text-slate-300 sm:text-sm">
              {currentSlide.subtitle}
            </p>

            <div className="mt-5 flex items-center gap-3">
              <button
                type="button"
                onClick={() => onNavigate(currentSlide.target)}
                className="clay-btn-primary inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 px-4 py-2 text-xs font-bold sm:text-sm"
              >
                <span>{currentSlide.cta}</span>
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Slide Dots */}
          <div className="relative z-10 mt-5 flex items-center justify-end gap-1.5">
            {HERO_SLIDES.map((slide, idx) => (
              <button
                key={slide.titleLine1}
                type="button"
                onClick={() => setSlideIndex(idx)}
                aria-label={`Slide ${idx + 1}`}
                className={`h-1.5 cursor-pointer rounded-full transition-all duration-300 ${
                  idx === slideIndex ? 'w-5 bg-blue-500' : 'w-1.5 bg-white/25 hover:bg-white/45'
                }`}
              />
            ))}
          </div>
        </section>
      </ScrollReveal>

      {/* 4-Column Quick Action Icon Grid */}
      <ScrollReveal delayMs={60}>
        <section aria-label="Quick actions" className="grid grid-cols-4 gap-2.5 sm:gap-3.5">
          {quickActions.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => onNavigate(id)}
              className="group flex cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border border-white/[0.09] bg-[#0c1324] px-2 py-3.5 text-center transition-all duration-200 hover:-translate-y-0.5 hover:border-blue-400/35 hover:bg-[#111b33] active:scale-[0.97]"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/[0.04] text-white transition-transform duration-200 group-hover:scale-105">
                <Icon className="h-5 w-5 text-white" />
              </div>
              <span className="text-[11px] leading-tight font-semibold text-slate-200 sm:text-xs">
                {label}
              </span>
            </button>
          ))}
        </section>
      </ScrollReveal>

      {/* Our Services List */}
      <ScrollReveal delayMs={110}>
        <section className="space-y-3">
          <div className="flex items-center justify-between px-0.5">
            <h3 className="font-display text-base font-bold tracking-tight text-white sm:text-lg">
              Our Services
            </h3>
            <button
              type="button"
              onClick={() => onNavigate('services')}
              className="inline-flex cursor-pointer items-center gap-0.5 text-xs font-semibold text-slate-300 transition-colors hover:text-white"
            >
              <span>See All</span>
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="space-y-2.5">
            {serviceRows.map(({ id, title, subtitle, icon: Icon, badgeBg, iconColor }, index) => (
              <ScrollReveal key={id} delayMs={40 * (index + 1)}>
                <button
                  type="button"
                  onClick={() => onNavigate(id)}
                  className="flex w-full cursor-pointer items-center justify-between gap-3 rounded-2xl border border-white/[0.08] bg-[#0b1120] px-4 py-3.5 text-left transition-all duration-200 hover:-translate-y-0.5 hover:border-white/20 hover:bg-[#101930] active:scale-[0.99]"
                >
                  <div className="flex min-w-0 items-center gap-3.5">
                    <div
                      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full border ${badgeBg}`}
                    >
                      <Icon className={`h-5 w-5 ${iconColor}`} />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate font-display text-sm font-bold text-white sm:text-[15px]">
                        {title}
                      </p>
                      <p className="truncate text-xs text-slate-400">{subtitle}</p>
                    </div>
                  </div>
                  <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" />
                </button>
              </ScrollReveal>
            ))}
          </div>
        </section>
      </ScrollReveal>

      {/* Red Emergency Callout Card */}
      <ScrollReveal delayMs={160}>
        <section className="relative overflow-hidden rounded-2xl border border-red-500/30 bg-gradient-to-r from-[#280b12] via-[#1c0a11] to-[#340d16] p-4 shadow-[0_14px_34px_rgba(220,38,38,0.18)]">
          <div className="flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => onNavigate('child')}
              className="flex min-w-0 flex-1 cursor-pointer items-center gap-3.5 text-left"
            >
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/10 text-white">
                <ShieldAlert className="h-5 w-5 text-white" />
              </div>
              <div className="min-w-0">
                <p className="font-display text-sm font-bold text-white sm:text-base">
                  Police Emergency
                </p>
                <p className="truncate text-xs text-red-200/80">
                  112 Lost Child &amp; Immediate Help
                </p>
              </div>
            </button>

            <a
              href="tel:112"
              aria-label="Call 112 Police Emergency"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-red-600 text-white shadow-[0_6px_18px_rgba(220,38,38,0.45)] transition-transform duration-150 hover:bg-red-500 active:scale-95"
            >
              <PhoneCall className="h-5 w-5 text-white" />
            </a>
          </div>
        </section>
      </ScrollReveal>
    </div>
  );
}

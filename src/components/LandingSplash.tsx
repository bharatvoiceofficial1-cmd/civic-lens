import { useEffect, useRef } from 'react';
import { CivicLensLogo } from './CivicLensLogo';

interface LandingSplashProps {
  onFinish: () => void;
}

export function LandingSplash({ onFinish }: LandingSplashProps) {
  const onFinishRef = useRef(onFinish);

  useEffect(() => {
    onFinishRef.current = onFinish;
  }, [onFinish]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      onFinishRef.current();
    }, 1200);
    return () => window.clearTimeout(timer);
  }, []);

  return (
    <div
      onClick={() => onFinishRef.current()}
      className="splash-exit fixed inset-0 z-50 flex cursor-pointer flex-col items-center justify-between bg-[#0e1a10] px-6 py-14 text-center"
      role="region"
      aria-label="Welcome to CivicLens"
    >
      <div className="h-4" />

      <div className="relative flex flex-col items-center">
        <div className="relative flex items-center justify-center">
          <div className="splash-ring-outer pointer-events-none absolute h-40 w-40 rounded-3xl border border-[#84b83b]/25" />
          <div className="splash-ring-inner pointer-events-none absolute h-32 w-32 rounded-3xl border border-[#84b83b]/35" />
          <div className="telegram-pop flex h-24 w-24 items-center justify-center rounded-3xl border border-[#84b83b]/30 bg-[#121a16] p-3.5 shadow-[0_24px_60px_rgba(0,0,0,0.65)]">
            <CivicLensLogo className="h-16 w-16" />
          </div>
        </div>

        <h1 className="telegram-fade-up mt-9 font-display text-3xl font-bold tracking-[-0.03em] text-white sm:text-4xl">
          CivicLens
        </h1>
        <p className="telegram-fade-up-delay mt-2.5 max-w-xs text-xs font-medium tracking-[0.18em] text-zinc-400 uppercase">
          Civic &amp; Health Accountability
        </p>
      </div>

      <div className="flex flex-col items-center gap-2">
        <div className="w-40 overflow-hidden rounded-sm bg-white/15">
          <div className="splash-progress h-[2px] bg-[#84b83b]" />
        </div>
        <span className="text-[11px] text-zinc-500">Tap anywhere to skip</span>
      </div>
    </div>
  );
}

import { ArrowRight } from 'lucide-react';
import { useEffect } from 'react';
import { CivicLensLogo } from './CivicLensLogo';

interface LandingSplashProps {
  onFinish: () => void;
}

export function LandingSplash({ onFinish }: LandingSplashProps) {
  useEffect(() => {
    const timer = window.setTimeout(() => {
      onFinish();
    }, 2200);
    return () => window.clearTimeout(timer);
  }, [onFinish]);

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col items-center justify-between bg-[#F6F1EC] px-6 py-12 text-center"
      role="region"
      aria-label="Welcome to CivicLens AI"
    >
      <div className="h-6" />

      <div className="flex flex-col items-center">
        {/* Telegram-style spring emblem entrance */}
        <div className="telegram-pop clay-card flex h-28 w-28 items-center justify-center p-4">
          <CivicLensLogo className="h-20 w-20" />
        </div>

        <h1 className="telegram-fade-up mt-7 font-display text-3xl font-bold tracking-tight text-[#2B1D19]">
          CivicLens AI
        </h1>
        <p className="telegram-fade-up-delay mt-2.5 max-w-xs text-sm leading-relaxed text-[#6D4C41]">
          Report civic issues, scan medicines, and send 112 child alerts in seconds.
        </p>
      </div>

      <div className="telegram-fade-up-delay w-full max-w-xs">
        <button
          type="button"
          onClick={onFinish}
          className="clay-btn-primary flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-2 px-5 py-3 text-sm font-bold"
        >
          Continue
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}

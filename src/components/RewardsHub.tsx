import { Award, Check, Coins, Download, Infinity as InfinityIcon, ShieldCheck, Sparkles, User } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { AuthSession } from '../services/authService';
import {
  getRemainingCredits,
  getTierInfo,
  REPORT_CREDIT_COST,
  SCAN_CREDIT_COST,
  updateCitizenName,
  type RewardSessionState,
} from '../services/rewardService';
import { generateSevakCertificateDataUrl } from '../utils/certificateGenerator';

interface RewardsHubProps {
  rewardState: RewardSessionState;
  authSession: AuthSession | null;
  onOpenAuthModal: () => void;
  onRewardUpdated: () => void;
}

export function RewardsHub({
  rewardState,
  authSession,
  onOpenAuthModal,
  onRewardUpdated,
}: RewardsHubProps) {
  const [nameInput, setNameInput] = useState(rewardState.citizenName);
  const [savedName, setSavedName] = useState(false);

  const tierInfo = getTierInfo(rewardState.totalReports);
  const remainingCredits = getRemainingCredits(rewardState);
  const certificateUnlocked = rewardState.totalReports > 5;

  const certificateUrl = useMemo(() => {
    if (!certificateUnlocked) return '';
    return generateSevakCertificateDataUrl({
      citizenName: rewardState.citizenName,
      tier: tierInfo.tier,
      totalReports: rewardState.totalReports,
      totalScans: rewardState.totalScans,
    });
  }, [certificateUnlocked, rewardState.citizenName, rewardState.totalReports, rewardState.totalScans, tierInfo.tier]);

  const handleSaveName = () => {
    updateCitizenName(nameInput);
    onRewardUpdated();
    setSavedName(true);
    setTimeout(() => setSavedName(false), 1800);
  };

  const handleDownloadCertificate = () => {
    if (!certificateUrl) return;
    const link = document.createElement('a');
    link.href = certificateUrl;
    link.download = `${tierInfo.tier.replace(/\s+/g, '-')}-Certificate.png`;
    link.click();
  };

  return (
    <div className="space-y-6">
      {/* Google Account Status Card */}
      <div className="clay-card flex flex-wrap items-center justify-between gap-3 p-4">
        <div className="flex items-center gap-3">
          <div className="neu-inset flex h-10 w-10 items-center justify-center text-[#5D3A2E]">
            <User className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm font-bold text-[#2B1D19]">
              {authSession ? `Signed in as ${authSession.user.name}` : 'Guest Phone Session'}
            </p>
            <p className="text-xs text-[#6D4C41]">
              {authSession
                ? authSession.user.email
                : 'Sign in with Google to sync your identity & certificate name'}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onOpenAuthModal}
          className="clay-btn-primary min-h-[40px] cursor-pointer px-4 py-2 text-xs font-bold"
        >
          {authSession ? 'Manage Google Account' : 'Sign in with Google'}
        </button>
      </div>

      {/* Top Summary */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
        <div className="clay-card p-6 md:col-span-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-amber-800">
              Current Civic Rank
            </span>
            <Award className="h-5 w-5 text-[#5D3A2E]" />
          </div>
          <h2 className="mt-3 font-display text-2xl font-bold text-[#2B1D19]">
            {tierInfo.tier}
          </h2>
          <p className="mt-1 text-xs text-[#6D4C41]">
            {tierInfo.nextTierLabel
              ? `${tierInfo.reportsNeededForNext} more report(s) to unlock ${tierInfo.nextTierLabel}`
              : 'Maximum rank achieved: Unlimited daily credits unlocked.'}
          </p>
        </div>

        <div className="clay-card p-5 md:col-span-3">
          <span className="text-xs font-bold uppercase tracking-wider text-[#6D4C41]">
            Daily Credits Left
          </span>
          <div className="mt-3 flex items-center gap-2">
            {remainingCredits === null ? (
              <span className="inline-flex items-center gap-1.5 font-display text-3xl font-bold text-emerald-700">
                <InfinityIcon className="h-7 w-7" />
                Unlimited
              </span>
            ) : (
              <span className="font-display text-3xl font-bold text-[#5D3A2E]">
                {remainingCredits} / {tierInfo.dailyLimit}
              </span>
            )}
          </div>
          <p className="mt-1 text-xs text-[#6D4C41]">Resets automatically each day</p>
        </div>

        <div className="clay-card p-5 md:col-span-2">
          <span className="text-xs font-bold uppercase tracking-wider text-[#6D4C41]">
            Saved Reports
          </span>
          <p className="mt-3 font-display text-3xl font-bold text-[#2B1D19]">
            {rewardState.totalReports}
          </p>
          <p className="mt-1 text-xs text-[#6D4C41]">In phone session</p>
        </div>

        <div className="clay-card p-5 md:col-span-2">
          <span className="text-xs font-bold uppercase tracking-wider text-[#6D4C41]">
            AI Scans
          </span>
          <p className="mt-3 font-display text-3xl font-bold text-[#2B1D19]">
            {rewardState.totalScans}
          </p>
          <p className="mt-1 text-xs text-[#6D4C41]">Completed</p>
        </div>
      </div>

      {/* Main Split: Tiers & Rules + Generated Certificate */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Profile & Rules */}
        <div className="space-y-6 lg:col-span-5">
          <section className="clay-card p-5 space-y-3">
            <h3 className="text-base font-bold text-[#2B1D19]">Certificate Name</h3>
            <p className="text-xs text-[#6D4C41]">
              Saved in your phone session and printed on your Civic Sevak Certificate.
            </p>
            <div className="flex gap-2">
              <input
                type="text"
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                placeholder="Enter your full name"
                className="neu-inset min-h-[42px] flex-1 px-3 py-2 text-sm text-[#2B1D19] outline-none"
              />
              <button
                type="button"
                onClick={handleSaveName}
                className="clay-btn-primary inline-flex min-h-[42px] cursor-pointer items-center gap-1 px-4 py-2 text-xs font-bold"
              >
                {savedName ? <Check className="h-4 w-4" /> : null}
                {savedName ? 'Saved' : 'Save'}
              </button>
            </div>
          </section>

          <section className="clay-card p-5 space-y-3">
            <div className="flex items-center gap-2">
              <Coins className="h-4 w-4 text-amber-700" />
              <h3 className="text-base font-bold text-[#2B1D19]">Reward Tiers &amp; Credit Rules</h3>
            </div>
            <div className="neu-inset space-y-2.5 p-4 text-xs text-[#2B1D19]">
              <p>
                <strong>Credit Usage:</strong> 1 Report = {REPORT_CREDIT_COST} credits (2 reports = 4 credits) · 1 AI Scan = {SCAN_CREDIT_COST} credit (2 scans = 2 credits)
              </p>
              <div className="border-t border-stone-300/60 pt-2 space-y-1.5">
                <p>
                  <strong>Citizen (0 to 5 reports):</strong> 10 credits/day
                </p>
                <p>
                  <strong>Junior Civic Sevak (&gt; 5 reports):</strong> 50 credits/day + Junior Certificate
                </p>
                <p>
                  <strong>Senior Civic Sevak (&gt; 10 reports):</strong> Unlimited credits/day + Senior Certificate
                </p>
              </div>
            </div>
          </section>
        </div>

        {/* Right: Certificate Preview */}
        <div className="lg:col-span-7">
          <section className="clay-card p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-300/60 pb-4">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-amber-800">
                  Civic Recognition
                </span>
                <h3 className="text-xl font-bold text-[#2B1D19]">
                  Official Sevak Certificate
                </h3>
              </div>
              {certificateUnlocked && (
                <button
                  type="button"
                  onClick={handleDownloadCertificate}
                  className="clay-btn-primary inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 px-4 py-2 text-xs font-bold"
                >
                  <Download className="h-4 w-4" />
                  Download PNG
                </button>
              )}
            </div>

            {certificateUnlocked && certificateUrl ? (
              <div className="mt-5 space-y-3">
                <div className="neu-inset overflow-hidden p-2">
                  <img
                    src={certificateUrl}
                    alt={`${tierInfo.tier} Certificate`}
                    className="w-full rounded-xl"
                  />
                </div>
                <p className="flex items-center gap-1.5 text-xs font-bold text-emerald-800">
                  <ShieldCheck className="h-4 w-4" />
                  Unlocked! Thank you for your verified civic contributions.
                </p>
              </div>
            ) : (
              <div className="neu-inset mt-5 flex flex-col items-center justify-center p-10 text-center">
                <Sparkles className="h-8 w-8 text-[#6D4C41]" />
                <h4 className="mt-3 text-base font-bold text-[#2B1D19]">
                  Certificate Locked ({rewardState.totalReports} / 6 Reports)
                </h4>
                <p className="mt-1 max-w-md text-xs text-[#6D4C41]">
                  Submit more than 5 reports to unlock your generated <strong>Junior Civic Sevak</strong> certificate and 50 daily credits, or more than 10 reports for <strong>Senior Civic Sevak</strong> and Unlimited credits.
                </p>
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}

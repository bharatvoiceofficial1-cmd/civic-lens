export type SevakTier = 'Citizen' | 'Junior Civic Sevak' | 'Senior Civic Sevak';

export interface RewardSessionState {
  citizenName: string;
  totalReports: number;
  totalScans: number;
  creditsUsedToday: number;
  lastResetDate: string; // YYYY-MM-DD
}

const REWARDS_STORAGE_KEY = 'civiclens_rewards_session_v1';

export const REPORT_CREDIT_COST = 2; // 2 reports = 4 credits
export const SCAN_CREDIT_COST = 1; // 2 scans = 2 credits

function todayDateKey(): string {
  return new Date().toISOString().slice(0, 10);
}

export function getTierInfo(totalReports: number): {
  tier: SevakTier;
  dailyLimit: number | null; // null = unlimited
  nextTierLabel: string | null;
  reportsNeededForNext: number;
} {
  if (totalReports > 10) {
    return {
      tier: 'Senior Civic Sevak',
      dailyLimit: null,
      nextTierLabel: null,
      reportsNeededForNext: 0,
    };
  }
  if (totalReports > 5) {
    return {
      tier: 'Junior Civic Sevak',
      dailyLimit: 50,
      nextTierLabel: 'Senior Civic Sevak',
      reportsNeededForNext: 11 - totalReports,
    };
  }
  return {
    tier: 'Citizen',
    dailyLimit: 10,
    nextTierLabel: 'Junior Civic Sevak',
    reportsNeededForNext: 6 - totalReports,
  };
}

export function loadRewardSession(): RewardSessionState {
  const today = todayDateKey();
  try {
    const raw = localStorage.getItem(REWARDS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as RewardSessionState;
      if (parsed.lastResetDate !== today) {
        const refreshed: RewardSessionState = {
          ...parsed,
          creditsUsedToday: 0,
          lastResetDate: today,
        };
        saveRewardSession(refreshed);
        return refreshed;
      }
      return parsed;
    }
  } catch {
    // Ignore corrupted storage
  }

  const initial: RewardSessionState = {
    citizenName: 'Civic Volunteer',
    totalReports: 0,
    totalScans: 0,
    creditsUsedToday: 0,
    lastResetDate: today,
  };
  saveRewardSession(initial);
  return initial;
}

export function saveRewardSession(state: RewardSessionState): void {
  try {
    localStorage.setItem(REWARDS_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore quota errors
  }
}

export function getRemainingCredits(state: RewardSessionState): number | null {
  const { dailyLimit } = getTierInfo(state.totalReports);
  if (dailyLimit === null) return null; // Unlimited
  return Math.max(0, dailyLimit - state.creditsUsedToday);
}

export function hasEnoughCredits(state: RewardSessionState, cost: number): boolean {
  const remaining = getRemainingCredits(state);
  if (remaining === null) return true;
  return remaining >= cost;
}

export function consumeScanCredit(): { ok: boolean; state: RewardSessionState } {
  const current = loadRewardSession();
  if (!hasEnoughCredits(current, SCAN_CREDIT_COST)) {
    return { ok: false, state: current };
  }
  const updated: RewardSessionState = {
    ...current,
    totalScans: current.totalScans + 1,
    creditsUsedToday: current.creditsUsedToday + SCAN_CREDIT_COST,
  };
  saveRewardSession(updated);
  return { ok: true, state: updated };
}

export function recordReportWithCredits(): { ok: boolean; state: RewardSessionState } {
  const current = loadRewardSession();
  if (!hasEnoughCredits(current, REPORT_CREDIT_COST)) {
    return { ok: false, state: current };
  }
  const updated: RewardSessionState = {
    ...current,
    totalReports: current.totalReports + 1,
    creditsUsedToday: current.creditsUsedToday + REPORT_CREDIT_COST,
  };
  saveRewardSession(updated);
  return { ok: true, state: updated };
}

export function updateCitizenName(name: string): RewardSessionState {
  const current = loadRewardSession();
  const updated: RewardSessionState = {
    ...current,
    citizenName: name.trim() || 'Civic Volunteer',
  };
  saveRewardSession(updated);
  return updated;
}

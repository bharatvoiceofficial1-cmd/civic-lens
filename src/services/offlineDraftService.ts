import type { CivicAnalysisResult, CivicLocation, ComplaintStatus } from '../types/civic';
import { saveComplaintToBackend } from './openMindAiService';

const OFFLINE_QUEUE_KEY = 'civiclens_offline_drafts_v1';

export interface OfflineDraft {
  clientRequestId: string;
  createdAt: string;
  imageBase64: string;
  location: CivicLocation;
  analysis: CivicAnalysisResult;
  applicationLanguage: string;
  whatsappApplicationText: string;
  status: ComplaintStatus;
}

export function getOfflineDrafts(): OfflineDraft[] {
  try {
    const raw = localStorage.getItem(OFFLINE_QUEUE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function queueOfflineDraft(draft: OfflineDraft): void {
  const existing = getOfflineDrafts();
  if (existing.some((d) => d.clientRequestId === draft.clientRequestId)) return;
  try {
    localStorage.setItem(OFFLINE_QUEUE_KEY, JSON.stringify([draft, ...existing]));
  } catch {
    // Storage full
  }
}

export function removeOfflineDraft(clientRequestId: string): void {
  const remaining = getOfflineDrafts().filter((d) => d.clientRequestId !== clientRequestId);
  try {
    localStorage.setItem(OFFLINE_QUEUE_KEY, JSON.stringify(remaining));
  } catch {
    // Ignore
  }
}

export async function syncOfflineDrafts(): Promise<number> {
  const drafts = getOfflineDrafts();
  if (drafts.length === 0) return 0;

  let syncedCount = 0;
  for (const draft of drafts) {
    try {
      await saveComplaintToBackend({
        clientRequestId: draft.clientRequestId,
        imageBase64: draft.imageBase64,
        location: draft.location,
        analysis: draft.analysis,
        applicationLanguage: draft.applicationLanguage,
        whatsappApplicationText: draft.whatsappApplicationText,
        status: draft.status,
      });
      removeOfflineDraft(draft.clientRequestId);
      syncedCount += 1;
    } catch {
      // Stop syncing if backend is still unreachable
      break;
    }
  }
  return syncedCount;
}

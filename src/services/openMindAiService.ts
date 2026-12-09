import type {
  CivicAnalysisResult,
  CivicLocation,
  CivicReport,
  ComplaintStatus,
} from '../types/civic';

const API_BASE = import.meta.env.VITE_API_BASE_URL || '';

export const SUPPORTED_CATEGORIES = [
  'Road damage',
  'Potholes',
  'Garbage accumulation',
  'Overflowing dustbins',
  'Water leakage',
  'Drainage problems',
  'Sewage overflow',
  'Broken streetlights',
  'Damaged public infrastructure',
  'Illegal dumping',
  'Waterlogging',
  'Damaged public roads',
  'Public sanitation issues',
  'Other civic problems',
] as const;

export interface BackendHealth {
  ok: boolean;
  aiConfigured: boolean;
  timestamp: string;
}

export async function checkBackendHealth(): Promise<BackendHealth | null> {
  try {
    const res = await fetch(`${API_BASE}/api/health`);
    if (!res.ok) return null;
    return (await res.json()) as BackendHealth;
  } catch {
    return null;
  }
}

export async function analyzeCivicPhotoViaBackend(params: {
  imageBase64: string;
  mimeType: string;
  location: CivicLocation;
  language: string;
  citizenNote?: string;
}): Promise<CivicAnalysisResult> {
  const res = await fetch(`${API_BASE}/api/analyze`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(
      data?.error || `Backend AI analysis failed (HTTP ${res.status}).`
    );
  }

  return data as CivicAnalysisResult;
}

export async function saveComplaintToBackend(params: {
  clientRequestId: string;
  imageBase64: string;
  location: CivicLocation;
  analysis: CivicAnalysisResult;
  applicationLanguage: string;
  whatsappApplicationText: string;
  status: ComplaintStatus;
}): Promise<CivicReport> {
  const res = await fetch(`${API_BASE}/api/complaints`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.error || `Failed to save complaint (HTTP ${res.status}).`);
  }

  return data as CivicReport;
}

export async function fetchComplaintsFromBackend(params?: {
  page?: number;
  limit?: number;
  q?: string;
  status?: string;
}): Promise<{ page: number; limit: number; total: number; items: CivicReport[] }> {
  const search = new URLSearchParams();
  if (params?.page) search.set('page', String(params.page));
  if (params?.limit) search.set('limit', String(params.limit));
  if (params?.q) search.set('q', params.q);
  if (params?.status) search.set('status', params.status);

  const res = await fetch(`${API_BASE}/api/complaints?${search.toString()}`);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.error || `Failed to load complaints (HTTP ${res.status}).`);
  }
  return data;
}

export async function updateComplaintStatusOnBackend(
  id: string,
  status: ComplaintStatus,
  note?: string
): Promise<{ id: string; status: ComplaintStatus; updated_at: string }> {
  const res = await fetch(`${API_BASE}/api/complaints/${encodeURIComponent(id)}/status`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status, note }),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.error || `Failed to update status (HTTP ${res.status}).`);
  }
  return data;
}

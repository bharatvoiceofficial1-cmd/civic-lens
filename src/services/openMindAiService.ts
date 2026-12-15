import type {
  CivicAnalysisResult,
  CivicLocation,
  CivicReport,
  ComplaintStatus,
  MedicineAnalysisResult,
  MissingChildAlertResult,
  NearbyPharmacy,
  ProductScanResult,
} from '../types/civic';
import { loadAuthSession } from './authService';

const SERVER_URL_KEY = 'civiclens_server_url_v1';
const DEVICE_ID_KEY = 'civiclens_device_id_v1';
const DEFAULT_CLOUD_API_URL = 'https://civiclens-api.civiclens-bharatvoice.workers.dev';

export function getOrCreateDeviceId(): string {
  try {
    const existing = localStorage.getItem(DEVICE_ID_KEY);
    if (existing && existing.trim().length >= 8) {
      return existing.trim();
    }
    const generated =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `dev-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
    localStorage.setItem(DEVICE_ID_KEY, generated);
    return generated;
  } catch {
    return `dev-ephemeral-${Math.random().toString(36).slice(2, 12)}`;
  }
}

function buildIdentityHeaders(extra?: Record<string, string>): Record<string, string> {
  const headers: Record<string, string> = {
    'X-CivicLens-Device-Id': getOrCreateDeviceId(),
    ...(extra || {}),
  };
  const session = loadAuthSession();
  if (session?.token) {
    headers['Authorization'] = `Bearer ${session.token}`;
  }
  return headers;
}

export function getApiBaseUrl(): string {
  try {
    const saved = localStorage.getItem(SERVER_URL_KEY);
    if (saved && saved.trim()) {
      return saved.trim().replace(/\/+$/, '');
    }
  } catch {
    // Ignore storage errors
  }
  const envUrl = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/+$/, '');
  if (envUrl) return envUrl;
  return import.meta.env.DEV ? '' : DEFAULT_CLOUD_API_URL;
}

export function setApiBaseUrl(url: string): void {
  const cleaned = url.trim().replace(/\/+$/, '');
  if (cleaned) {
    localStorage.setItem(SERVER_URL_KEY, cleaned);
  } else {
    localStorage.removeItem(SERVER_URL_KEY);
  }
}

async function parseJsonStrict(res: Response): Promise<Record<string, unknown>> {
  const contentType = res.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    throw new Error(
      'AI service is currently unavailable. Please check your internet connection and retry, or use Manual Entry below.'
    );
  }
  return (await res.json()) as Record<string, unknown>;
}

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
    const res = await fetch(`${getApiBaseUrl()}/api/health`);
    if (!res.ok) return null;
    const data = await parseJsonStrict(res);
    if (typeof data.ok !== 'boolean') return null;
    return data as unknown as BackendHealth;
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
  const res = await fetch(`${getApiBaseUrl()}/api/analyze`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });

  const data = await parseJsonStrict(res);
  if (!res.ok) {
    throw new Error(
      typeof data.error === 'string'
        ? data.error
        : `Backend AI analysis failed (HTTP ${res.status}).`
    );
  }

  if (typeof data.is_valid_civic_issue !== 'boolean') {
    throw new Error('Unexpected response from AI backend. Please verify your Backend Server URL.');
  }

  return data as unknown as CivicAnalysisResult;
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
  const res = await fetch(`${getApiBaseUrl()}/api/complaints`, {
    method: 'POST',
    headers: buildIdentityHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify(params),
  });

  const data = await parseJsonStrict(res);
  if (!res.ok) {
    throw new Error(
      typeof data.error === 'string'
        ? data.error
        : `Failed to save complaint (HTTP ${res.status}).`
    );
  }

  return data as unknown as CivicReport;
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

  const res = await fetch(`${getApiBaseUrl()}/api/complaints?${search.toString()}`, {
    headers: buildIdentityHeaders(),
  });
  const data = await parseJsonStrict(res);
  if (!res.ok) {
    throw new Error(
      typeof data.error === 'string'
        ? data.error
        : `Failed to load complaints (HTTP ${res.status}).`
    );
  }
  return data as unknown as {
    page: number;
    limit: number;
    total: number;
    items: CivicReport[];
  };
}

export async function updateComplaintStatusOnBackend(
  id: string,
  status: ComplaintStatus,
  note?: string
): Promise<{ id: string; status: ComplaintStatus; updated_at: string }> {
  const res = await fetch(
    `${getApiBaseUrl()}/api/complaints/${encodeURIComponent(id)}/status`,
    {
      method: 'PATCH',
      headers: buildIdentityHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({ status, note }),
    }
  );

  const data = await parseJsonStrict(res);
  if (!res.ok) {
    throw new Error(
      typeof data.error === 'string'
        ? data.error
        : `Failed to update status (HTTP ${res.status}).`
    );
  }
  return data as unknown as {
    id: string;
    status: ComplaintStatus;
    updated_at: string;
  };
}

export async function analyzeMedicinePhotoViaBackend(params: {
  imageBase64: string;
  mimeType: string;
  language: string;
}): Promise<MedicineAnalysisResult> {
  const res = await fetch(`${getApiBaseUrl()}/api/analyze-medicine`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });

  const data = await parseJsonStrict(res);
  if (!res.ok) {
    throw new Error(
      typeof data.error === 'string'
        ? data.error
        : `Medicine analysis failed (HTTP ${res.status}).`
    );
  }

  if (typeof data.is_valid_medicine !== 'boolean') {
    throw new Error('Unexpected response from MedScan AI.');
  }

  return data as unknown as MedicineAnalysisResult;
}

export async function fetchNearbyPharmacies(
  lat: number,
  lng: number
): Promise<{ pharmacies: NearbyPharmacy[]; source: string; notice?: string }> {
  const res = await fetch(
    `${getApiBaseUrl()}/api/pharmacies/nearby?lat=${encodeURIComponent(lat)}&lng=${encodeURIComponent(lng)}`
  );
  const data = await parseJsonStrict(res);
  if (!res.ok) {
    throw new Error(
      typeof data.error === 'string' ? data.error : 'Failed to fetch nearby pharmacies.'
    );
  }
  return data as unknown as {
    pharmacies: NearbyPharmacy[];
    source: string;
    notice?: string;
  };
}

export async function analyzeMissingChildViaBackend(params: {
  imageBase64: string;
  mimeType: string;
  childDetails: string;
  location: CivicLocation | null;
  language: string;
}): Promise<MissingChildAlertResult> {
  const res = await fetch(`${getApiBaseUrl()}/api/analyze-missing-child`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });

  const data = await parseJsonStrict(res);
  if (!res.ok) {
    throw new Error(
      typeof data.error === 'string'
        ? data.error
        : `Lost child alert generation failed (HTTP ${res.status}).`
    );
  }

  if (typeof data.is_valid_photo !== 'boolean') {
    throw new Error('Unexpected response from SafeGuard AI.');
  }

  return data as unknown as MissingChildAlertResult;
}

export async function analyzeProductBarcodeViaBackend(params: {
  imageBase64?: string;
  mimeType?: string;
  barcode?: string;
  language: string;
}): Promise<ProductScanResult> {
  const res = await fetch(`${getApiBaseUrl()}/api/analyze-product`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });

  const data = await parseJsonStrict(res);
  if (!res.ok) {
    throw new Error(
      typeof data.error === 'string'
        ? data.error
        : `Product barcode scan failed (HTTP ${res.status}).`
    );
  }

  if (typeof data.is_valid_product !== 'boolean') {
    throw new Error('Unexpected response from Product Scanner AI.');
  }

  return data as unknown as ProductScanResult;
}

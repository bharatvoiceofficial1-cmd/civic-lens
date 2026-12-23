import type {
  CivicAnalysisResult,
  CivicLocation,
  CivicReport,
  ClimateLiveSnapshot,
  ClimateLogEntry,
  ComplaintStatus,
  EmergencyAlertItem,
  FoodFssaiAnalysisResult,
  MedicineAnalysisResult,
  MissingChildAlertResult,
  NearbyPharmacy,
  ProductScanResult,
  PublicMapIssue,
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
  return envUrl || DEFAULT_CLOUD_API_URL;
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
      'Analysis service is currently unavailable. Please check your internet connection and retry, or use Manual Entry below.'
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

async function fetchWithTimeout(
  url: string,
  init: RequestInit = {},
  timeoutMs = 15_000
): Promise<Response> {
  const signal =
    typeof AbortSignal !== 'undefined' && typeof AbortSignal.timeout === 'function'
      ? AbortSignal.timeout(timeoutMs)
      : init.signal;
  return fetch(url, { ...init, signal });
}

export async function checkBackendHealth(): Promise<BackendHealth | null> {
  try {
    const res = await fetchWithTimeout(`${getApiBaseUrl()}/api/health`, {}, 8_000);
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
  const res = await fetchWithTimeout(
    `${getApiBaseUrl()}/api/analyze`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    },
    30_000
  );

  const data = await parseJsonStrict(res);
  if (!res.ok) {
    throw new Error(
      typeof data.error === 'string'
        ? data.error
        : `Backend analysis failed (HTTP ${res.status}).`
    );
  }

  if (typeof data.is_valid_civic_issue !== 'boolean') {
    throw new Error('Unexpected response from CivicLens backend. Please verify your Backend Server URL.');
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

  const res = await fetchWithTimeout(
    `${getApiBaseUrl()}/api/complaints?${search.toString()}`,
    { headers: buildIdentityHeaders() },
    15_000
  );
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
    throw new Error('Unexpected response from MedScan service.');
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
    throw new Error('Unexpected response from SafeGuard 112 service.');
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
    throw new Error('Unexpected response from Product Scanner service.');
  }

  return data as unknown as ProductScanResult;
}

export async function fetchPublicMapIssues(params?: {
  category?: string;
  severity?: string;
}): Promise<PublicMapIssue[]> {
  const search = new URLSearchParams();
  if (params?.category && params.category !== 'All') search.set('category', params.category);
  if (params?.severity && params.severity !== 'All') search.set('severity', params.severity);
  const res = await fetch(`${getApiBaseUrl()}/api/map/issues?${search.toString()}`);
  const data = await parseJsonStrict(res);
  if (!res.ok) {
    throw new Error(typeof data.error === 'string' ? data.error : 'Failed to load map issues.');
  }
  return (data.items as PublicMapIssue[]) || [];
}

export async function analyzeFoodFssaiViaBackend(params: {
  imageBase64?: string;
  mimeType?: string;
  barcode?: string;
  language: string;
}): Promise<FoodFssaiAnalysisResult> {
  const res = await fetch(`${getApiBaseUrl()}/api/analyze-food`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
  const data = await parseJsonStrict(res);
  if (!res.ok) {
    throw new Error(
      typeof data.error === 'string'
        ? data.error
        : `Food & FSSAI check failed (HTTP ${res.status}).`
    );
  }
  if (typeof data.is_valid_food !== 'boolean') {
    throw new Error('Unexpected response from Food & FSSAI service.');
  }
  return data as unknown as FoodFssaiAnalysisResult;
}

export async function broadcastEmergencyAlert(params: {
  reporterName: string;
  title: string;
  category: string;
  description: string;
  severity: string;
  latitude: number;
  longitude: number;
  address: string;
  ward: string;
  city: string;
  state: string;
  imageBase64: string;
}): Promise<{ id: string; status: string; created_at: string }> {
  const res = await fetch(`${getApiBaseUrl()}/api/emergencies`, {
    method: 'POST',
    headers: buildIdentityHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify(params),
  });
  const data = await parseJsonStrict(res);
  if (!res.ok) {
    throw new Error(
      typeof data.error === 'string' ? data.error : 'Failed to broadcast emergency alert.'
    );
  }
  return data as { id: string; status: string; created_at: string };
}

export async function fetchActiveEmergencies(): Promise<EmergencyAlertItem[]> {
  const res = await fetch(`${getApiBaseUrl()}/api/emergencies/active`, {
    headers: buildIdentityHeaders(),
  });
  if (!res.ok) return [];
  const data = await parseJsonStrict(res);
  return (data.items as EmergencyAlertItem[]) || [];
}

export async function respondToEmergency(
  alertId: string,
  params: {
    action: 'interested' | 'denied';
    responderName: string;
    latitude: number | null;
    longitude: number | null;
  }
): Promise<EmergencyAlertItem | null> {
  const res = await fetch(
    `${getApiBaseUrl()}/api/emergencies/${encodeURIComponent(alertId)}/respond`,
    {
      method: 'POST',
      headers: buildIdentityHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(params),
    }
  );
  const data = await parseJsonStrict(res);
  if (!res.ok) {
    throw new Error(typeof data.error === 'string' ? data.error : 'Failed to respond to alert.');
  }
  if (params.action === 'denied') return null;
  return data as unknown as EmergencyAlertItem;
}

export async function updateEmergencyLocation(
  alertId: string,
  latitude: number,
  longitude: number
): Promise<void> {
  await fetch(`${getApiBaseUrl()}/api/emergencies/${encodeURIComponent(alertId)}/location`, {
    method: 'PATCH',
    headers: buildIdentityHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify({ latitude, longitude }),
  });
}

export async function fetchLiveClimate(params: {
  latitude: number;
  longitude: number;
  city?: string;
  heatLimit?: number;
  coldLimit?: number;
  log?: boolean;
}): Promise<ClimateLiveSnapshot> {
  const search = new URLSearchParams({
    lat: String(params.latitude),
    lng: String(params.longitude),
    city: params.city || 'Local Area',
    heatLimit: String(params.heatLimit ?? 40),
    coldLimit: String(params.coldLimit ?? 8),
    log: params.log === false ? '0' : '1',
  });
  const res = await fetch(`${getApiBaseUrl()}/api/climate/live?${search.toString()}`, {
    headers: buildIdentityHeaders(),
  });
  const data = await parseJsonStrict(res);
  if (!res.ok) {
    throw new Error(
      typeof data.error === 'string' ? data.error : `Climate check failed (HTTP ${res.status}).`
    );
  }
  return data as unknown as ClimateLiveSnapshot;
}

export async function fetchClimateLogs(): Promise<ClimateLogEntry[]> {
  const res = await fetch(`${getApiBaseUrl()}/api/climate/logs`, {
    headers: buildIdentityHeaders(),
  });
  if (!res.ok) return [];
  const data = await parseJsonStrict(res);
  return (data.items as ClimateLogEntry[]) || [];
}

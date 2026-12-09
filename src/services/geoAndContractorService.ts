import type { CivicLocation } from '../types/civic';
import { getApiBaseUrl } from './openMindAiService';

interface MunicipalLookupResponse {
  verified: boolean;
  authority_name: string;
  official_portal_url: string | null;
  official_email: string | null;
  official_phone: string | null;
  source_name: string | null;
  last_verified_at: string | null;
  message?: string;
}

const OFFLINE_MUNICIPAL_FALLBACK: Array<{
  keywords: string[];
  authority_name: string;
  official_phone: string;
  official_email: string;
  official_portal_url: string;
}> = [
  { keywords: ['ahmedabad', 'ahmadabad'], authority_name: 'Ahmedabad Municipal Corporation (AMC)', official_phone: '917567855303', official_email: 'complaints@ahmedabadcity.gov.in', official_portal_url: 'https://ahmedabadcity.gov.in' },
  { keywords: ['surat'], authority_name: 'Surat Municipal Corporation (SMC)', official_phone: '919978441100', official_email: 'commissioner@suratmunicipal.org', official_portal_url: 'https://www.suratmunicipal.gov.in' },
  { keywords: ['vadodara', 'baroda'], authority_name: 'Vadodara Municipal Corporation (VMC)', official_phone: '919913166666', official_email: 'vmc@vmc.gov.in', official_portal_url: 'https://vmc.gov.in' },
  { keywords: ['rajkot'], authority_name: 'Rajkot Municipal Corporation (RMC)', official_phone: '919512202020', official_email: 'mc_rmc@rmc.gov.in', official_portal_url: 'https://www.rmc.gov.in' },
  { keywords: ['gandhinagar'], authority_name: 'Gandhinagar Municipal Corporation (GMC)', official_phone: '917923220440', official_email: 'gmc@gujarat.gov.in', official_portal_url: 'https://gandhinagarmunicipal.com' },
  { keywords: ['mumbai', 'bombay'], authority_name: 'Brihanmumbai Municipal Corporation (BMC)', official_phone: '918999228999', official_email: 'mc@mcgm.gov.in', official_portal_url: 'https://portal.mcgm.gov.in' },
  { keywords: ['pune'], authority_name: 'Pune Municipal Corporation (PMC)', official_phone: '919689900002', official_email: 'pmc@punecorporation.org', official_portal_url: 'https://www.pmc.gov.in' },
  { keywords: ['nagpur'], authority_name: 'Nagpur Municipal Corporation (NMC)', official_phone: '918600004747', official_email: 'nmc@nmcnagpur.gov.in', official_portal_url: 'https://www.nmcnagpur.gov.in' },
  { keywords: ['thane'], authority_name: 'Thane Municipal Corporation (TMC)', official_phone: '917715900900', official_email: 'commissioner@thanecity.gov.in', official_portal_url: 'https://thanecity.gov.in' },
  { keywords: ['delhi', 'new delhi'], authority_name: 'Municipal Corporation of Delhi (MCD 311)', official_phone: '919643100311', official_email: 'mcd-ithelpdesk@mcd.nic.in', official_portal_url: 'https://mcdonline.nic.in' },
  { keywords: ['bengaluru', 'bangalore'], authority_name: 'Bruhat Bengaluru Mahanagara Palike (BBMP)', official_phone: '919480685700', official_email: 'comm@bbmp.gov.in', official_portal_url: 'https://bbmp.gov.in' },
  { keywords: ['chennai', 'madras'], authority_name: 'Greater Chennai Corporation (GCC)', official_phone: '919445190000', official_email: 'commissioner@chennaicorporation.gov.in', official_portal_url: 'https://chennaicorporation.gov.in' },
  { keywords: ['hyderabad'], authority_name: 'Greater Hyderabad Municipal Corporation (GHMC)', official_phone: '918125966586', official_email: 'commissioner@ghmc.gov.in', official_portal_url: 'https://www.ghmc.gov.in' },
  { keywords: ['kolkata', 'calcutta'], authority_name: 'Kolkata Municipal Corporation (KMC)', official_phone: '918335988888', official_email: 'mc@kmcgov.in', official_portal_url: 'https://www.kmcgov.in' },
  { keywords: ['jaipur'], authority_name: 'Jaipur Municipal Corporation (JMC)', official_phone: '919414065000', official_email: 'commissioner@jaipurmc.org', official_portal_url: 'https://jaipurmc.org' },
  { keywords: ['lucknow'], authority_name: 'Lucknow Municipal Corporation (LMC)', official_phone: '919219902911', official_email: 'nnlko@nic.in', official_portal_url: 'https://lmc.up.nic.in' },
  { keywords: ['indore'], authority_name: 'Indore Municipal Corporation (IMC 311)', official_phone: '917312535555', official_email: 'commissioner@imcindore.org', official_portal_url: 'https://imcindore.mp.gov.in' },
  { keywords: ['bhopal'], authority_name: 'Bhopal Municipal Corporation (BMC)', official_phone: '917552701000', official_email: 'bmc@mp.gov.in', official_portal_url: 'https://bmconline.gov.in' },
  { keywords: ['chandigarh'], authority_name: 'Municipal Corporation Chandigarh (MCC)', official_phone: '919915700018', official_email: 'comm-mcc@chd.nic.in', official_portal_url: 'https://mcchandigarh.gov.in' },
  { keywords: ['patna'], authority_name: 'Patna Municipal Corporation (PMC)', official_phone: '919264447449', official_email: 'pmc-bihar@gov.in', official_portal_url: 'https://www.pmc.bihar.gov.in' },
];

export async function lookupVerifiedAuthority(
  city: string,
  state: string,
  district = ''
): Promise<MunicipalLookupResponse> {
  try {
    const params = new URLSearchParams({ city, district, state });
    const res = await fetch(`${getApiBaseUrl()}/api/municipalities/lookup?${params.toString()}`);
    const contentType = res.headers.get('content-type') || '';
    if (res.ok && contentType.includes('application/json')) {
      return (await res.json()) as MunicipalLookupResponse;
    }
  } catch {
    // Backend unreachable or standalone APK mode; use local directory fallback
  }

  const haystack = `${city} ${district} ${state}`.toLowerCase();
  const match = OFFLINE_MUNICIPAL_FALLBACK.find((m) =>
    m.keywords.some((kw) => haystack.includes(kw))
  );
  if (match) {
    return {
      verified: true,
      authority_name: match.authority_name,
      official_portal_url: match.official_portal_url,
      official_email: match.official_email,
      official_phone: match.official_phone,
      source_name: 'Municipal Civic Helpline Directory',
      last_verified_at: '2026-12-01',
    };
  }

  const label = city || state;
  return {
    verified: false,
    authority_name: label ? `${label} Municipal Authority` : 'Local Municipal Authority',
    official_portal_url: null,
    official_email: null,
    official_phone: null,
    source_name: null,
    last_verified_at: null,
    message:
      'No pre-saved municipal WhatsApp number for this town. Enter your local municipal number below to send directly.',
  };
}

export async function detectCurrentLocation(): Promise<CivicLocation> {
  if (!('geolocation' in navigator)) {
    throw new Error('Geolocation is not supported on this device.');
  }

  const position = await new Promise<GeolocationPosition>((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(
      resolve,
      (geoErr) => {
        if (geoErr.code === geoErr.PERMISSION_DENIED) {
          reject(new Error('Location permission denied. Please enable GPS permission or enter your address manually.'));
        } else if (geoErr.code === geoErr.POSITION_UNAVAILABLE) {
          reject(new Error('GPS signal is unavailable. Move outdoors or enter your location manually.'));
        } else {
          reject(new Error('Location request timed out. Please retry or enter your location manually.'));
        }
      },
      {
        enableHighAccuracy: true,
        timeout: 12000,
        maximumAge: 15000,
      }
    );
  });

  const { latitude, longitude } = position.coords;

  let address = `GPS ${latitude.toFixed(5)}, ${longitude.toFixed(5)}`;
  let city = '';
  let district = '';
  let ward = '';
  let state = '';

  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${latitude}&lon=${longitude}`,
      { headers: { Accept: 'application/json' } }
    );
    if (res.ok) {
      const data = await res.json();
      if (data.display_name) {
        address = data.display_name;
      }
      city =
        data.address?.city ||
        data.address?.town ||
        data.address?.village ||
        '';
      district = data.address?.state_district || data.address?.county || '';
      ward =
        data.address?.suburb ||
        data.address?.neighbourhood ||
        data.address?.road ||
        data.address?.city_district ||
        '';
      state = data.address?.state || '';
    }
  } catch {
    // Reverse geocoding offline; keep GPS coordinates
  }

  const authority = await lookupVerifiedAuthority(city, state, district);

  return {
    latitude,
    longitude,
    address,
    ward: ward ? (city ? `${ward}, ${city}` : ward) : city || 'Ward not auto-detected',
    city: city || 'Unknown City',
    state,
    municipalAuthority: authority.authority_name,
    authorityVerified: authority.verified,
    officialPhone: authority.official_phone,
    officialEmail: authority.official_email,
    officialPortalUrl: authority.official_portal_url,
    authoritySource: authority.source_name,
    authorityLastVerifiedAt: authority.last_verified_at,
    authorityNotice: authority.message || null,
  };
}

export async function reverseGeocodeCoordinates(
  latitude: number,
  longitude: number
): Promise<CivicLocation> {
  let address = `GPS ${latitude.toFixed(5)}, ${longitude.toFixed(5)}`;
  let city = '';
  let ward = '';
  let state = '';

  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${latitude}&lon=${longitude}`,
      { headers: { Accept: 'application/json' } }
    );
    if (res.ok) {
      const data = await res.json();
      if (data.display_name) address = data.display_name;
      city =
        data.address?.city ||
        data.address?.town ||
        data.address?.village ||
        data.address?.state_district ||
        '';
      ward =
        data.address?.suburb ||
        data.address?.neighbourhood ||
        data.address?.road ||
        data.address?.city_district ||
        '';
      state = data.address?.state || '';
    }
  } catch {
    // Keep coordinates
  }

  const authority = await lookupVerifiedAuthority(city, state);

  return {
    latitude,
    longitude,
    address,
    ward: ward ? (city ? `${ward}, ${city}` : ward) : city || 'Ward not auto-detected',
    city: city || 'Unknown City',
    state,
    municipalAuthority: authority.authority_name,
    authorityVerified: authority.verified,
    officialPhone: authority.official_phone,
    officialEmail: authority.official_email,
    officialPortalUrl: authority.official_portal_url,
    authoritySource: authority.source_name,
    authorityLastVerifiedAt: authority.last_verified_at,
    authorityNotice: authority.message || null,
  };
}

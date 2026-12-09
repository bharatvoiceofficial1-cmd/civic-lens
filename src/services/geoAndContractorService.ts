import type { CivicLocation } from '../types/civic';

const API_BASE = import.meta.env.VITE_API_BASE_URL || '';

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

export async function lookupVerifiedAuthority(
  city: string,
  state: string
): Promise<MunicipalLookupResponse> {
  try {
    const params = new URLSearchParams({ city, state });
    const res = await fetch(`${API_BASE}/api/municipalities/lookup?${params.toString()}`);
    if (res.ok) {
      return (await res.json()) as MunicipalLookupResponse;
    }
  } catch {
    // Backend unreachable or offline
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
      'Verified official municipal contact details are unavailable. You can still enter a verified department contact manually before sharing.',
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
    // Reverse geocoding offline; keep GPS coordinates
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

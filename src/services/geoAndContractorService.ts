import type { CivicLocation, RoadContractorRecord } from '../types/civic';

interface MunicipalZone {
  city: string;
  ward: string;
  municipalCorporation: string;
  municipalWhatsapp: string;
  defaultAddress: string;
  latitude: number;
  longitude: number;
  roadRecord: RoadContractorRecord | null;
}

export const PRESET_ZONES: Record<string, MunicipalZone> = {
  ahmedabad_navrangpura: {
    city: 'Ahmedabad',
    ward: 'Navrangpura Ward 14',
    municipalCorporation: 'Ahmedabad Municipal Corporation (AMC)',
    municipalWhatsapp: '919900011223',
    defaultAddress: "Near St. Xavier's Cross Road, Navrangpura, Ahmedabad",
    latitude: 23.0365,
    longitude: 72.5611,
    roadRecord: {
      roadName: 'St. Xavier’s College Road',
      roadBuiltDate: '2024-04-18',
      warrantyYears: 5,
      contractorName: 'Vardhman InfraBuild Pvt. Ltd.',
      contractorPhone: '+91 98250 44120',
      tenderId: 'AMC/PWD/2024/W14-882',
    },
  },
  bengaluru_indiranagar: {
    city: 'Bengaluru',
    ward: 'Ward 80 — Hoysala Nagar (Indiranagar)',
    municipalCorporation: 'Bruhat Bengaluru Mahanagara Palike (BBMP)',
    municipalWhatsapp: '919480685700',
    defaultAddress: '100 Feet Road, Indiranagar, Bengaluru',
    latitude: 12.9784,
    longitude: 77.6408,
    roadRecord: {
      roadName: '100 Feet Road Main Corridor',
      roadBuiltDate: '2023-11-05',
      warrantyYears: 3,
      contractorName: 'Deccan Civic Works LLP',
      contractorPhone: '+91 98451 77310',
      tenderId: 'BBMP/EE-EAST/2023/419',
    },
  },
  mumbai_bandra: {
    city: 'Mumbai',
    ward: 'H/West Ward (Bandra West)',
    municipalCorporation: 'Brihanmumbai Municipal Corporation (BMC)',
    municipalWhatsapp: '919920778899',
    defaultAddress: 'Hill Road, Bandra West, Mumbai',
    latitude: 19.0544,
    longitude: 72.8322,
    roadRecord: null,
  },
};

function findVerifiedRegistryMatch(lat: number, lng: number, cityHint: string): MunicipalZone | null {
  const hint = cityHint.trim().toLowerCase();
  for (const zone of Object.values(PRESET_ZONES)) {
    const distanceDeg = Math.hypot(lat - zone.latitude, lng - zone.longitude);
    const sameCity = hint && zone.city.toLowerCase() === hint;
    // Only match if actually within ~2.2km of the registered street/ward
    if (distanceDeg < 0.02 || (sameCity && distanceDeg < 0.05)) {
      return zone;
    }
  }
  return null;
}

export async function detectCurrentLocation(): Promise<CivicLocation> {
  if (!('geolocation' in navigator)) {
    throw new Error('Geolocation is not supported on this device.');
  }

  const position = await new Promise<GeolocationPosition>((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(resolve, reject, {
      enableHighAccuracy: true,
      timeout: 10000,
      maximumAge: 30000,
    });
  });

  const { latitude, longitude } = position.coords;

  let address = `GPS ${latitude.toFixed(5)}, ${longitude.toFixed(5)}`;
  let city = '';
  let ward = 'Local Ward';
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
        data.address?.county ||
        '';
      ward =
        data.address?.suburb ||
        data.address?.neighbourhood ||
        data.address?.road ||
        data.address?.city_district ||
        ward;
      state = data.address?.state || '';
    }
  } catch {
    // Reverse geocoding offline; keep GPS coordinates
  }

  const verifiedMatch = findVerifiedRegistryMatch(latitude, longitude, city);
  if (verifiedMatch) {
    return {
      latitude,
      longitude,
      address,
      ward: city ? `${ward}, ${city}` : verifiedMatch.ward,
      city: city || verifiedMatch.city,
      municipalCorporation: verifiedMatch.municipalCorporation,
      municipalWhatsapp: verifiedMatch.municipalWhatsapp,
      roadRecord: verifiedMatch.roadRecord,
    };
  }

  // Honest fallback for live GPS outside the pilot registry: NEVER attach a wrong city's contractor!
  const derivedMunicipality = city
    ? `${city} Municipal Corporation`
    : state
    ? `${state} Local Municipal Authority`
    : 'Local Municipal Corporation / Panchayat';

  return {
    latitude,
    longitude,
    address,
    ward: city ? `${ward}, ${city}` : ward,
    city: city || 'Detected Location',
    municipalCorporation: derivedMunicipality,
    municipalWhatsapp: '',
    roadRecord: null,
  };
}

export function locationFromPreset(key: keyof typeof PRESET_ZONES): CivicLocation {
  const z = PRESET_ZONES[key];
  return {
    latitude: z.latitude,
    longitude: z.longitude,
    address: z.defaultAddress,
    ward: z.ward,
    city: z.city,
    municipalCorporation: z.municipalCorporation,
    municipalWhatsapp: z.municipalWhatsapp,
    roadRecord: z.roadRecord,
  };
}

export function isWithinWarranty(record: RoadContractorRecord | null): boolean {
  if (!record) return false;
  const built = new Date(record.roadBuiltDate);
  if (Number.isNaN(built.getTime())) return false;
  const expiry = new Date(built);
  expiry.setFullYear(expiry.getFullYear() + record.warrantyYears);
  return expiry.getTime() > Date.now();
}

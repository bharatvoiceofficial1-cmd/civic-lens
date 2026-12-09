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

interface CityMunicipalityContact {
  keywords: string[];
  municipalCorporation: string;
  municipalWhatsapp: string;
}

/**
 * Directory of Indian Municipal Corporation civic grievance / WhatsApp support numbers.
 * Matched automatically from live GPS reverse-geocoded city/district/state.
 */
const MUNICIPAL_DIRECTORY: CityMunicipalityContact[] = [
  {
    keywords: ['ahmedabad', 'ahmadabad'],
    municipalCorporation: 'Ahmedabad Municipal Corporation (AMC)',
    municipalWhatsapp: '917567855303',
  },
  {
    keywords: ['surat'],
    municipalCorporation: 'Surat Municipal Corporation (SMC)',
    municipalWhatsapp: '919978441100',
  },
  {
    keywords: ['vadodara', 'baroda'],
    municipalCorporation: 'Vadodara Municipal Corporation (VMC)',
    municipalWhatsapp: '919913166666',
  },
  {
    keywords: ['rajkot'],
    municipalCorporation: 'Rajkot Municipal Corporation (RMC)',
    municipalWhatsapp: '919512202020',
  },
  {
    keywords: ['gandhinagar'],
    municipalCorporation: 'Gandhinagar Municipal Corporation (GMC)',
    municipalWhatsapp: '917923220440',
  },
  {
    keywords: ['mumbai', 'bombay'],
    municipalCorporation: 'Brihanmumbai Municipal Corporation (BMC)',
    municipalWhatsapp: '918999228999',
  },
  {
    keywords: ['pune'],
    municipalCorporation: 'Pune Municipal Corporation (PMC)',
    municipalWhatsapp: '919689900002',
  },
  {
    keywords: ['nagpur'],
    municipalCorporation: 'Nagpur Municipal Corporation (NMC)',
    municipalWhatsapp: '918600004747',
  },
  {
    keywords: ['thane'],
    municipalCorporation: 'Thane Municipal Corporation (TMC)',
    municipalWhatsapp: '917715900900',
  },
  {
    keywords: ['delhi', 'new delhi'],
    municipalCorporation: 'Municipal Corporation of Delhi (MCD 311)',
    municipalWhatsapp: '919643100311',
  },
  {
    keywords: ['bengaluru', 'bangalore'],
    municipalCorporation: 'Bruhat Bengaluru Mahanagara Palike (BBMP)',
    municipalWhatsapp: '919480685700',
  },
  {
    keywords: ['chennai', 'madras'],
    municipalCorporation: 'Greater Chennai Corporation (GCC)',
    municipalWhatsapp: '919445190000',
  },
  {
    keywords: ['hyderabad'],
    municipalCorporation: 'Greater Hyderabad Municipal Corporation (GHMC)',
    municipalWhatsapp: '918125966586',
  },
  {
    keywords: ['kolkata', 'calcutta'],
    municipalCorporation: 'Kolkata Municipal Corporation (KMC)',
    municipalWhatsapp: '918335988888',
  },
  {
    keywords: ['jaipur'],
    municipalCorporation: 'Jaipur Municipal Corporation (JMC)',
    municipalWhatsapp: '919414065000',
  },
  {
    keywords: ['lucknow'],
    municipalCorporation: 'Lucknow Municipal Corporation (LMC)',
    municipalWhatsapp: '919219902911',
  },
  {
    keywords: ['indore'],
    municipalCorporation: 'Indore Municipal Corporation (IMC 311)',
    municipalWhatsapp: '917312535555',
  },
  {
    keywords: ['bhopal'],
    municipalCorporation: 'Bhopal Municipal Corporation (BMC)',
    municipalWhatsapp: '917552701000',
  },
  {
    keywords: ['chandigarh'],
    municipalCorporation: 'Municipal Corporation Chandigarh (MCC)',
    municipalWhatsapp: '919915700018',
  },
  {
    keywords: ['patna'],
    municipalCorporation: 'Patna Municipal Corporation (PMC)',
    municipalWhatsapp: '919264447449',
  },
];

function lookupMunicipalityByArea(
  city: string,
  district: string,
  state: string
): { municipalCorporation: string; municipalWhatsapp: string } {
  const haystack = `${city} ${district} ${state}`.toLowerCase();
  for (const entry of MUNICIPAL_DIRECTORY) {
    if (entry.keywords.some((kw) => haystack.includes(kw))) {
      return {
        municipalCorporation: entry.municipalCorporation,
        municipalWhatsapp: entry.municipalWhatsapp,
      };
    }
  }

  const label = city || district || state;
  return {
    municipalCorporation: label
      ? `${label} Municipal Corporation`
      : 'Local Municipal Corporation',
    // National Civic / Citizen Grievance Support fallback if local city is not in directory
    municipalWhatsapp: '919013151515',
  };
}

export const PRESET_ZONES: Record<string, MunicipalZone> = {
  ahmedabad_navrangpura: {
    city: 'Ahmedabad',
    ward: 'Navrangpura Ward 14',
    municipalCorporation: 'Ahmedabad Municipal Corporation (AMC)',
    municipalWhatsapp: '917567855303',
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
    ward: 'Ward 80, Hoysala Nagar (Indiranagar)',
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
    municipalWhatsapp: '918999228999',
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
  let district = '';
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
        '';
      district = data.address?.state_district || data.address?.county || '';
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

  const municipalInfo = lookupMunicipalityByArea(city, district, state);

  return {
    latitude,
    longitude,
    address,
    ward: city ? `${ward}, ${city}` : district ? `${ward}, ${district}` : ward,
    city: city || district || 'Detected Location',
    municipalCorporation: municipalInfo.municipalCorporation,
    municipalWhatsapp: municipalInfo.municipalWhatsapp,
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

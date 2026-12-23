export type PluginCategory = 'civic' | 'health' | 'safety' | 'data' | 'custom';

export interface CivicPlugin {
  id: string;
  name: string;
  vendor: string;
  description: string;
  category: PluginCategory;
  version: string;
  enabled: boolean;
  builtIn: boolean;
  endpointUrl?: string;
  docsUrl?: string;
  createdAt: string;
}

const PLUGINS_STORAGE_KEY = 'civiclens_plugins_registry_v1';

export const BUILTIN_PLUGINS: CivicPlugin[] = [
  {
    id: 'builtin-cpgrams',
    name: 'CPGRAMS Portal Bridge',
    vendor: 'Bharat Voice Core',
    description: 'Auto-links unmatched municipal locations directly to the national pgportal.gov.in grievance desk.',
    category: 'civic',
    version: '1.2.0',
    enabled: true,
    builtIn: true,
    docsUrl: 'https://pgportal.gov.in',
    createdAt: '2026-12-01',
  },
  {
    id: 'builtin-whatsapp',
    name: 'WhatsApp Grievance Dispatch',
    vendor: 'Bharat Voice Core',
    description: 'Formats verified complaint drafts and 112 alerts for one-tap WhatsApp sharing with local authorities.',
    category: 'civic',
    version: '2.0.0',
    enabled: true,
    builtIn: true,
    createdAt: '2026-12-01',
  },
  {
    id: 'builtin-overpass',
    name: 'OSM Pharmacy Finder',
    vendor: 'OpenStreetMap',
    description: 'Queries live OpenStreetMap Overpass data to locate pharmacies within 4 km of your saved ward.',
    category: 'health',
    version: '1.1.0',
    enabled: true,
    builtIn: true,
    docsUrl: 'https://www.openstreetmap.org',
    createdAt: '2026-12-01',
  },
  {
    id: 'builtin-openfoodfacts',
    name: 'OpenFoodFacts & ISBN Lookup',
    vendor: 'Open Catalog',
    description: 'Enriches barcode scans with ingredients, allergens, and book metadata before AI analysis.',
    category: 'data',
    version: '1.0.4',
    enabled: true,
    builtIn: true,
    docsUrl: 'https://world.openfoodfacts.org',
    createdAt: '2026-12-01',
  },
  {
    id: 'builtin-climate',
    name: 'Climate & School Ground Alerts',
    vendor: 'Open-Meteo',
    description: 'Tracks real-time heat, cold wave, and US AQI thresholds with vibration safety warnings.',
    category: 'safety',
    version: '1.3.0',
    enabled: true,
    builtIn: true,
    docsUrl: 'https://open-meteo.com',
    createdAt: '2026-12-01',
  },
  {
    id: 'builtin-privacy-pins',
    name: 'Residential Privacy Pin Rounder',
    vendor: 'Bharat Voice Core',
    description: 'Rounds public map coordinates to ~110m precision to protect citizen home addresses.',
    category: 'safety',
    version: '2.0.0',
    enabled: true,
    builtIn: true,
    createdAt: '2026-12-01',
  },
];

export function isSafePluginUrl(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:') return true;
    if (
      parsed.protocol === 'http:' &&
      (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1')
    ) {
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

export function loadPlugins(): CivicPlugin[] {
  try {
    const raw = localStorage.getItem(PLUGINS_STORAGE_KEY);
    if (!raw) return BUILTIN_PLUGINS;
    const saved = JSON.parse(raw) as CivicPlugin[];
    if (!Array.isArray(saved)) return BUILTIN_PLUGINS;

    const savedById = new Map(saved.map((p) => [p.id, p]));
    const mergedBuiltIns = BUILTIN_PLUGINS.map((bp) => {
      const existing = savedById.get(bp.id);
      return existing ? { ...bp, enabled: Boolean(existing.enabled) } : bp;
    });
    const customPlugins = saved.filter(
      (p) =>
        !p.builtIn &&
        typeof p.id === 'string' &&
        typeof p.name === 'string' &&
        (!p.endpointUrl || isSafePluginUrl(p.endpointUrl))
    );
    return [...mergedBuiltIns, ...customPlugins];
  } catch {
    return BUILTIN_PLUGINS;
  }
}

export function savePlugins(plugins: CivicPlugin[]): void {
  try {
    localStorage.setItem(PLUGINS_STORAGE_KEY, JSON.stringify(plugins));
  } catch {
    // Ignore storage quota errors
  }
}

export function addCustomPlugin(input: {
  name: string;
  vendor?: string;
  description: string;
  category: PluginCategory;
  endpointUrl?: string;
}): { ok: true; plugins: CivicPlugin[]; plugin: CivicPlugin } | { ok: false; error: string } {
  const name = input.name.trim().slice(0, 60);
  const description = input.description.trim().slice(0, 220);
  const endpointUrl = (input.endpointUrl || '').trim();

  if (!name) return { ok: false, error: 'Plugin name is required.' };
  if (!description) return { ok: false, error: 'Short description is required.' };
  if (endpointUrl && !isSafePluginUrl(endpointUrl)) {
    return {
      ok: false,
      error: 'Plugin URL must use https:// (or http://localhost for local testing).',
    };
  }

  const plugin: CivicPlugin = {
    id: `custom-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    name,
    vendor: (input.vendor || 'Custom Extension').trim().slice(0, 48),
    description,
    category: input.category,
    version: '1.0.0',
    enabled: true,
    builtIn: false,
    endpointUrl: endpointUrl || undefined,
    createdAt: new Date().toISOString().slice(0, 10),
  };

  const next = [...loadPlugins(), plugin];
  savePlugins(next);
  return { ok: true, plugins: next, plugin };
}

export function togglePluginById(id: string): CivicPlugin[] {
  const next = loadPlugins().map((p) => (p.id === id ? { ...p, enabled: !p.enabled } : p));
  savePlugins(next);
  return next;
}

export function removeCustomPlugin(id: string): CivicPlugin[] {
  const next = loadPlugins().filter((p) => p.builtIn || p.id !== id);
  savePlugins(next);
  return next;
}

export function exportPluginsJson(plugins: CivicPlugin[]): string {
  const customOnly = plugins.filter((p) => !p.builtIn);
  return JSON.stringify(
    {
      schema: 'civiclens-plugins-v1',
      exportedAt: new Date().toISOString(),
      plugins: customOnly,
    },
    null,
    2
  );
}

export function importPluginsJson(
  rawJson: string
): { ok: true; added: number; plugins: CivicPlugin[] } | { ok: false; error: string } {
  try {
    const parsed = JSON.parse(rawJson) as { plugins?: unknown[] };
    const list = Array.isArray(parsed) ? parsed : parsed.plugins;
    if (!Array.isArray(list)) {
      return { ok: false, error: 'Invalid JSON format. Expected a plugins array.' };
    }
    let added = 0;
    let current = loadPlugins();
    for (const item of list) {
      if (!item || typeof item !== 'object') continue;
      const obj = item as Record<string, unknown>;
      const name = typeof obj.name === 'string' ? obj.name.trim() : '';
      const desc = typeof obj.description === 'string' ? obj.description.trim() : '';
      const url = typeof obj.endpointUrl === 'string' ? obj.endpointUrl.trim() : '';
      if (!name || !desc) continue;
      if (url && !isSafePluginUrl(url)) continue;
      const res = addCustomPlugin({
        name,
        vendor: typeof obj.vendor === 'string' ? obj.vendor : 'Imported Plugin',
        description: desc,
        category:
          obj.category === 'civic' ||
          obj.category === 'health' ||
          obj.category === 'safety' ||
          obj.category === 'data'
            ? obj.category
            : 'custom',
        endpointUrl: url || undefined,
      });
      if (res.ok) {
        current = res.plugins;
        added += 1;
      }
    }
    if (added === 0) return { ok: false, error: 'No valid plugins found in JSON.' };
    return { ok: true, added, plugins: current };
  } catch {
    return { ok: false, error: 'Could not parse plugin JSON file.' };
  }
}

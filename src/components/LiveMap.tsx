import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
  Filter,
  Loader2,
  MapPin,
  Navigation,
  RefreshCw,
} from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  fetchPublicMapIssues,
  SUPPORTED_CATEGORIES,
} from '../services/openMindAiService';
import type { CivicLocation, PublicMapIssue } from '../types/civic';

interface LiveMapProps {
  savedLocation: CivicLocation | null;
  onReportAtPin: (lat: number, lng: number) => void;
}

const SEVERITY_COLORS: Record<string, string> = {
  Critical: '#dc2626',
  High: '#d97706',
  Medium: '#2563eb',
  Low: '#6f9a2a',
};

export function LiveMap({ savedLocation, onReportAtPin }: LiveMapProps) {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);
  const pinLayerRef = useRef<L.LayerGroup | null>(null);

  const [issues, setIssues] = useState<PublicMapIssue[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [severityFilter, setSeverityFilter] = useState<string>('All');
  const [selectedIssue, setSelectedIssue] = useState<PublicMapIssue | null>(null);
  const [pinnedCoords, setPinnedCoords] = useState<{ lat: number; lng: number } | null>(null);

  const loadIssues = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const items = await fetchPublicMapIssues({
        category: categoryFilter,
        severity: severityFilter,
      });
      setIssues(items);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load map issues.');
    } finally {
      setLoading(false);
    }
  }, [categoryFilter, severityFilter]);

  useEffect(() => {
    let active = true;
    void fetchPublicMapIssues({
      category: categoryFilter,
      severity: severityFilter,
    })
      .then((items) => {
        if (!active) return;
        setIssues(items);
        setError(null);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Could not load map issues.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [categoryFilter, severityFilter]);

  useEffect(() => {
    if (!mapContainerRef.current || mapInstanceRef.current) return;

    const initialLat = savedLocation?.latitude || 25.3176;
    const initialLng = savedLocation?.longitude || 82.9739;
    const initialZoom = savedLocation?.latitude ? 12 : 5;

    const map = L.map(mapContainerRef.current, {
      center: [initialLat, initialLng],
      zoom: initialZoom,
      zoomControl: true,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);

    const markersLayer = L.layerGroup().addTo(map);
    const pinLayer = L.layerGroup().addTo(map);

    map.on('click', (e: L.LeafletMouseEvent) => {
      const { lat, lng } = e.latlng;
      setPinnedCoords({ lat, lng });
      setSelectedIssue(null);
      pinLayer.clearLayers();
      L.circleMarker([lat, lng], {
        radius: 9,
        color: '#10150d',
        weight: 2.5,
        fillColor: '#84b83b',
        fillOpacity: 0.9,
      })
        .bindPopup('Selected spot — tap "Report Here" below')
        .addTo(pinLayer)
        .openPopup();
    });

    mapInstanceRef.current = map;
    markersLayerRef.current = markersLayer;
    pinLayerRef.current = pinLayer;

    return () => {
      map.remove();
      mapInstanceRef.current = null;
      markersLayerRef.current = null;
      pinLayerRef.current = null;
    };
  }, [savedLocation]);

  useEffect(() => {
    const layer = markersLayerRef.current;
    const map = mapInstanceRef.current;
    if (!layer || !map) return;

    layer.clearLayers();
    issues.forEach((issue) => {
      const color = SEVERITY_COLORS[issue.severity] || '#6f9a2a';
      const marker = L.circleMarker([issue.latitude, issue.longitude], {
        radius: 9,
        color: '#ffffff',
        weight: 2,
        fillColor: color,
        fillOpacity: 0.92,
      });
      marker.on('click', () => {
        setSelectedIssue(issue);
        setPinnedCoords(null);
      });
      marker.addTo(layer);
    });
  }, [issues]);

  const handleRecenter = () => {
    const map = mapInstanceRef.current;
    if (!map) return;
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          map.setView([pos.coords.latitude, pos.coords.longitude], 14);
        },
        () => {
          if (savedLocation?.latitude) {
            map.setView([savedLocation.latitude, savedLocation.longitude], 13);
          }
        }
      );
    } else if (savedLocation?.latitude) {
      map.setView([savedLocation.latitude, savedLocation.longitude], 13);
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-4">
      <section className="clay-card p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="font-mono text-xs font-bold uppercase tracking-wider text-[var(--cl-leaf-strong)]">
              OpenStreetMap · Privacy-Safe Civic Tracker
            </span>
            <h2 className="font-display text-xl font-bold text-[var(--cl-ink)]">
              Live Civic Issues Map
            </h2>
            <p className="mt-0.5 text-xs text-[var(--cl-ink-2)]">
              Tap any marker to inspect status, or tap anywhere on the map to report an issue at that spot.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleRecenter}
              className="clay-btn inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 px-3 py-1.5 text-xs font-bold"
            >
              <Navigation className="h-3.5 w-3.5 text-[var(--cl-leaf-strong)]" />
              My Area
            </button>
            <button
              type="button"
              onClick={loadIssues}
              className="clay-btn inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 px-3 py-1.5 text-xs font-bold"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
          </div>
        </div>

        {/* Filters */}
        <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          <div>
            <label className="mb-1 flex items-center gap-1 text-[11px] font-bold text-[var(--cl-ink-2)]">
              <Filter className="h-3 w-3" />
              Category
            </label>
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="neu-inset min-h-[40px] w-full px-3 text-xs font-semibold text-[var(--cl-ink)] outline-none"
            >
              <option value="All">All Categories ({issues.length})</option>
              {SUPPORTED_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-[11px] font-bold text-[var(--cl-ink-2)]">
              Severity
            </label>
            <select
              value={severityFilter}
              onChange={(e) => setSeverityFilter(e.target.value)}
              className="neu-inset min-h-[40px] w-full px-3 text-xs font-semibold text-[var(--cl-ink)] outline-none"
            >
              <option value="All">All Severities</option>
              <option value="Critical">Critical</option>
              <option value="High">High</option>
              <option value="Medium">Medium</option>
              <option value="Low">Low</option>
            </select>
          </div>
        </div>

        {error && (
          <div className="mt-3 rounded-xl border border-red-300 bg-red-50 p-3 text-xs font-semibold text-red-800">
            {error}
          </div>
        )}

        {/* Map Canvas */}
        <div className="relative mt-4 overflow-hidden rounded-2xl border border-[var(--cl-line)]">
          {loading && (
            <div className="absolute top-3 right-3 z-[400] inline-flex items-center gap-1.5 rounded-full bg-[var(--cl-card)] px-3 py-1 text-xs font-semibold text-[var(--cl-ink)] shadow">
              <Loader2 className="h-3.5 w-3.5 animate-spin text-[var(--cl-leaf-strong)]" />
              Loading pins...
            </div>
          )}
          <div ref={mapContainerRef} className="h-[360px] w-full sm:h-[420px]" />
        </div>

        {/* Legend */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--cl-ink-2)]">
          <div className="flex flex-wrap items-center gap-3">
            {Object.entries(SEVERITY_COLORS).map(([label, hex]) => (
              <span key={label} className="inline-flex items-center gap-1.5 font-medium">
                <span
                  className="h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: hex }}
                />
                {label}
              </span>
            ))}
          </div>
          <span>{issues.length} public issue(s) plotted</span>
        </div>
      </section>

      {/* Pinned Spot Action */}
      {pinnedCoords && (
        <section className="clay-card flex flex-wrap items-center justify-between gap-3 p-4">
          <div className="flex items-center gap-2.5">
            <MapPin className="h-5 w-5 text-[var(--cl-leaf-strong)]" />
            <div>
              <p className="text-sm font-bold text-[var(--cl-ink)]">
                Custom Map Pin Selected
              </p>
              <p className="font-mono text-xs text-[var(--cl-ink-2)]">
                {pinnedCoords.lat.toFixed(5)}, {pinnedCoords.lng.toFixed(5)}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onReportAtPin(pinnedCoords.lat, pinnedCoords.lng)}
            className="clay-btn-primary min-h-[40px] cursor-pointer px-4 py-2 text-xs font-bold"
          >
            Report Issue at This Pin
          </button>
        </section>
      )}

      {/* Selected Issue Details */}
      {selectedIssue && (
        <section className="clay-card space-y-2 p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-mono text-xs font-bold text-[var(--cl-leaf-strong)]">
              {selectedIssue.id} · {selectedIssue.issue_category}
            </span>
            <span className="rounded-full border border-[var(--cl-line)] bg-[var(--cl-soft)] px-2.5 py-0.5 text-xs font-bold text-[var(--cl-ink)]">
              {selectedIssue.status}
            </span>
          </div>
          <h3 className="font-display text-base font-bold text-[var(--cl-ink)]">
            {selectedIssue.issue_title}
          </h3>
          <p className="text-xs text-[var(--cl-ink-2)]">
            {selectedIssue.ward}
            {selectedIssue.city ? `, ${selectedIssue.city}` : ''} · Severity: {selectedIssue.severity}
          </p>
        </section>
      )}
    </div>
  );
}

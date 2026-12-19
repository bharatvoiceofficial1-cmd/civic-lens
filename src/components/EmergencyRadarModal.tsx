import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
  CheckCircle2,
  MapPin,
  Navigation,
  Siren,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import {
  respondToEmergency,
  updateEmergencyLocation,
} from '../services/openMindAiService';
import type { CivicLocation, EmergencyAlertItem } from '../types/civic';

interface EmergencyRadarModalProps {
  alerts: EmergencyAlertItem[];
  savedLocation: CivicLocation | null;
  citizenName: string;
  onRefresh: () => Promise<void>;
}

function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) ** 2;
  return Number((R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))).toFixed(1));
}

export function EmergencyRadarModal({
  alerts,
  savedLocation,
  citizenName,
  onRefresh,
}: EmergencyRadarModalProps) {
  const [selectedCase, setSelectedCase] = useState<EmergencyAlertItem | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [sharingGps, setSharingGps] = useState(false);
  const mapElRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);

  // Incoming alerts from OTHER phones that this phone hasn't accepted or denied yet
  const pendingIncoming = alerts.filter((a) => !a.is_mine && a.my_action === null);
  // Active cases this phone either created or joined via Interested
  const joinedOrMine = alerts.filter((a) => a.is_mine || a.my_action === 'interested');

  // Keep open case synchronized with live polling updates during render
  const activeCase = selectedCase
    ? (alerts.find((a) => a.id === selectedCase.id) ?? selectedCase)
    : null;
  const setActiveCase = setSelectedCase;

  // Render live mutual-location Leaflet map inside the case modal
  useEffect(() => {
    if (!activeCase || !mapElRef.current) return;
    if (mapRef.current) {
      mapRef.current.remove();
      mapRef.current = null;
    }

    const rLat = activeCase.latitude || savedLocation?.latitude || 25.3176;
    const rLng = activeCase.longitude || savedLocation?.longitude || 82.9739;

    const map = L.map(mapElRef.current, { center: [rLat, rLng], zoom: 6 });
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap',
      maxZoom: 19,
    }).addTo(map);

    const bounds: L.LatLngTuple[] = [];
    if (activeCase.latitude && activeCase.longitude) {
      bounds.push([activeCase.latitude, activeCase.longitude]);
      L.circleMarker([activeCase.latitude, activeCase.longitude], {
        radius: 10,
        color: '#ffffff',
        weight: 2.5,
        fillColor: '#dc2626',
        fillOpacity: 0.95,
      })
        .bindPopup(`Reporter: ${activeCase.reporter_name || 'Citizen'}`)
        .addTo(map)
        .openPopup();
    }

    (activeCase.responders || []).forEach((resp) => {
      if (typeof resp.latitude === 'number' && typeof resp.longitude === 'number' && resp.latitude !== 0) {
        bounds.push([resp.latitude, resp.longitude]);
        L.circleMarker([resp.latitude, resp.longitude], {
          radius: 9,
          color: '#ffffff',
          weight: 2,
          fillColor: '#16a34a',
          fillOpacity: 0.95,
        })
          .bindPopup(`Helper: ${resp.responder_name}`)
          .addTo(map);
      }
    });

    if (bounds.length > 1) {
      map.fitBounds(bounds, { padding: [36, 36], maxZoom: 14 });
    } else if (bounds.length === 1) {
      map.setView(bounds[0], 13);
    }

    mapRef.current = map;
    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, [activeCase, savedLocation]);

  const getCurrentCoords = (): Promise<{ lat: number | null; lng: number | null }> =>
    new Promise((resolve) => {
      if (!navigator.geolocation) {
        resolve({
          lat: savedLocation?.latitude || null,
          lng: savedLocation?.longitude || null,
        });
        return;
      }
      navigator.geolocation.getCurrentPosition(
        (pos) => resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
        () =>
          resolve({
            lat: savedLocation?.latitude || null,
            lng: savedLocation?.longitude || null,
          }),
        { timeout: 6000 }
      );
    });

  const handleRespond = async (alert: EmergencyAlertItem, action: 'interested' | 'denied') => {
    setBusyId(alert.id);
    try {
      const coords = action === 'interested' ? await getCurrentCoords() : { lat: null, lng: null };
      const detailed = await respondToEmergency(alert.id, {
        action,
        responderName: citizenName || 'CivicLens Responder',
        latitude: coords.lat,
        longitude: coords.lng,
      });
      await onRefresh();
      if (detailed) {
        setActiveCase(detailed);
      }
    } finally {
      setBusyId(null);
    }
  };

  const handleRefreshMyGps = async () => {
    if (!activeCase) return;
    setSharingGps(true);
    try {
      const coords = await getCurrentCoords();
      if (typeof coords.lat === 'number' && typeof coords.lng === 'number') {
        await updateEmergencyLocation(activeCase.id, coords.lat, coords.lng);
        await onRefresh();
      }
    } finally {
      setSharingGps(false);
    }
  };

  return (
    <>
      {/* Live Incoming Nationwide Emergency Banner */}
      {pendingIncoming.length > 0 && (
        <div className="mx-auto mb-4 max-w-2xl space-y-2.5">
          {pendingIncoming.map((alert) => (
            <div
              key={alert.id}
              className="rounded-2xl border border-red-500/45 bg-gradient-to-r from-[#2b0b12] via-[#4a1019] to-[#2b0b12] p-4 text-white shadow-lg"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-red-600 text-white">
                    <Siren className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="font-mono text-[10px] font-bold tracking-wider text-red-200 uppercase">
                      Nationwide Emergency Alert · {alert.severity}
                    </p>
                    <h3 className="font-display text-sm font-bold text-white">
                      {alert.title}
                    </h3>
                    <p className="mt-0.5 text-xs text-red-100/90">
                      {alert.category} · {alert.city || alert.ward}
                      {alert.state ? `, ${alert.state}` : ''}
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={busyId === alert.id}
                  onClick={() => handleRespond(alert, 'interested')}
                  className="inline-flex min-h-[38px] flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white transition hover:bg-emerald-500 disabled:opacity-60"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  Interested (View Case &amp; Share Map)
                </button>
                <button
                  type="button"
                  disabled={busyId === alert.id}
                  onClick={() => handleRespond(alert, 'denied')}
                  className="inline-flex min-h-[38px] cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-white/25 bg-white/10 px-3.5 py-2 text-xs font-bold text-white transition hover:bg-white/20 disabled:opacity-60"
                >
                  <XCircle className="h-4 w-4" />
                  Deny
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Active Joined / Broadcasted Emergency Pill */}
      {joinedOrMine.length > 0 && !activeCase && (
        <div className="mx-auto mb-4 max-w-2xl">
          <button
            type="button"
            onClick={() => setActiveCase(joinedOrMine[0])}
            className="flex w-full cursor-pointer items-center justify-between rounded-2xl border border-red-500/35 bg-red-500/10 px-4 py-3 text-left transition hover:bg-red-500/15"
          >
            <div className="flex items-center gap-2.5">
              <Siren className="h-4 w-4 text-red-600" />
              <div>
                <p className="text-xs font-bold text-[var(--cl-ink)]">
                  Active Emergency Case: {joinedOrMine[0].title}
                </p>
                <p className="text-[11px] text-[var(--cl-ink-2)]">
                  {joinedOrMine[0].interested_count} responder(s) sharing live location · Tap to open map
                </p>
              </div>
            </div>
            <span className="rounded-full bg-red-600 px-2.5 py-1 text-[10px] font-bold text-white">
              Open
            </span>
          </button>
        </div>
      )}

      {/* Full Case Details & Mutual Live Map Modal */}
      {activeCase && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 backdrop-blur-xs sm:p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="clay-card max-h-[92vh] w-full max-w-2xl overflow-y-auto p-5 sm:p-6">
            <div className="flex items-start justify-between gap-3 border-b border-[var(--cl-line)] pb-3">
              <div>
                <span className="font-mono text-[11px] font-bold text-red-600 uppercase">
                  Emergency Case {activeCase.id}
                </span>
                <h2 className="font-display text-lg font-bold text-[var(--cl-ink)]">
                  {activeCase.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setActiveCase(null)}
                className="clay-btn p-2"
                aria-label="Close"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-4">
              {activeCase.image_url && (
                <div className="neu-inset overflow-hidden p-2">
                  <img
                    src={activeCase.image_url}
                    alt="Emergency case evidence"
                    className="max-h-52 w-full rounded-xl object-contain"
                  />
                </div>
              )}

              <div className="neu-inset space-y-1.5 p-4 text-xs">
                <p className="font-bold text-[var(--cl-ink)]">
                  Reporter: {activeCase.reporter_name || 'Citizen'} · {activeCase.category}
                </p>
                <p className="leading-relaxed text-[var(--cl-ink-2)]">{activeCase.description}</p>
                <p className="flex items-center gap-1 pt-1 font-mono text-[11px] text-[var(--cl-ink)]">
                  <MapPin className="h-3.5 w-3.5 text-red-600" />
                  {activeCase.address || `${activeCase.city}, ${activeCase.state}`}
                </p>
              </div>

              {/* Live Mutual Map */}
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--cl-ink)]">
                    <Users className="h-4 w-4 text-emerald-600" />
                    Live Shared Map (Red = Reporter, Green = Interested Responders)
                  </span>
                  <button
                    type="button"
                    onClick={handleRefreshMyGps}
                    disabled={sharingGps}
                    className="clay-btn inline-flex cursor-pointer items-center gap-1 px-2.5 py-1 text-[11px] font-bold"
                  >
                    <Navigation className="h-3 w-3 text-[var(--cl-leaf-strong)]" />
                    {sharingGps ? 'Updating GPS...' : 'Update My Live GPS'}
                  </button>
                </div>

                <div className="overflow-hidden rounded-2xl border border-[var(--cl-line)]">
                  <div ref={mapElRef} className="h-[250px] w-full" />
                </div>
              </div>

              {/* Responders List */}
              <div className="neu-inset space-y-2 p-3.5">
                <p className="text-xs font-bold text-[var(--cl-ink)]">
                  Interested Responders ({(activeCase.responders || []).length})
                </p>
                {(activeCase.responders || []).length === 0 ? (
                  <p className="text-xs text-[var(--cl-ink-2)]">
                    Waiting for nearby or nationwide CivicLens responders to join...
                  </p>
                ) : (
                  <div className="space-y-1.5">
                    {(activeCase.responders || []).map((r) => {
                      const dist =
                        activeCase.latitude &&
                        activeCase.longitude &&
                        r.latitude &&
                        r.longitude
                          ? haversineKm(
                              activeCase.latitude,
                              activeCase.longitude,
                              r.latitude,
                              r.longitude
                            )
                          : null;
                      return (
                        <div
                          key={r.responder_owner_id}
                          className="flex items-center justify-between rounded-xl border border-[var(--cl-line)] bg-[var(--cl-card)] px-3 py-2 text-xs"
                        >
                          <span className="font-semibold text-[var(--cl-ink)]">
                            {r.responder_name}
                          </span>
                          <span className="font-mono text-[11px] text-emerald-600">
                            {dist !== null ? `${dist} km away · GPS Shared` : 'Joined'}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

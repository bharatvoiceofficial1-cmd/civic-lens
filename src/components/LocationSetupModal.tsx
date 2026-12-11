import { AlertTriangle, Loader2, MapPin, Navigation, X } from 'lucide-react';
import { useState } from 'react';
import {
  detectCurrentLocation,
  reverseGeocodeCoordinates,
} from '../services/geoAndContractorService';
import type { CivicLocation } from '../types/civic';

interface LocationSetupModalProps {
  isOpen: boolean;
  isFirstTime: boolean;
  currentLocation: CivicLocation | null;
  onSave: (loc: CivicLocation) => void;
  onClose: () => void;
}

export function LocationSetupModal({
  isOpen,
  isFirstTime,
  currentLocation,
  onSave,
  onClose,
}: LocationSetupModalProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [latInput, setLatInput] = useState(
    currentLocation?.latitude ? String(currentLocation.latitude) : ''
  );
  const [lngInput, setLngInput] = useState(
    currentLocation?.longitude ? String(currentLocation.longitude) : ''
  );

  if (!isOpen) return null;

  const handleDetectGps = async () => {
    setLoading(true);
    setError(null);
    try {
      const detected = await detectCurrentLocation();
      onSave(detected);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not detect GPS. Enter coordinates manually below.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleManualSave = async () => {
    const lat = Number(latInput);
    const lng = Number(lngInput);
    if (
      !latInput.trim() ||
      !lngInput.trim() ||
      Number.isNaN(lat) ||
      Number.isNaN(lng) ||
      lat < -90 ||
      lat > 90 ||
      lng < -180 ||
      lng > 180
    ) {
      setError('Please enter valid latitude and longitude.');
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const resolved = await reverseGeocodeCoordinates(lat, lng);
      onSave(resolved);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="location-modal-title"
    >
      <div className="clay-card w-full max-w-md p-6">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="neu-inset flex h-11 w-11 items-center justify-center text-[#5D3A2E]">
              <MapPin className="h-5 w-5" />
            </div>
            <div>
              <h2 id="location-modal-title" className="text-lg font-bold text-[#2B1D19]">
                {isFirstTime ? 'Set Your Location' : 'Update Saved Location'}
              </h2>
              <p className="text-xs text-[#6D4C41]">
                Saved once and used across Civic Reporting &amp; Medicine Finder
              </p>
            </div>
          </div>
          {!isFirstTime && (
            <button
              type="button"
              onClick={onClose}
              className="clay-btn flex h-10 w-10 cursor-pointer items-center justify-center text-[#6D4C41]"
              aria-label="Close"
            >
              <X className="h-5 w-5" />
            </button>
          )}
        </div>

        <div className="mt-5 space-y-4">
          <button
            type="button"
            onClick={handleDetectGps}
            disabled={loading}
            className="clay-btn-primary flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-2 px-4 py-3 text-sm font-bold disabled:opacity-60"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Detecting GPS Location...
              </>
            ) : (
              <>
                <Navigation className="h-4 w-4" />
                Use My Current GPS Location
              </>
            )}
          </button>

          {error && (
            <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-bold text-red-800">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="neu-inset space-y-2.5 p-3.5">
            <p className="text-xs font-bold text-[#4E342E]">
              Or enter coordinates manually:
            </p>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                value={latInput}
                onChange={(e) => setLatInput(e.target.value)}
                placeholder="Latitude (e.g. 23.0225)"
                className="min-h-[40px] rounded-xl border border-stone-300 bg-white px-2.5 py-1.5 font-mono text-xs text-[#2B1D19]"
              />
              <input
                type="text"
                value={lngInput}
                onChange={(e) => setLngInput(e.target.value)}
                placeholder="Longitude (e.g. 72.5714)"
                className="min-h-[40px] rounded-xl border border-stone-300 bg-white px-2.5 py-1.5 font-mono text-xs text-[#2B1D19]"
              />
            </div>
            <button
              type="button"
              onClick={handleManualSave}
              disabled={loading}
              className="clay-btn min-h-[40px] w-full cursor-pointer px-3 py-1.5 text-xs font-bold text-[#3E2723]"
            >
              Save Manual Coordinates
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

import {
  AlertTriangle,
  Clock,
  ExternalLink,
  Globe,
  ImagePlus,
  Loader2,
  MapPin,
  Phone,
  Pill,
  ShieldAlert,
  Stethoscope,
  Trash2,
} from 'lucide-react';
import { useRef, useState } from 'react';
import {
  analyzeMedicinePhotoViaBackend,
  fetchNearbyPharmacies,
} from '../services/openMindAiService';
import {
  consumeScanCredit,
  hasEnoughCredits,
  loadRewardSession,
  SCAN_CREDIT_COST,
} from '../services/rewardService';
import type {
  CivicLocation,
  MedicineAnalysisResult,
  NearbyPharmacy,
} from '../types/civic';
import { processImageFile, tryNativePhotoCapture } from '../utils/imageProcessor';

interface MedicineScannerProps {
  savedLocation: CivicLocation | null;
  onOpenLocationModal: () => void;
  onRewardUpdated: () => void;
}

const LANGUAGES = [
  'English',
  'Hindi',
  'Bengali',
  'Marathi',
  'Gujarati',
  'Tamil',
  'Telugu',
  'Kannada',
  'Malayalam',
  'Punjabi',
];

export function MedicineScanner({
  savedLocation,
  onOpenLocationModal,
  onRewardUpdated,
}: MedicineScannerProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [imagePreview, setImagePreview] = useState('');
  const [imageMimeType, setImageMimeType] = useState('image/jpeg');
  const [imageProcessing, setImageProcessing] = useState(false);
  const [imageError, setImageError] = useState<string | null>(null);

  const [language, setLanguage] = useState(
    () => localStorage.getItem('civiclens_lang') || 'English'
  );

  const [scanning, setScanning] = useState(false);
  const [scanError, setScanError] = useState<string | null>(null);
  const [medicine, setMedicine] = useState<MedicineAnalysisResult | null>(null);

  const [pharmacies, setPharmacies] = useState<NearbyPharmacy[]>([]);
  const [loadingPharmacies, setLoadingPharmacies] = useState(false);
  const [pharmacyNotice, setPharmacyNotice] = useState<string | null>(null);

  const handleUploadClick = async () => {
    setImageError(null);
    try {
      const nativeResult = await tryNativePhotoCapture('gallery');
      if (nativeResult) {
        setImagePreview(nativeResult.dataUrl);
        setImageMimeType(nativeResult.mimeType);
        setMedicine(null);
        setScanError(null);
        return;
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (msg.toLowerCase().includes('cancel')) return;
      setImageError(msg || 'Could not pick image.');
      return;
    }
    fileInputRef.current?.click();
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setImageProcessing(true);
    setImageError(null);
    setMedicine(null);
    setScanError(null);

    try {
      const processed = await processImageFile(file);
      setImagePreview(processed.dataUrl);
      setImageMimeType(processed.mimeType);
    } catch (err) {
      setImageError(err instanceof Error ? err.message : 'Unable to read image.');
    } finally {
      setImageProcessing(false);
    }
  };

  const handleScanMedicine = async () => {
    if (!imagePreview) {
      setScanError('Please upload a clear photo of the medicine strip, box, or bottle.');
      return;
    }

    if (!hasEnoughCredits(loadRewardSession(), SCAN_CREDIT_COST)) {
      setScanError(
        'Daily credit limit reached (1 credit per scan). Earn Junior or Senior Civic Sevak status for more daily credits.'
      );
      return;
    }

    setScanning(true);
    setScanError(null);

    try {
      const result = await analyzeMedicinePhotoViaBackend({
        imageBase64: imagePreview,
        mimeType: imageMimeType,
        language,
      });
      consumeScanCredit();
      onRewardUpdated();
      setMedicine(result);

      if (savedLocation && savedLocation.latitude && savedLocation.longitude) {
        setLoadingPharmacies(true);
        setPharmacyNotice(null);
        try {
          const nearby = await fetchNearbyPharmacies(
            savedLocation.latitude,
            savedLocation.longitude
          );
          setPharmacies(nearby.pharmacies || []);
          if (nearby.notice) setPharmacyNotice(nearby.notice);
        } catch {
          setPharmacyNotice('Could not load nearby medical shops right now.');
        } finally {
          setLoadingPharmacies(false);
        }
      }
    } catch (err) {
      setScanError(
        err instanceof Error ? err.message : 'Medicine scan failed. Please retry.'
      );
    } finally {
      setScanning(false);
    }
  };

  const googleMapsAllPharmaciesUrl = savedLocation?.latitude
    ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
        `pharmacy medical store near ${savedLocation.latitude},${savedLocation.longitude}`
      )}`
    : 'https://www.google.com/maps/search/?api=1&query=pharmacy+medical+store+near+me';

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Left: Upload + Location */}
      <div className="space-y-6 lg:col-span-5">
        <section className="clay-card p-5">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-amber-800">
              MedScan AI · Step 1
            </span>
            <h2 className="text-lg font-bold text-[#2B1D19]">Upload Medicine Photo</h2>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleFileChange}
            className="hidden"
          />

          {imageProcessing ? (
            <div className="neu-inset mt-4 flex h-52 flex-col items-center justify-center">
              <Loader2 className="h-7 w-7 animate-spin text-[#5D3A2E]" />
              <p className="mt-2 text-sm font-bold text-[#4E342E]">Preparing photo...</p>
            </div>
          ) : imagePreview ? (
            <div className="mt-4 space-y-3">
              <div className="neu-inset overflow-hidden p-2">
                <img
                  src={imagePreview}
                  alt="Uploaded medicine"
                  className="block max-h-64 w-full rounded-xl bg-stone-900 object-contain"
                />
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-emerald-800">Medicine photo ready</span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={handleUploadClick}
                    className="clay-btn min-h-[38px] cursor-pointer px-3 py-1.5 text-xs font-bold text-[#3E2723]"
                  >
                    Change
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setImagePreview('');
                      setMedicine(null);
                    }}
                    className="clay-btn inline-flex min-h-[38px] cursor-pointer items-center gap-1 px-3 py-1.5 text-xs font-bold text-red-700"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Remove
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="neu-inset mt-4 p-5 text-center">
              <p className="text-sm font-bold text-[#2B1D19]">
                Scan a medicine strip, box, or bottle
              </p>
              <p className="mt-1 text-xs text-[#6D4C41]">
                AI will explain its usage, timing, generic alternatives, and locate nearby medical shops.
              </p>
              <button
                type="button"
                onClick={handleUploadClick}
                className="clay-btn-primary mt-4 flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-2 px-4 py-3 text-sm font-bold"
              >
                <ImagePlus className="h-4 w-4" />
                Upload Medicine Photo
              </button>
            </div>
          )}

          {imageError && <p className="mt-2 text-xs font-bold text-red-700">{imageError}</p>}
        </section>

        <section className="clay-card p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <MapPin className="h-4 w-4 text-[#5D3A2E]" />
              <span className="text-xs font-bold text-[#2B1D19]">
                {savedLocation ? savedLocation.ward : 'No saved location'}
              </span>
            </div>
            <button
              type="button"
              onClick={onOpenLocationModal}
              className="clay-btn min-h-[34px] cursor-pointer px-3 py-1 text-xs font-bold text-[#3E2723]"
            >
              Change
            </button>
          </div>

          <div>
            <label
              htmlFor="med-lang"
              className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-[#4E342E]"
            >
              <Globe className="h-3.5 w-3.5 text-[#5D3A2E]" />
              Explanation Language
            </label>
            <select
              id="med-lang"
              value={language}
              onChange={(e) => {
                setLanguage(e.target.value);
                localStorage.setItem('civiclens_lang', e.target.value);
              }}
              className="neu-inset min-h-[44px] w-full cursor-pointer px-3 py-2 text-sm font-bold text-[#2B1D19] outline-none"
            >
              {LANGUAGES.map((l) => (
                <option key={l} value={l}>
                  {l}
                </option>
              ))}
            </select>
          </div>

          {scanError && (
            <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-bold text-red-800">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{scanError}</span>
            </div>
          )}

          <button
            type="button"
            onClick={handleScanMedicine}
            disabled={scanning}
            className="clay-btn-primary flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-2 px-5 py-3 text-sm font-bold disabled:opacity-60"
          >
            {scanning ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Scanning Medicine &amp; Nearby Shops...
              </>
            ) : (
              <>
                <Stethoscope className="h-4 w-4" />
                Scan Medicine &amp; Find Shops
              </>
            )}
          </button>
        </section>
      </div>

      {/* Right: Medicine Details + Nearby Medical Shops */}
      <div className="space-y-6 lg:col-span-7">
        <section className="clay-card p-5 sm:p-6">
          <div className="border-b border-stone-300/60 pb-4">
            <span className="text-xs font-bold uppercase tracking-wider text-amber-800">
              MedScan AI · Details &amp; Timing
            </span>
            <h2 className="text-xl font-bold text-[#2B1D19]">Medicine Information</h2>
          </div>

          {!medicine ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <div className="neu-inset flex h-16 w-16 items-center justify-center text-[#6D4C41]">
                <Pill className="h-7 w-7" />
              </div>
              <h3 className="mt-4 text-base font-bold text-[#2B1D19]">
                Upload a medicine photo to inspect
              </h3>
              <p className="mt-1.5 max-w-md text-sm text-[#6D4C41]">
                Get composition, usage instructions, timing, generic alternatives, and nearby medical shops on Google Maps.
              </p>
            </div>
          ) : !medicine.is_valid_medicine ? (
            <div className="mt-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-900">
              <strong>Not Recognized as a Medicine:</strong>{' '}
              {medicine.rejection_reason || 'Please upload a clearer photo of the medicine label.'}
            </div>
          ) : (
            <div className="mt-5 space-y-4">
              <div className="neu-inset p-4">
                <span className="text-xs font-bold uppercase tracking-wider text-amber-800">
                  {medicine.category}
                </span>
                <h3 className="mt-0.5 text-xl font-bold text-[#2B1D19]">
                  {medicine.medicine_name}
                </h3>
                <p className="mt-1 font-mono text-xs text-[#6D4C41]">
                  Composition: {medicine.generic_composition}
                </p>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="neu-inset p-3.5 text-xs">
                  <p className="font-bold text-[#4E342E]">What It Is Used For</p>
                  <p className="mt-1 leading-relaxed text-[#2B1D19]">
                    {medicine.what_it_is_used_for}
                  </p>
                </div>
                <div className="neu-inset p-3.5 text-xs">
                  <p className="flex items-center gap-1 font-bold text-[#4E342E]">
                    <Clock className="h-3.5 w-3.5" />
                    Best Time &amp; How To Use
                  </p>
                  <p className="mt-1 leading-relaxed text-[#2B1D19]">
                    <strong>Timing:</strong> {medicine.best_time_to_take}
                  </p>
                  <p className="mt-1 leading-relaxed text-[#2B1D19]">
                    <strong>Usage:</strong> {medicine.how_to_use}
                  </p>
                </div>
              </div>

              <div className="neu-inset p-3.5 text-xs">
                <p className="font-bold text-emerald-900">Affordable Generic Alternative</p>
                <p className="mt-1 text-[#2B1D19]">{medicine.generic_alternative}</p>
              </div>

              <div className="rounded-xl border border-amber-300 bg-amber-50 p-3.5 text-xs text-amber-950">
                <p className="flex items-center gap-1.5 font-bold">
                  <ShieldAlert className="h-4 w-4 shrink-0 text-amber-700" />
                  Safety Warnings &amp; Disclaimer
                </p>
                <p className="mt-1">{medicine.key_warnings}</p>
                <p className="mt-1.5 font-bold">{medicine.disclaimer}</p>
              </div>
            </div>
          )}
        </section>

        {/* Nearby Medical Shops */}
        <section className="clay-card p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-300/60 pb-4">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-amber-800">
                Nearby Pharmacies
              </span>
              <h2 className="text-lg font-bold text-[#2B1D19]">
                Medical Shops Near Your Saved Location
              </h2>
            </div>
            <a
              href={googleMapsAllPharmaciesUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="clay-btn-dark inline-flex min-h-[38px] items-center gap-1.5 px-3 py-1.5 text-xs font-bold"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              Open Google Maps
            </a>
          </div>

          {loadingPharmacies ? (
            <div className="flex items-center justify-center py-8 text-xs font-bold text-[#6D4C41]">
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Searching nearby medical shops...
            </div>
          ) : pharmacies.length === 0 ? (
            <div className="neu-inset mt-4 p-4 text-center text-xs text-[#6D4C41]">
              {pharmacyNotice ||
                'Scan a medicine or tap "Open Google Maps" above to view nearby medical shops.'}
            </div>
          ) : (
            <div className="mt-4 space-y-3">
              {pharmacies.map((shop) => (
                <div
                  key={shop.id}
                  className="neu-inset flex flex-col justify-between gap-3 p-3.5 sm:flex-row sm:items-center"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="truncate text-sm font-bold text-[#2B1D19]">{shop.name}</p>
                      <span className="rounded-lg bg-white px-2 py-0.5 font-mono text-[11px] font-bold text-[#5D3A2E]">
                        {shop.distance_km} km
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-[#6D4C41]">{shop.address}</p>
                    {shop.opening_hours && (
                      <p className="mt-0.5 font-mono text-[11px] text-[#6D4C41]">
                        Hours: {shop.opening_hours}
                      </p>
                    )}
                  </div>
                  <div className="flex shrink-0 flex-wrap gap-2">
                    {shop.phone ? (
                      <a
                        href={`tel:${shop.phone}`}
                        className="clay-btn inline-flex min-h-[36px] items-center gap-1 px-3 py-1.5 text-xs font-bold text-emerald-800"
                      >
                        <Phone className="h-3.5 w-3.5" />
                        {shop.phone}
                      </a>
                    ) : (
                      <a
                        href={`https://www.google.com/search?q=${encodeURIComponent(
                          `${shop.name} ${savedLocation?.city || ''} phone number`
                        )}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="clay-btn inline-flex min-h-[36px] items-center gap-1 px-3 py-1.5 text-xs font-bold text-[#3E2723]"
                      >
                        <Phone className="h-3.5 w-3.5" />
                        Find Phone
                      </a>
                    )}
                    <a
                      href={shop.google_maps_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="clay-btn-primary inline-flex min-h-[36px] items-center gap-1 px-3 py-1.5 text-xs font-bold"
                    >
                      <MapPin className="h-3.5 w-3.5" />
                      Directions
                    </a>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

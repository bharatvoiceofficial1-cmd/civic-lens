import {
  AlertTriangle,
  Building2,
  Camera,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  FileWarning,
  Globe,
  ImagePlus,
  Loader2,
  MapPin,
  Navigation,
  Pencil,
  Phone,
  Send,
  Share2,
  ShieldAlert,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useRef, useState } from 'react';
import {
  detectCurrentLocation,
  isWithinWarranty,
  locationFromPreset,
  PRESET_ZONES,
} from '../services/geoAndContractorService';
import { analyzeCivicPhoto } from '../services/openMindAiService';
import type { CivicLocation, CivicReport, OpenMindAnalysisResult } from '../types/civic';
import { processImageFile } from '../utils/imageProcessor';

interface MobileReporterProps {
  apiKey: string;
  onOpenApiKeyModal: () => void;
  onReportCreated: (report: CivicReport) => void;
  onMarkSent: (reportId: string) => void;
}

const LANGUAGES = [
  'English',
  'Hindi',
  'Gujarati',
  'Marathi',
  'Tamil',
  'Telugu',
  'Kannada',
  'Bengali',
];

export function MobileReporter({
  apiKey,
  onOpenApiKeyModal,
  onReportCreated,
  onMarkSent,
}: MobileReporterProps) {
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);

  const [imagePreview, setImagePreview] = useState<string>('');
  const [imageMimeType, setImageMimeType] = useState<string>('image/jpeg');
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imageProcessing, setImageProcessing] = useState(false);
  const [imageError, setImageError] = useState<string | null>(null);

  const [location, setLocation] = useState<CivicLocation>(() =>
    locationFromPreset('ahmedabad_navrangpura')
  );
  const [presetKey, setPresetKey] = useState<string>('ahmedabad_navrangpura');
  const [locating, setLocating] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);
  const [showManualAuthority, setShowManualAuthority] = useState(false);

  const [language, setLanguage] = useState('English');
  const [citizenNote, setCitizenNote] = useState('');

  const [analyzing, setAnalyzing] = useState(false);
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<OpenMindAnalysisResult | null>(null);
  const [analysisMode, setAnalysisMode] = useState<'live-gemini' | 'demo-simulation' | null>(null);
  const [editableText, setEditableText] = useState('');
  const [activeReportId, setActiveReportId] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    // Reset input value so picking the same file again still triggers onChange
    e.target.value = '';
    if (!file) return;

    setImageProcessing(true);
    setImageError(null);
    setAnalysis(null);
    setAnalysisError(null);
    setImageFile(file);

    try {
      const processed = await processImageFile(file);
      setImagePreview(processed.dataUrl);
      setImageMimeType(processed.mimeType);
    } catch (err) {
      setImageError(
        err instanceof Error ? err.message : 'Unable to load image. Please try another photo.'
      );
    } finally {
      setImageProcessing(false);
    }
  };

  const handleClearImage = () => {
    setImagePreview('');
    setImageFile(null);
    setImageError(null);
    setAnalysis(null);
    setAnalysisError(null);
  };

  const handleDetectGps = async () => {
    setLocating(true);
    setLocationError(null);
    try {
      const detected = await detectCurrentLocation();
      setLocation(detected);
      setPresetKey('custom_gps');
    } catch (err) {
      setLocationError(
        err instanceof Error
          ? `${err.message} Showing selected demo ward.`
          : 'Could not access GPS. Showing selected demo ward.'
      );
    } finally {
      setLocating(false);
    }
  };

  const handlePresetChange = (key: string) => {
    setPresetKey(key);
    setLocationError(null);
    if (key in PRESET_ZONES) {
      setLocation(locationFromPreset(key as keyof typeof PRESET_ZONES));
    }
  };

  const handleAnalyze = async () => {
    if (!imagePreview) {
      setAnalysisError('Please take or upload a photo of the civic issue first.');
      return;
    }

    setAnalyzing(true);
    setAnalysisError(null);

    try {
      const { result, mode } = await analyzeCivicPhoto({
        imageBase64: imagePreview,
        mimeType: imageMimeType,
        location,
        language,
        citizenNote,
        apiKey,
      });

      setAnalysis(result);
      setAnalysisMode(mode);
      setEditableText(result.whatsapp_application_text || '');

      if (result.is_valid_civic_issue) {
        const newId = `CIV-${Date.now().toString().slice(-6)}`;
        setActiveReportId(newId);
        onReportCreated({
          id: newId,
          createdAt: new Date().toISOString(),
          imageUrl: imagePreview,
          location,
          analysis: result,
          status: 'Drafted',
          mode,
        });
      }
    } catch (err) {
      setAnalysisError(err instanceof Error ? err.message : 'Analysis failed. Please try again.');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleWhatsAppSend = () => {
    const cleanNumber = location.municipalWhatsapp.replace(/\D/g, '');
    const encoded = encodeURIComponent(editableText);
    // If no municipal number is on file for a live GPS area, wa.me/?text= lets the user pick a WhatsApp contact
    const url = cleanNumber
      ? `https://wa.me/${cleanNumber}?text=${encoded}`
      : `https://wa.me/?text=${encoded}`;

    if (activeReportId) {
      onMarkSent(activeReportId);
    }
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const handleNativeShare = async () => {
    if (!navigator.share) return;
    try {
      const shareData: ShareData = {
        title: analysis?.issue_title || 'Civic Issue Report',
        text: editableText,
      };
      if (imageFile && navigator.canShare?.({ files: [imageFile] })) {
        shareData.files = [imageFile];
      }
      await navigator.share(shareData);
      if (activeReportId) onMarkSent(activeReportId);
    } catch {
      // User cancelled native share sheet
    }
  };

  const handleCopy = async () => {
    await navigator.clipboard.writeText(editableText);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const warrantyActive = isWithinWarranty(location.roadRecord);

  const severityBadgeColor = (sev: string) => {
    switch (sev) {
      case 'Critical':
        return 'bg-red-100 text-red-900 border-red-300';
      case 'High':
        return 'bg-amber-100 text-amber-900 border-amber-300';
      case 'Medium':
        return 'bg-sky-100 text-sky-900 border-sky-300';
      default:
        return 'bg-slate-100 text-slate-800 border-slate-300';
    }
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Left Column: 3 Clean Steps */}
      <div className="space-y-5 lg:col-span-5">
        {/* Step 1: Photo Capture */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between gap-2">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-sky-700">
                Step 1 · Photo Evidence
              </span>
              <h2 className="text-lg font-bold text-slate-950">Capture or Upload Issue</h2>
            </div>
            <button
              type="button"
              onClick={onOpenApiKeyModal}
              className={`min-h-[36px] cursor-pointer rounded-full border px-3 py-1 text-xs font-bold transition-colors ${
                apiKey
                  ? 'border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                  : 'border-slate-300 bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {apiKey ? 'Live Gemini' : 'Demo Mode'}
            </button>
          </div>

          {/* Hidden Inputs: one for camera, one for gallery/files */}
          <input
            ref={cameraInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            onChange={handleFileChange}
            className="hidden"
          />
          <input
            ref={galleryInputRef}
            type="file"
            accept="image/*"
            onChange={handleFileChange}
            className="hidden"
          />

          {imageProcessing ? (
            <div className="mt-4 flex h-52 flex-col items-center justify-center rounded-xl border border-slate-200 bg-slate-50">
              <Loader2 className="h-7 w-7 animate-spin text-sky-700" />
              <p className="mt-2 text-sm font-bold text-slate-700">Preparing photo...</p>
            </div>
          ) : imagePreview ? (
            <div className="mt-4 space-y-3">
              <div className="relative overflow-hidden rounded-xl border border-slate-200 bg-slate-900">
                <img
                  src={imagePreview}
                  alt="Uploaded civic issue preview"
                  className="block max-h-72 w-full object-contain bg-slate-900"
                />
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-emerald-700">
                  Photo ready for AI inspection
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => galleryInputRef.current?.click()}
                    className="min-h-[40px] cursor-pointer rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-800 transition-colors hover:bg-slate-100"
                  >
                    Change
                  </button>
                  <button
                    type="button"
                    onClick={handleClearImage}
                    className="inline-flex min-h-[40px] cursor-pointer items-center gap-1 rounded-xl border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-bold text-red-700 transition-colors hover:bg-red-100"
                    aria-label="Remove photo"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Remove
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="mt-4 rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 p-5 text-center">
              <p className="text-sm font-bold text-slate-900">
                Any public problem—no fixed categories
              </p>
              <p className="mt-1 text-xs text-slate-600">
                Potholes, garbage, broken streetlights, open drains, unclean toilets, or exposed wires.
              </p>
              <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => cameraInputRef.current?.click()}
                  className="flex min-h-[46px] cursor-pointer items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-bold text-white transition-all hover:bg-slate-800 active:scale-[0.98]"
                >
                  <Camera className="h-4 w-4" />
                  Take Photo
                </button>
                <button
                  type="button"
                  onClick={() => galleryInputRef.current?.click()}
                  className="flex min-h-[46px] cursor-pointer items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-bold text-slate-900 transition-all hover:bg-slate-100 active:scale-[0.98]"
                >
                  <ImagePlus className="h-4 w-4 text-sky-700" />
                  Upload Image
                </button>
              </div>
            </div>
          )}

          {imageError && (
            <p className="mt-2 text-xs font-bold text-red-700">{imageError}</p>
          )}
        </section>

        {/* Step 2: Location & Honest Contractor Context */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-sky-700">
                Step 2 · Location & Authority
              </span>
              <h2 className="text-lg font-bold text-slate-950">GPS & Registry Lookup</h2>
            </div>
            <button
              type="button"
              onClick={handleDetectGps}
              disabled={locating}
              className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-xl bg-sky-50 px-3.5 py-2 text-xs font-bold text-sky-800 border border-sky-200 transition-all hover:bg-sky-100 active:scale-[0.98] disabled:opacity-60"
            >
              {locating ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Navigation className="h-4 w-4" />
              )}
              {locating ? 'Locating...' : 'Detect Live GPS'}
            </button>
          </div>

          <div className="mt-3">
            <label
              htmlFor="zone-select"
              className="mb-1 block text-xs font-bold text-slate-600"
            >
              Location Mode
            </label>
            <select
              id="zone-select"
              value={presetKey}
              onChange={(e) => handlePresetChange(e.target.value)}
              className="min-h-[44px] w-full cursor-pointer rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm font-bold text-slate-900 outline-none focus:border-sky-700 focus:bg-white"
            >
              <option value="ahmedabad_navrangpura">Demo: Ahmedabad — Navrangpura (Contractor Found)</option>
              <option value="bengaluru_indiranagar">Demo: Bengaluru — Indiranagar (Contractor Found)</option>
              <option value="mumbai_bandra">Demo: Mumbai — Bandra West (No Contractor)</option>
              {presetKey === 'custom_gps' && (
                <option value="custom_gps">Live GPS: {location.ward}</option>
              )}
            </select>
          </div>

          {locationError && (
            <p className="mt-2 text-xs font-bold text-amber-800">{locationError}</p>
          )}

          <div className="mt-4 space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs">
            <div className="flex items-start gap-2.5">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-sky-700" />
              <div className="min-w-0">
                <p className="font-bold text-slate-950">{location.address}</p>
                <p className="mt-0.5 font-mono text-[11px] text-slate-600">
                  {location.latitude.toFixed(5)}, {location.longitude.toFixed(5)} · {location.ward}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-2.5 border-t border-slate-200 pt-2.5">
              <Building2 className="mt-0.5 h-4 w-4 shrink-0 text-slate-600" />
              <div className="min-w-0 flex-1">
                <p className="font-bold text-slate-950">{location.municipalCorporation}</p>
                <p className="font-mono text-[11px] text-slate-600">
                  {location.municipalWhatsapp
                    ? `WhatsApp: +${location.municipalWhatsapp}`
                    : 'No local WhatsApp number saved — you can pick a contact in WhatsApp or add it below.'}
                </p>
              </div>
            </div>

            {location.roadRecord ? (
              <div className="rounded-lg border border-amber-300 bg-amber-50 p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-bold text-slate-950">
                    {location.roadRecord.contractorName}
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                      warrantyActive
                        ? 'bg-slate-900 text-white'
                        : 'bg-slate-200 text-slate-800'
                    }`}
                  >
                    {warrantyActive ? 'Under Warranty (DLP)' : 'Warranty Expired'}
                  </span>
                </div>
                <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[11px] text-slate-700">
                  <span>Built: {location.roadRecord.roadBuiltDate}</span>
                  <span className="inline-flex items-center gap-1">
                    <Phone className="h-3 w-3" />
                    {location.roadRecord.contractorPhone}
                  </span>
                </div>
              </div>
            ) : (
              <div className="rounded-lg border border-slate-200 bg-white p-3 text-slate-700">
                <strong>Public Contractor Registry:</strong> No verified contractor record is on file for this exact street. The AI will address <strong>{location.municipalCorporation}</strong> directly and request contractor accountability without guessing.
              </div>
            )}

            <button
              type="button"
              onClick={() => setShowManualAuthority((v) => !v)}
              className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-bold text-sky-700 hover:text-sky-900"
            >
              <Pencil className="h-3.5 w-3.5" />
              {showManualAuthority ? 'Hide Authority Override' : 'Edit Municipal Number / Contractor'}
              {showManualAuthority ? (
                <ChevronUp className="h-3.5 w-3.5" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5" />
              )}
            </button>

            {showManualAuthority && (
              <div className="space-y-2.5 border-t border-slate-200 pt-2.5">
                <div>
                  <label className="mb-1 block text-[11px] font-bold text-slate-700">
                    Municipal Corporation Name
                  </label>
                  <input
                    type="text"
                    value={location.municipalCorporation}
                    onChange={(e) =>
                      setLocation((prev) => ({ ...prev, municipalCorporation: e.target.value }))
                    }
                    className="min-h-[40px] w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-950 outline-none focus:border-sky-700"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-bold text-slate-700">
                    Municipal WhatsApp Number (with country code, e.g. 9198...)
                  </label>
                  <input
                    type="tel"
                    value={location.municipalWhatsapp}
                    onChange={(e) =>
                      setLocation((prev) => ({ ...prev, municipalWhatsapp: e.target.value }))
                    }
                    placeholder="919876543210"
                    className="min-h-[40px] w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-xs text-slate-950 outline-none focus:border-sky-700"
                  />
                </div>
              </div>
            )}
          </div>
        </section>

        {/* Step 3: Language & Analyze */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="lang-select"
                className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-slate-700"
              >
                <Globe className="h-3.5 w-3.5 text-sky-700" />
                Application Language
              </label>
              <select
                id="lang-select"
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                className="min-h-[44px] w-full cursor-pointer rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm font-bold text-slate-900 outline-none focus:border-sky-700 focus:bg-white"
              >
                {LANGUAGES.map((lang) => (
                  <option key={lang} value={lang}>
                    {lang}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label
                htmlFor="citizen-note"
                className="mb-1.5 block text-xs font-bold text-slate-700"
              >
                Optional Note
              </label>
              <input
                id="citizen-note"
                type="text"
                value={citizenNote}
                onChange={(e) => setCitizenNote(e.target.value)}
                placeholder="e.g., Near primary school"
                className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-900 outline-none focus:border-sky-700 focus:bg-white"
              />
            </div>
          </div>

          {analysisError && (
            <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-bold text-red-800">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{analysisError}</span>
            </div>
          )}

          <button
            type="button"
            onClick={handleAnalyze}
            disabled={analyzing}
            className="flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-sky-700 px-5 py-3 text-sm font-bold text-white shadow-xs transition-all hover:bg-sky-800 active:scale-[0.98] disabled:opacity-60"
          >
            {analyzing ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Analyzing Photo with Open-Mind AI...
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" />
                Analyze & Draft Application
              </>
            )}
          </button>
        </section>
      </div>

      {/* Right Column: AI Result & WhatsApp Dispatch */}
      <div className="lg:col-span-7">
        <section className="flex h-full flex-col rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-4">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-sky-700">
                Step 3 · AI Triage & Dispatch
              </span>
              <h2 className="text-xl font-bold text-slate-950">
                Complaint & WhatsApp Dispatch
              </h2>
            </div>
            {analysisMode && (
              <span className="rounded-full border border-slate-200 bg-slate-100 px-3 py-1 font-mono text-[11px] font-bold text-slate-700">
                {analysisMode === 'live-gemini' ? 'gemini-2.5-flash (Live)' : 'Demo Simulation'}
              </span>
            )}
          </div>

          {!analysis ? (
            <div className="flex flex-1 flex-col items-center justify-center py-14 text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-slate-200 bg-slate-50 text-slate-400">
                <ShieldAlert className="h-7 w-7" />
              </div>
              <h3 className="mt-4 text-base font-bold text-slate-950">
                Ready for Open-Mind Inspection
              </h3>
              <p className="mt-1.5 max-w-md text-sm text-slate-600">
                Capture or upload a photo, verify your GPS location, and tap <strong>Analyze & Draft Application</strong>. Your WhatsApp complaint will be ready in one tap.
              </p>
            </div>
          ) : !analysis.is_valid_civic_issue ? (
            <div className="my-8 rounded-2xl border border-red-200 bg-red-50 p-6">
              <div className="flex items-start gap-3">
                <FileWarning className="h-6 w-6 shrink-0 text-red-700" />
                <div>
                  <h3 className="text-base font-bold text-red-950">
                    Not Recognized as a Civic Issue
                  </h3>
                  <p className="mt-1 text-sm text-red-800">
                    {analysis.rejection_reason ||
                      'The uploaded image appears blurry or unrelated to public infrastructure. Please capture a clearer photo.'}
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <div className="mt-5 flex flex-1 flex-col space-y-5">
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-slate-600">
                      {analysis.responsible_department}
                    </p>
                    <h3 className="mt-0.5 text-lg font-bold text-slate-950">
                      {analysis.issue_title}
                    </h3>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-xs font-bold ${severityBadgeColor(
                        analysis.severity
                      )}`}
                    >
                      {analysis.severity} Severity
                    </span>
                    {analysis.warranty_flag && (
                      <span className="rounded-full bg-slate-900 px-2.5 py-0.5 text-xs font-bold text-white">
                        DLP Warranty Flag
                      </span>
                    )}
                  </div>
                </div>
                <p className="mt-2 text-sm leading-relaxed text-slate-800">
                  {analysis.issue_description}
                </p>
                {analysis.safety_hazard_note && (
                  <div className="mt-3 flex items-start gap-2 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-bold text-amber-950">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
                    <span>{analysis.safety_hazard_note}</span>
                  </div>
                )}
              </div>

              <div className="flex flex-1 flex-col">
                <div className="mb-1.5 flex items-center justify-between">
                  <label
                    htmlFor="whatsapp-draft"
                    className="text-xs font-bold uppercase tracking-wider text-slate-700"
                  >
                    Drafted Application ({analysis.application_language})
                  </label>
                  <button
                    type="button"
                    onClick={handleCopy}
                    className="inline-flex min-h-[36px] cursor-pointer items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-bold text-slate-700 transition-colors hover:bg-slate-100 hover:text-slate-950"
                  >
                    {copied ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-700" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        Copy Text
                      </>
                    )}
                  </button>
                </div>
                <textarea
                  id="whatsapp-draft"
                  value={editableText}
                  onChange={(e) => setEditableText(e.target.value)}
                  rows={10}
                  className="w-full flex-1 rounded-xl border border-slate-300 bg-white p-4 text-sm leading-relaxed text-slate-950 outline-none transition-all focus:border-sky-700 focus:ring-2 focus:ring-sky-700/20"
                />
              </div>

              <div className="flex flex-col gap-3 pt-1 sm:flex-row">
                <button
                  type="button"
                  onClick={handleWhatsAppSend}
                  className="flex min-h-[48px] flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-bold text-white shadow-xs transition-all hover:bg-emerald-700 active:scale-[0.98]"
                >
                  <Send className="h-4 w-4" />
                  {location.municipalWhatsapp
                    ? `Send to ${location.municipalCorporation.split('(')[0].trim()} on WhatsApp`
                    : 'Open in WhatsApp & Pick Recipient'}
                </button>

                {typeof navigator !== 'undefined' && 'share' in navigator && (
                  <button
                    type="button"
                    onClick={handleNativeShare}
                    className="inline-flex min-h-[48px] cursor-pointer items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-bold text-slate-900 transition-all hover:bg-slate-100 active:scale-[0.98]"
                  >
                    <Share2 className="h-4 w-4" />
                    Share Photo + Text
                  </button>
                )}
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

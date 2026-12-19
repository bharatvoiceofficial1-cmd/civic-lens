import {
  AlertTriangle,
  Building2,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  Edit3,
  FileWarning,
  Globe,
  ImagePlus,
  Loader2,
  Mail,
  MapPin,
  Navigation,
  RefreshCw,
  ScanSearch,
  Send,
  Share2,
  ShieldAlert,
  Trash2,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import {
  detectCurrentLocation,
  reverseGeocodeCoordinates,
} from '../services/geoAndContractorService';
import { queueOfflineDraft } from '../services/offlineDraftService';
import {
  consumeScanCredit,
  hasEnoughCredits,
  loadRewardSession,
  recordReportWithCredits,
  REPORT_CREDIT_COST,
  SCAN_CREDIT_COST,
} from '../services/rewardService';
import {
  analyzeCivicPhotoViaBackend,
  broadcastEmergencyAlert,
  saveComplaintToBackend,
  SUPPORTED_CATEGORIES,
  updateComplaintStatusOnBackend,
} from '../services/openMindAiService';
import type {
  CivicAnalysisResult,
  CivicLocation,
  CivicReport,
  ComplaintStatus,
  SeverityLevel,
} from '../types/civic';
import { processImageFile, tryNativePhotoCapture } from '../utils/imageProcessor';

interface MobileReporterProps {
  savedLocation: CivicLocation | null;
  initialPin?: { lat: number; lng: number } | null;
  onLocationUpdated: (loc: CivicLocation) => void;
  onReportSaved: () => void;
  onRewardUpdated: () => void;
  onEmergencyBroadcasted?: () => void;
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

const EMPTY_LOCATION: CivicLocation = {
  latitude: 0,
  longitude: 0,
  address: 'Location not detected yet',
  ward: 'Not detected',
  city: '',
  state: '',
  municipalAuthority: 'Local Municipal Authority',
  authorityVerified: false,
  officialPhone: null,
  officialEmail: null,
  officialPortalUrl: null,
  authoritySource: null,
  authorityLastVerifiedAt: null,
  authorityNotice:
    'Detect your GPS location or enter your coordinates/address manually before submitting.',
};

export function MobileReporter({
  savedLocation,
  initialPin,
  onLocationUpdated,
  onReportSaved,
  onRewardUpdated,
  onEmergencyBroadcasted,
}: MobileReporterProps) {
  const galleryInputRef = useRef<HTMLInputElement>(null);

  const [imagePreview, setImagePreview] = useState<string>('');
  const [imageMimeType, setImageMimeType] = useState<string>('image/jpeg');
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imageProcessing, setImageProcessing] = useState(false);
  const [imageError, setImageError] = useState<string | null>(null);

  const [location, setLocation] = useState<CivicLocation>(savedLocation || EMPTY_LOCATION);
  const [locating, setLocating] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);
  const [showLocationEdit, setShowLocationEdit] = useState(false);
  const [manualLat, setManualLat] = useState('');
  const [manualLng, setManualLng] = useState('');
  const [manualRecipientPhone, setManualRecipientPhone] = useState('');

  const [language, setLanguage] = useState(
    () => localStorage.getItem('civiclens_lang') || 'English'
  );
  const [citizenNote, setCitizenNote] = useState('');

  const [analyzing, setAnalyzing] = useState(false);
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<CivicAnalysisResult | null>(null);
  const [isEmergencyBroadcast, setIsEmergencyBroadcast] = useState(false);

  useEffect(() => {
    if (!initialPin) return;
    let active = true;
    void (async () => {
      try {
        const resolved = await reverseGeocodeCoordinates(initialPin.lat, initialPin.lng);
        if (active) setLocation(resolved);
      } catch {
        // Ignore
      }
    })();
    return () => {
      active = false;
    };
  }, [initialPin]);
  const [isEditingManual, setIsEditingManual] = useState(false);
  const [editableText, setEditableText] = useState('');

  const [saving, setSaving] = useState(false);
  const [saveNotice, setSaveNotice] = useState<string | null>(null);
  const [savedReport, setSavedReport] = useState<CivicReport | null>(null);
  const [showWhatsAppConfirm, setShowWhatsAppConfirm] = useState(false);
  const [copied, setCopied] = useState(false);

  const handleLanguageChange = (nextLang: string) => {
    setLanguage(nextLang);
    localStorage.setItem('civiclens_lang', nextLang);
  };

  const handlePhotoUploadClick = async () => {
    setImageError(null);
    try {
      const nativeResult = await tryNativePhotoCapture('gallery');
      if (nativeResult) {
        setImagePreview(nativeResult.dataUrl);
        setImageMimeType(nativeResult.mimeType);
        setImageFile(null);
        setAnalysis(null);
        setAnalysisError(null);
        setSavedReport(null);
        return;
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (msg.toLowerCase().includes('cancel')) return;
      setImageError(msg || 'Could not pick image.');
      return;
    }
    galleryInputRef.current?.click();
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setImageProcessing(true);
    setImageError(null);
    setAnalysis(null);
    setAnalysisError(null);
    setSavedReport(null);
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
    setSavedReport(null);
  };

  const handleDetectGps = async () => {
    setLocating(true);
    setLocationError(null);
    try {
      const detected = await detectCurrentLocation();
      setLocation(detected);
      onLocationUpdated(detected);
      setManualLat(detected.latitude.toFixed(5));
      setManualLng(detected.longitude.toFixed(5));
    } catch (err) {
      setLocationError(
        err instanceof Error ? err.message : 'Could not access GPS.'
      );
    } finally {
      setLocating(false);
    }
  };

  const handleApplyManualCoords = async () => {
    const lat = Number(manualLat);
    const lng = Number(manualLng);
    if (Number.isNaN(lat) || Number.isNaN(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) {
      setLocationError('Please enter valid latitude (-90 to 90) and longitude (-180 to 180).');
      return;
    }
    setLocating(true);
    setLocationError(null);
    try {
      const resolved = await reverseGeocodeCoordinates(lat, lng);
      setLocation(resolved);
      onLocationUpdated(resolved);
    } finally {
      setLocating(false);
    }
  };

  const handleAnalyze = async () => {
    if (!imagePreview) {
      setAnalysisError('Please upload a photograph of the civic issue first.');
      return;
    }
    if (!location.latitude && !location.longitude && location.address === EMPTY_LOCATION.address) {
      setAnalysisError('Please detect your GPS location or enter your address in Step 2 first.');
      return;
    }

    if (!hasEnoughCredits(loadRewardSession(), SCAN_CREDIT_COST)) {
      setAnalysisError(
        'Daily credit limit reached (1 credit per scan). You can still use Manual Entry or earn Junior/Senior Civic Sevak status for more credits.'
      );
      return;
    }

    setAnalyzing(true);
    setAnalysisError(null);
    setSavedReport(null);

    try {
      const result = await analyzeCivicPhotoViaBackend({
        imageBase64: imagePreview,
        mimeType: imageMimeType,
        location,
        language,
        citizenNote,
      });
      consumeScanCredit();
      onRewardUpdated();
      setAnalysis(result);
      setEditableText(result.whatsapp_application_text || '');
      setIsEditingManual(false);
    } catch (err) {
      setAnalysisError(
        err instanceof Error
          ? err.message
          : 'Analysis request failed. You can retry or enter issue details manually.'
      );
    } finally {
      setAnalyzing(false);
    }
  };

  const handleStartManualEntry = () => {
    if (!imagePreview) {
      setAnalysisError('Please upload a photograph first.');
      return;
    }
    const defaultDraft = `To,\nThe Municipal Officer,\n${location.municipalAuthority}\n\nLocation: ${location.address}\nGPS: ${location.latitude.toFixed(5)}, ${location.longitude.toFixed(5)}\n\nIssue Description:\n${citizenNote || 'Please inspect and resolve the civic issue shown in the attached photograph.'}\n\nRegards,\nConcerned Citizen`;
    const manualResult: CivicAnalysisResult = {
      is_valid_civic_issue: true,
      rejection_reason: null,
      issue_category: 'Other civic problems',
      issue_title: citizenNote.trim() ? citizenNote.trim().slice(0, 48) : 'Civic Issue Report',
      issue_description: citizenNote.trim() || 'Manually reported civic infrastructure issue.',
      category_reasoning: 'Manually entered by citizen.',
      severity: 'Medium',
      confidence_score: 100,
      responsible_department: 'Municipal Ward Office',
      suggested_solution: 'On-site inspection and remediation by municipal team.',
      estimated_urgency: 'Within 7 Days',
      application_language: language,
      whatsapp_application_text: defaultDraft,
      source_type: 'manual',
    };
    setAnalysis(manualResult);
    setEditableText(defaultDraft);
    setIsEditingManual(true);
    setAnalysisError(null);
  };

  const handleSaveReport = async (): Promise<CivicReport | null> => {
    if (!analysis || !imagePreview) return null;
    if (savedReport) return savedReport;

    if (!hasEnoughCredits(loadRewardSession(), REPORT_CREDIT_COST)) {
      setSaveNotice(
        'Not enough daily credits (2 credits required per saved report). Check your Rewards tab.'
      );
      return null;
    }

    setSaving(true);
    setSaveNotice(null);
    const clientRequestId = `req-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

    try {
      const created = await saveComplaintToBackend({
        clientRequestId,
        imageBase64: imagePreview,
        location,
        analysis,
        applicationLanguage: language,
        whatsappApplicationText: editableText,
        status: 'Ready to Share',
      });
      recordReportWithCredits();
      onRewardUpdated();
      setSavedReport(created);
      if (isEmergencyBroadcast) {
        try {
          const rewardProfile = loadRewardSession();
          await broadcastEmergencyAlert({
            reporterName: rewardProfile.citizenName || 'CivicLens Citizen',
            title: analysis.issue_title,
            category: analysis.issue_category,
            description: analysis.issue_description,
            severity: analysis.severity || 'Critical',
            latitude: location.latitude,
            longitude: location.longitude,
            address: location.address,
            ward: location.ward,
            city: location.city,
            state: location.state,
            imageBase64: imagePreview,
          });
          onEmergencyBroadcasted?.();
          setSaveNotice(`Saved (${created.id}) & Broadcasted Nationwide Emergency Alert!`);
        } catch {
          setSaveNotice(`Saved with Tracking ID: ${created.id} (-2 credits)`);
        }
      } else {
        setSaveNotice(`Saved with Tracking ID: ${created.id} (-2 credits)`);
      }
      onReportSaved();
      return created;
    } catch {
      queueOfflineDraft({
        clientRequestId,
        createdAt: new Date().toISOString(),
        imageBase64: imagePreview,
        location,
        analysis,
        applicationLanguage: language,
        whatsappApplicationText: editableText,
        status: 'Draft',
      });
      recordReportWithCredits();
      onRewardUpdated();
      setSaveNotice('Saved to phone session (will sync to cloud when online) (-2 credits).');
      onReportSaved();
      return null;
    } finally {
      setSaving(false);
    }
  };

  const handleOpenWhatsApp = async () => {
    const report = savedReport || (await handleSaveReport());
    const phone = (manualRecipientPhone || location.officialPhone || '').replace(/\D/g, '');
    const encoded = encodeURIComponent(editableText);
    const url = phone ? `https://wa.me/${phone}?text=${encoded}` : `https://wa.me/?text=${encoded}`;

    if (report?.id) {
      try {
        await updateComplaintStatusOnBackend(
          report.id,
          'Opened in WhatsApp',
          'User opened WhatsApp composer.'
        );
        setSavedReport((prev) => (prev ? { ...prev, status: 'Opened in WhatsApp' } : prev));
        onReportSaved();
      } catch {
        // Offline
      }
    }

    setShowWhatsAppConfirm(true);
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const handleConfirmWhatsAppSent = async (didSend: boolean) => {
    setShowWhatsAppConfirm(false);
    if (!savedReport?.id) return;
    const nextStatus: ComplaintStatus = didSend ? 'Submitted (Verified)' : 'Ready to Share';
    try {
      await updateComplaintStatusOnBackend(
        savedReport.id,
        nextStatus,
        didSend
          ? 'Citizen confirmed message was sent via WhatsApp.'
          : 'Citizen indicated message was not sent yet.'
      );
      setSavedReport((prev) => (prev ? { ...prev, status: nextStatus } : prev));
      onReportSaved();
    } catch {
      // Offline
    }
  };

  const handleEmailShare = () => {
    const subject = encodeURIComponent(
      `Civic Issue Report: ${analysis?.issue_title || 'Civic Complaint'} (${location.ward})`
    );
    const body = encodeURIComponent(editableText);
    const to = location.officialEmail || '';
    window.open(`mailto:${to}?subject=${subject}&body=${body}`, '_blank');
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
    } catch {
      // Cancelled
    }
  };

  const handleCopy = async () => {
    await navigator.clipboard.writeText(editableText);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const severityBadgeColor = (sev: string) => {
    switch (sev) {
      case 'Critical':
        return 'bg-red-100 text-red-900 border-red-300';
      case 'High':
        return 'bg-amber-100 text-amber-900 border-amber-300';
      case 'Medium':
        return 'bg-sky-100 text-sky-900 border-sky-300';
      default:
        return 'bg-slate-200 text-slate-800 border-slate-300';
    }
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Left Column */}
      <div className="space-y-6 lg:col-span-5">
        {/* Step 1: Photo */}
        <section className="clay-card p-5">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-zinc-200">
              Step 1 · Photo Evidence
            </span>
            <h2 className="text-lg font-bold text-white">Upload Issue Photograph</h2>
          </div>

          <input
            ref={galleryInputRef}
            type="file"
            accept="image/*"
            onChange={handleFileChange}
            className="hidden"
          />

          {imageProcessing ? (
            <div className="neu-inset mt-4 flex h-52 flex-col items-center justify-center">
              <Loader2 className="h-4 w-4 animate-spin text-white" />
              <p className="mt-2 text-sm font-bold text-zinc-200">Preparing photo...</p>
            </div>
          ) : imagePreview ? (
            <div className="mt-4 space-y-3">
              <div className="neu-inset overflow-hidden p-2">
                <img
                  src={imagePreview}
                  alt="Uploaded civic issue preview"
                  className="block max-h-72 w-full rounded-xl bg-stone-900 object-contain"
                />
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-emerald-300">
                  Photo ready for inspection
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handlePhotoUploadClick}
                    className="clay-btn min-h-[40px] cursor-pointer px-3 py-1.5 text-xs font-bold text-zinc-100"
                  >
                    Change
                  </button>
                  <button
                    type="button"
                    onClick={handleClearImage}
                    className="clay-btn inline-flex min-h-[40px] cursor-pointer items-center gap-1 px-3 py-1.5 text-xs font-bold text-red-700"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Remove
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="neu-inset mt-4 p-5 text-center">
              <p className="text-sm font-bold text-white">
                Upload a clear photo of the public problem
              </p>
              <p className="mt-1 text-xs text-zinc-400">
                Images are validated and compressed before sending to the secure backend.
              </p>
              <div className="mt-4">
                <button
                  type="button"
                  onClick={handlePhotoUploadClick}
                  className="clay-btn-primary flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-2 px-4 py-3 text-sm font-bold"
                >
                  <ImagePlus className="h-4 w-4" />
                  Upload Photo
                </button>
              </div>
            </div>
          )}

          {imageError && <p className="mt-2 text-xs font-bold text-red-700">{imageError}</p>}
        </section>

        {/* Step 2: Location & Authority */}
        <section className="clay-card p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-zinc-200">
                Step 2 · Location & Authority
              </span>
              <h2 className="text-lg font-bold text-white">GPS & Registry Check</h2>
            </div>
            <button
              type="button"
              onClick={handleDetectGps}
              disabled={locating}
              className="clay-btn inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-zinc-200 disabled:opacity-60"
            >
              {locating ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Navigation className="h-4 w-4" />
              )}
              {locating ? 'Locating...' : 'Detect GPS'}
            </button>
          </div>

          {locationError && (
            <p className="mt-2 text-xs font-bold text-red-700">{locationError}</p>
          )}

          <div className="neu-inset mt-4 space-y-3 p-4 text-sm">
            <div className="flex items-start gap-2.5">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-white" />
              <div className="min-w-0">
                <p className="font-bold text-white">{location.address}</p>
                <p className="mt-0.5 font-mono text-xs text-zinc-400">
                  {location.latitude.toFixed(5)}, {location.longitude.toFixed(5)} · {location.ward}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-2.5 border-t border-white/10/70 pt-2.5">
              <Building2 className="mt-0.5 h-4 w-4 shrink-0 text-white" />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-bold text-white">{location.municipalAuthority}</p>
                  <span
                    className={`rounded-lg px-2 py-0.5 text-[10px] font-bold ${
                      location.authorityVerified
                        ? 'bg-emerald-950/40 text-emerald-300'
                        : 'bg-white/5 text-zinc-200'
                    }`}
                  >
                    {location.authorityVerified ? 'Verified Registry' : 'Unverified'}
                  </span>
                </div>
                {(manualRecipientPhone || location.officialPhone) && (
                  <div className="mt-2.5 flex flex-col gap-2.5 rounded-xl border border-emerald-500/30 bg-emerald-950/40 p-3 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-300">
                        Municipal Support / WhatsApp
                      </p>
                      <p className="font-mono text-sm font-bold text-emerald-950">
                        +{(manualRecipientPhone || location.officialPhone || '').replace(/\D/g, '')}
                      </p>
                    </div>
                    <div className="grid grid-cols-2 gap-2 sm:flex sm:items-center">
                      <button
                        type="button"
                        onClick={async () => {
                          const num = `+${(manualRecipientPhone || location.officialPhone || '').replace(/\D/g, '')}`;
                          await navigator.clipboard.writeText(num);
                          setCopied(true);
                          setTimeout(() => setCopied(false), 1800);
                        }}
                        className="clay-btn inline-flex min-h-[42px] cursor-pointer items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-bold text-zinc-100"
                        title="Copy municipal number"
                      >
                        <Copy className="h-3.5 w-3.5" />
                        Copy
                      </button>
                      <a
                        href={`https://wa.me/${(manualRecipientPhone || location.officialPhone || '').replace(/\D/g, '')}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="clay-btn-whatsapp inline-flex min-h-[42px] items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-bold"
                        title="Open municipal WhatsApp chat"
                      >
                        <Send className="h-3.5 w-3.5" />
                        Open Chat
                      </a>
                    </div>
                  </div>
                )}
                {!location.officialPhone && location.city && (
                  <div className="mt-1.5 flex flex-wrap gap-2">
                    <a
                      href={`https://www.google.com/search?q=${encodeURIComponent(
                        `${location.municipalAuthority} official WhatsApp grievance helpline number`
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="clay-btn inline-flex min-h-[32px] items-center px-2.5 py-1 text-[11px] font-bold text-zinc-100"
                    >
                      Find Official Helpline
                    </a>
                    {location.officialPortalUrl && (
                      <a
                        href={location.officialPortalUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="clay-btn inline-flex min-h-[32px] items-center px-2.5 py-1 text-[11px] font-bold text-zinc-100"
                      >
                        CPGRAMS Portal
                      </a>
                    )}
                  </div>
                )}
                {location.authorityNotice && (
                  <p className="mt-1 text-[11px] text-zinc-400">{location.authorityNotice}</p>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowLocationEdit((v) => !v)}
              className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 text-xs font-bold text-white hover:text-zinc-100"
            >
              <Edit3 className="h-3.5 w-3.5" />
              {showLocationEdit ? 'Hide Manual Location / Contact' : 'Correct Location or Add Official Contact'}
              {showLocationEdit ? (
                <ChevronUp className="h-3.5 w-3.5" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5" />
              )}
            </button>

            {showLocationEdit && (
              <div className="space-y-3 border-t border-white/10/70 pt-3">
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={manualLat}
                    onChange={(e) => setManualLat(e.target.value)}
                    placeholder="Latitude"
                    className="min-h-[38px] rounded-xl border border-white/10 bg-white px-2.5 py-1.5 font-mono text-xs text-white"
                  />
                  <input
                    type="text"
                    value={manualLng}
                    onChange={(e) => setManualLng(e.target.value)}
                    placeholder="Longitude"
                    className="min-h-[38px] rounded-xl border border-white/10 bg-white px-2.5 py-1.5 font-mono text-xs text-white"
                  />
                </div>
                <button
                  type="button"
                  onClick={handleApplyManualCoords}
                  className="clay-btn min-h-[38px] w-full cursor-pointer px-3 py-1.5 text-xs font-bold text-zinc-100"
                >
                  Lookup Coordinates
                </button>
                <div>
                  <label className="mb-1 block text-[11px] font-bold text-zinc-200">
                    Edit Address
                  </label>
                  <input
                    type="text"
                    value={location.address}
                    onChange={(e) =>
                      setLocation((prev) => ({ ...prev, address: e.target.value }))
                    }
                    className="min-h-[38px] w-full rounded-xl border border-white/10 bg-white px-2.5 py-1.5 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-bold text-zinc-200">
                    Verified Department WhatsApp Number (Optional)
                  </label>
                  <input
                    type="tel"
                    value={manualRecipientPhone}
                    onChange={(e) => setManualRecipientPhone(e.target.value)}
                    placeholder="e.g. 9198XXXXXXXX"
                    className="min-h-[38px] w-full rounded-xl border border-white/10 bg-white px-2.5 py-1.5 font-mono text-xs text-white"
                  />
                </div>
              </div>
            )}
          </div>
        </section>

        {/* Step 3: Language & Analyze */}
        <section className="clay-card p-5 space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="lang-select"
                className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-zinc-200"
              >
                <Globe className="h-3.5 w-3.5 text-white" />
                Complaint Language
              </label>
              <select
                id="lang-select"
                value={language}
                onChange={(e) => handleLanguageChange(e.target.value)}
                className="neu-inset min-h-[44px] w-full cursor-pointer px-3 py-2 text-sm font-bold text-white outline-none"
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
                className="mb-1.5 block text-xs font-bold text-zinc-200"
              >
                Citizen Note (Optional)
              </label>
              <input
                id="citizen-note"
                type="text"
                value={citizenNote}
                onChange={(e) => setCitizenNote(e.target.value)}
                placeholder="e.g., Near primary school"
                className="neu-inset min-h-[44px] w-full px-3 py-2 text-sm text-white outline-none"
              />
            </div>
          </div>

          {analysisError && (
            <div className="space-y-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-bold text-red-800">
              <div className="flex items-start gap-2">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{analysisError}</span>
              </div>
              <div className="flex flex-wrap gap-2 pt-1">
                <button
                  type="button"
                  onClick={handleAnalyze}
                  className="clay-btn inline-flex min-h-[36px] cursor-pointer items-center gap-1 px-3 py-1 text-xs font-bold text-zinc-100"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Retry Analysis
                </button>
                <button
                  type="button"
                  onClick={handleStartManualEntry}
                  className="clay-btn inline-flex min-h-[36px] cursor-pointer items-center gap-1 px-3 py-1 text-xs font-bold text-zinc-100"
                >
                  <Edit3 className="h-3.5 w-3.5" />
                  Enter Issue Manually
                </button>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
            <button
              type="button"
              onClick={handleAnalyze}
              disabled={analyzing}
              className="clay-btn-primary flex min-h-[48px] cursor-pointer items-center justify-center gap-2 px-4 py-3 text-sm font-bold disabled:opacity-60 sm:col-span-2"
            >
              {analyzing ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Analyzing via Secure Backend...
                </>
              ) : (
                <>
                  <ScanSearch className="h-4 w-4" />
                  Analyze Issue Photo
                </>
              )}
            </button>
            <button
              type="button"
              onClick={handleStartManualEntry}
              className="clay-btn flex min-h-[48px] cursor-pointer items-center justify-center gap-1.5 px-3 py-3 text-xs font-bold text-zinc-100"
            >
              <Edit3 className="h-3.5 w-3.5" />
              Manual Entry
            </button>
          </div>
        </section>
      </div>

      {/* Right Column: Structured Result & Honest Dispatch */}
      <div className="lg:col-span-7">
        <section className="clay-card flex h-full flex-col p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-4">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-zinc-200">
                Step 4 · Review, Save & Share
              </span>
              <h2 className="text-xl font-bold text-white">
                Structured Assessment & Dispatch
              </h2>
            </div>
            {analysis && (
              <span
                className={`rounded-lg px-3 py-1 text-xs font-bold ${
                  analysis.source_type === 'ai-generated'
                    ? 'bg-emerald-950/40 text-emerald-300'
                    : 'bg-white/5 text-zinc-200'
                }`}
              >
                {analysis.source_type === 'ai-generated' ? 'Smart Analysis' : 'Manually Entered'}
              </span>
            )}
          </div>

          {!analysis ? (
            <div className="flex flex-1 flex-col items-center justify-center py-14 text-center">
              <div className="neu-inset flex h-16 w-16 items-center justify-center text-zinc-400">
                <ShieldAlert className="h-4 w-4" />
              </div>
              <h3 className="mt-4 text-base font-bold text-white">
                No Assessment Yet
              </h3>
              <p className="mt-1.5 max-w-md text-sm text-zinc-400">
                Upload a photo and detect your GPS location, then run <strong>Analyze Issue Photo</strong> (via our secure backend) or choose <strong>Manual Entry</strong>.
              </p>
            </div>
          ) : !analysis.is_valid_civic_issue ? (
            <div className="my-8 space-y-3 rounded-2xl border border-red-200 bg-red-50 p-6">
              <div className="flex items-start gap-3">
                <FileWarning className="h-6 w-6 shrink-0 text-red-700" />
                <div>
                  <h3 className="text-base font-bold text-red-950">
                    Image Not Recognized as a Civic Issue
                  </h3>
                  <p className="mt-1 text-sm text-red-800">
                    {analysis.rejection_reason ||
                      'The uploaded photograph appears blurry or unrelated to public infrastructure.'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleStartManualEntry}
                className="clay-btn inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-zinc-100"
              >
                <Edit3 className="h-3.5 w-3.5" />
                Override & Enter Manually
              </button>
            </div>
          ) : (
            <div className="mt-5 flex flex-1 flex-col space-y-5">
              {/* Structured Classification Card */}
              <div className="neu-inset space-y-3 p-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-zinc-400">
                      {analysis.issue_category} · {analysis.responsible_department}
                    </p>
                    <h3 className="mt-0.5 text-lg font-bold text-white">
                      {analysis.issue_title}
                    </h3>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`rounded-lg border px-2.5 py-1 text-xs font-bold ${severityBadgeColor(
                        analysis.severity
                      )}`}
                    >
                      {analysis.severity}
                    </span>
                    <span className="rounded-lg border border-[var(--cl-line)] bg-[var(--cl-card)] px-2.5 py-1 font-mono text-xs font-bold text-[var(--cl-ink)]">
                      {analysis.confidence_score}% Confidence
                    </span>
                    <button
                      type="button"
                      onClick={() => setIsEditingManual((v) => !v)}
                      className="clay-btn inline-flex min-h-[32px] cursor-pointer items-center gap-1 px-2.5 py-1 text-xs font-bold text-zinc-100"
                    >
                      <Edit3 className="h-3 w-3" />
                      {isEditingManual ? 'Done Editing' : 'Correct'}
                    </button>
                  </div>
                </div>

                {isEditingManual ? (
                  <div className="grid grid-cols-1 gap-2.5 border-t border-white/10 pt-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-[11px] font-bold text-zinc-200">
                        Category
                      </label>
                      <select
                        value={analysis.issue_category}
                        onChange={(e) =>
                          setAnalysis({
                            ...analysis,
                            issue_category: e.target.value,
                            source_type: 'manual',
                          })
                        }
                        className="min-h-[38px] w-full rounded-xl border border-[var(--cl-line)] bg-[var(--cl-card)] px-2.5 text-xs font-bold text-[var(--cl-ink)]"
                      >
                        {SUPPORTED_CATEGORIES.map((cat) => (
                          <option key={cat} value={cat}>
                            {cat}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-bold text-zinc-200">
                        Severity
                      </label>
                      <select
                        value={analysis.severity}
                        onChange={(e) =>
                          setAnalysis({
                            ...analysis,
                            severity: e.target.value as SeverityLevel,
                            source_type: 'manual',
                          })
                        }
                        className="min-h-[38px] w-full rounded-xl border border-[var(--cl-line)] bg-[var(--cl-card)] px-2.5 text-xs font-bold text-[var(--cl-ink)]"
                      >
                        <option value="Low">Low</option>
                        <option value="Medium">Medium</option>
                        <option value="High">High</option>
                        <option value="Critical">Critical</option>
                      </select>
                    </div>
                    <div className="sm:col-span-2">
                      <label className="mb-1 block text-[11px] font-bold text-zinc-200">
                        Issue Title
                      </label>
                      <input
                        type="text"
                        value={analysis.issue_title}
                        onChange={(e) =>
                          setAnalysis({
                            ...analysis,
                            issue_title: e.target.value,
                            source_type: 'manual',
                          })
                        }
                        className="min-h-[38px] w-full rounded-xl border border-white/10 bg-white px-2.5 text-xs text-white"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="mb-1 block text-[11px] font-bold text-zinc-200">
                        Responsible Department
                      </label>
                      <input
                        type="text"
                        value={analysis.responsible_department}
                        onChange={(e) =>
                          setAnalysis({
                            ...analysis,
                            responsible_department: e.target.value,
                            source_type: 'manual',
                          })
                        }
                        className="min-h-[38px] w-full rounded-xl border border-white/10 bg-white px-2.5 text-xs text-white"
                      />
                    </div>
                  </div>
                ) : (
                  <>
                    <p className="text-sm leading-relaxed text-white">
                      {analysis.issue_description}
                    </p>
                    <div className="grid grid-cols-1 gap-2 border-t border-white/10 pt-2.5 text-xs text-zinc-200 sm:grid-cols-2">
                      <div>
                        <strong>Why selected:</strong> {analysis.category_reasoning}
                      </div>
                      <div>
                        <strong>Suggested action ({analysis.estimated_urgency}):</strong>{' '}
                        {analysis.suggested_solution}
                      </div>
                    </div>
                  </>
                )}
              </div>

              {/* Editable Application */}
              <div className="flex flex-1 flex-col">
                <div className="mb-1.5 flex items-center justify-between">
                  <label
                    htmlFor="whatsapp-draft"
                    className="text-xs font-bold uppercase tracking-wider text-zinc-200"
                  >
                    Complaint Draft ({analysis.application_language})
                  </label>
                  <button
                    type="button"
                    onClick={handleCopy}
                    className="clay-btn inline-flex min-h-[36px] cursor-pointer items-center gap-1 px-3 py-1 text-xs font-bold text-zinc-100"
                  >
                    {copied ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-300" />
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
                  rows={6}
                  className="neu-inset w-full p-3 text-sm leading-relaxed text-[var(--cl-ink)] outline-none"
                />
              </div>

              {/* Nationwide Emergency Broadcast Option */}
              <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-red-500/35 bg-red-500/10 p-3.5">
                <input
                  type="checkbox"
                  checked={isEmergencyBroadcast}
                  onChange={(e) => setIsEmergencyBroadcast(e.target.checked)}
                  className="mt-1 h-4 w-4 accent-red-600"
                />
                <div className="text-xs">
                  <p className="font-bold text-red-700 dark:text-red-300">
                    Enable Nationwide Emergency Broadcast
                  </p>
                  <p className="mt-0.5 text-[var(--cl-ink-2)]">
                    Notifies other CivicLens phones across India. Responders can tap Interested to view full case details and share live map locations with you.
                  </p>
                </div>
              </label>

              {saveNotice && (
                <div className="flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-950/40 px-3.5 py-2.5 text-xs font-bold text-emerald-300">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-300" />
                  <span>{saveNotice}</span>
                </div>
              )}

              {showWhatsAppConfirm && savedReport && (
                <div className="rounded-xl border border-white/15 bg-white/5 p-4 text-xs text-amber-950">
                  <p className="font-bold">
                    Confirm WhatsApp Submission ({savedReport.id})
                  </p>
                  <p className="mt-1">
                    Opening WhatsApp does not automatically submit a government complaint. Did you finish sending the message?
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => handleConfirmWhatsAppSent(true)}
                      className="clay-btn-whatsapp min-h-[38px] cursor-pointer px-3.5 py-1.5 text-xs font-bold"
                    >
                      Yes, I Sent It
                    </button>
                    <button
                      type="button"
                      onClick={() => handleConfirmWhatsAppSent(false)}
                      className="clay-btn min-h-[38px] cursor-pointer px-3.5 py-1.5 text-xs font-bold text-zinc-100"
                    >
                      Not Yet
                    </button>
                  </div>
                </div>
              )}

              <p className="text-[11px] text-zinc-400">
                {manualRecipientPhone || location.officialPhone
                  ? `WhatsApp target: +${(manualRecipientPhone || location.officialPhone || '').replace(/\D/g, '')} (${location.municipalAuthority}).`
                  : 'No local municipal WhatsApp number found for this town. You can add one in Step 2 or pick a recipient in WhatsApp.'}
              </p>

              <div className="flex flex-col gap-3 sm:flex-row">
                <button
                  type="button"
                  onClick={handleSaveReport}
                  disabled={saving || Boolean(savedReport)}
                  className="clay-btn-dark flex min-h-[48px] cursor-pointer items-center justify-center gap-2 px-4 py-3 text-xs font-bold disabled:opacity-60"
                >
                  {saving ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <CheckCircle2 className="h-4 w-4" />
                  )}
                  {savedReport ? `Saved (${savedReport.id})` : 'Save Report'}
                </button>

                <button
                  type="button"
                  onClick={handleOpenWhatsApp}
                  className="clay-btn-whatsapp flex min-h-[48px] flex-1 cursor-pointer items-center justify-center gap-2 px-5 py-3 text-sm font-bold"
                >
                  <Send className="h-4 w-4" />
                  {manualRecipientPhone || location.officialPhone
                    ? `Send to ${location.municipalAuthority.split('(')[0].trim()} on WhatsApp`
                    : 'Open in WhatsApp'}
                </button>

                <button
                  type="button"
                  onClick={handleEmailShare}
                  className="clay-btn inline-flex min-h-[48px] cursor-pointer items-center justify-center gap-1.5 px-4 py-3 text-xs font-bold text-zinc-100"
                >
                  <Mail className="h-4 w-4" />
                  Email
                </button>

                {typeof navigator !== 'undefined' && 'share' in navigator && (
                  <button
                    type="button"
                    onClick={handleNativeShare}
                    className="clay-btn inline-flex min-h-[48px] cursor-pointer items-center justify-center gap-1.5 px-4 py-3 text-xs font-bold text-zinc-100"
                  >
                    <Share2 className="h-4 w-4" />
                    Share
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

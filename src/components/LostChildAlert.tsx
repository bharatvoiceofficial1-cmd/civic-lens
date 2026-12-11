import {
  AlertTriangle,
  Check,
  Copy,
  Globe,
  ImagePlus,
  Loader2,
  MapPin,
  PhoneCall,
  Send,
  Share2,
  ShieldAlert,
  Sparkles,
  Trash2,
  UserCheck,
} from 'lucide-react';
import { useRef, useState } from 'react';
import { analyzeMissingChildViaBackend } from '../services/openMindAiService';
import { consumeScanCredit } from '../services/rewardService';
import type { CivicLocation, MissingChildAlertResult } from '../types/civic';
import { processImageFile, tryNativePhotoCapture } from '../utils/imageProcessor';

interface LostChildAlertProps {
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

export function LostChildAlert({
  savedLocation,
  onOpenLocationModal,
  onRewardUpdated,
}: LostChildAlertProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [imagePreview, setImagePreview] = useState('');
  const [imageMimeType, setImageMimeType] = useState('image/jpeg');
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imageProcessing, setImageProcessing] = useState(false);
  const [imageError, setImageError] = useState<string | null>(null);

  const [childDetails, setChildDetails] = useState('');
  const [language, setLanguage] = useState(
    () => localStorage.getItem('civiclens_lang') || 'English'
  );

  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<MissingChildAlertResult | null>(null);
  const [editableLetter, setEditableLetter] = useState('');
  const [editableParagraph, setEditableParagraph] = useState('');
  const [copiedLetter, setCopiedLetter] = useState(false);
  const [copiedParagraph, setCopiedParagraph] = useState(false);
  const [copiedNumber, setCopiedNumber] = useState(false);

  const handleUploadClick = async () => {
    setImageError(null);
    try {
      const nativeResult = await tryNativePhotoCapture('gallery');
      if (nativeResult) {
        setImagePreview(nativeResult.dataUrl);
        setImageMimeType(nativeResult.mimeType);
        setImageFile(null);
        setResult(null);
        setError(null);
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
    setResult(null);
    setError(null);
    setImageFile(file);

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

  const handleGenerateAlert = async () => {
    if (!imagePreview) {
      setError('Please upload a photograph of the lost child first.');
      return;
    }

    setAnalyzing(true);
    setError(null);

    try {
      const res = await analyzeMissingChildViaBackend({
        imageBase64: imagePreview,
        mimeType: imageMimeType,
        childDetails:
          childDetails.trim() ||
          'Child does not know their name, parents name, or phone number.',
        location: savedLocation,
        language,
      });
      consumeScanCredit();
      onRewardUpdated();
      setResult(res);
      setEditableLetter(res.police_application_letter || '');
      setEditableParagraph(res.whatsapp_alert_text || '');
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to generate police alert. Please retry.'
      );
    } finally {
      setAnalyzing(false);
    }
  };

  const handleOpenWhatsApp112 = () => {
    const msg = editableParagraph || editableLetter;
    const url = `https://wa.me/91112?text=${encodeURIComponent(msg)}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const handleShareAll = async () => {
    if (!navigator.share) return;
    try {
      const shareData: ShareData = {
        title: 'Urgent Lost Child Alert (112)',
        text: `${editableParagraph}\n\n${editableLetter}`,
      };
      if (imageFile && navigator.canShare?.({ files: [imageFile] })) {
        shareData.files = [imageFile];
      }
      await navigator.share(shareData);
    } catch {
      // Cancelled
    }
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Left: Photo + Child Info */}
      <div className="space-y-6 lg:col-span-5">
        <section className="clay-card p-5">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-red-700">
              SafeGuard AI · Emergency 112
            </span>
            <h2 className="text-lg font-bold text-[#2B1D19]">Upload Lost Child Photo</h2>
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
                  alt="Lost child photograph"
                  className="block max-h-64 w-full rounded-xl bg-stone-900 object-contain"
                />
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-emerald-800">Photo ready</span>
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
                      setResult(null);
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
                Upload photo to alert Police (112)
              </p>
              <p className="mt-1 text-xs text-[#6D4C41]">
                AI inspects clothing, appearance, and combines it with whatever details the child shared.
              </p>
              <button
                type="button"
                onClick={handleUploadClick}
                className="clay-btn-primary mt-4 flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-2 px-4 py-3 text-sm font-bold"
              >
                <ImagePlus className="h-4 w-4" />
                Upload Child Photo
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
                {savedLocation ? savedLocation.address : 'Location not set'}
              </span>
            </div>
            <button
              type="button"
              onClick={onOpenLocationModal}
              className="clay-btn min-h-[34px] shrink-0 cursor-pointer px-3 py-1 text-xs font-bold text-[#3E2723]"
            >
              Change
            </button>
          </div>

          <div>
            <label
              htmlFor="child-details"
              className="mb-1.5 block text-xs font-bold text-[#4E342E]"
            >
              Information Gathered from Child / Observations
            </label>
            <textarea
              id="child-details"
              rows={4}
              value={childDetails}
              onChange={(e) => setChildDetails(e.target.value)}
              placeholder="Example: Child does not know name or parent phone. Wearing blue shirt, speaks Hindi, found near railway station gate 2."
              className="neu-inset w-full p-3 text-sm text-[#2B1D19] outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="child-lang"
              className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-[#4E342E]"
            >
              <Globe className="h-3.5 w-3.5 text-[#5D3A2E]" />
              Application &amp; Alert Language
            </label>
            <select
              id="child-lang"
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

          {error && (
            <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-bold text-red-800">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="button"
            onClick={handleGenerateAlert}
            disabled={analyzing}
            className="clay-btn-primary flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-2 px-5 py-3 text-sm font-bold disabled:opacity-60"
          >
            {analyzing ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Scanning Photo &amp; Drafting Police Alert...
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" />
                Scan Photo &amp; Draft 112 Alert
              </>
            )}
          </button>
        </section>
      </div>

      {/* Right: Generated Application, Paragraph & 112 Police Dispatch */}
      <div className="lg:col-span-7">
        <section className="clay-card flex h-full flex-col p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-300/60 pb-4">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-red-700">
                Police Dispatch · 112 &amp; Childline 1098
              </span>
              <h2 className="text-xl font-bold text-[#2B1D19]">
                Police Application &amp; Alert Paragraph
              </h2>
            </div>
            <div className="flex items-center gap-2">
              <a
                href="tel:112"
                className="clay-btn inline-flex min-h-[38px] items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-red-700"
              >
                <PhoneCall className="h-3.5 w-3.5" />
                Call 112
              </a>
              <a
                href="tel:1098"
                className="clay-btn inline-flex min-h-[38px] items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-[#3E2723]"
              >
                <PhoneCall className="h-3.5 w-3.5" />
                1098 Childline
              </a>
            </div>
          </div>

          {!result ? (
            <div className="flex flex-1 flex-col items-center justify-center py-14 text-center">
              <div className="neu-inset flex h-16 w-16 items-center justify-center text-[#6D4C41]">
                <UserCheck className="h-7 w-7" />
              </div>
              <h3 className="mt-4 text-base font-bold text-[#2B1D19]">
                Ready to Draft Emergency Police Alert
              </h3>
              <p className="mt-1.5 max-w-md text-sm text-[#6D4C41]">
                Upload the child’s photograph and enter any details gathered. AI will prepare a formal police application letter, alert paragraph, and a direct WhatsApp link to <strong>112</strong>.
              </p>
            </div>
          ) : !result.is_valid_photo ? (
            <div className="mt-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-900">
              <strong>Photo Not Recognized:</strong>{' '}
              {result.rejection_reason || 'Please upload a clearer photograph.'}
            </div>
          ) : (
            <div className="mt-5 space-y-5">
              {/* Visual Summary */}
              <div className="neu-inset space-y-2 p-4 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="rounded-lg bg-red-100 px-2.5 py-1 font-bold text-red-900">
                    {result.urgency_level}
                  </span>
                  <span className="font-mono font-bold text-[#4E342E]">
                    {result.approximate_age_range}
                  </span>
                </div>
                <p className="text-[#2B1D19]">
                  <strong>Observed Appearance:</strong> {result.observed_appearance}
                </p>
                <p className="text-[#2B1D19]">
                  <strong>Gathered Information:</strong> {result.gathered_information_summary}
                </p>
              </div>

              {/* 112 Police Official Number Card */}
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-800">
                    India Emergency Police Helpline
                  </p>
                  <p className="font-mono text-sm font-bold text-emerald-950">
                    112 (+91 112)
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={async () => {
                      await navigator.clipboard.writeText('112');
                      setCopiedNumber(true);
                      setTimeout(() => setCopiedNumber(false), 1800);
                    }}
                    className="clay-btn inline-flex min-h-[36px] cursor-pointer items-center gap-1 px-3 py-1 text-xs font-bold text-[#3E2723]"
                  >
                    {copiedNumber ? <Check className="h-3.5 w-3.5 text-emerald-700" /> : <Copy className="h-3.5 w-3.5" />}
                    {copiedNumber ? 'Copied' : 'Copy 112'}
                  </button>
                  <button
                    type="button"
                    onClick={handleOpenWhatsApp112}
                    className="clay-btn-whatsapp inline-flex min-h-[36px] cursor-pointer items-center gap-1 px-3 py-1 text-xs font-bold"
                  >
                    <Send className="h-3.5 w-3.5" />
                    WhatsApp 112
                  </button>
                </div>
              </div>

              {/* Paragraph Alert */}
              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label className="text-xs font-bold uppercase tracking-wider text-[#4E342E]">
                    WhatsApp Alert Paragraph
                  </label>
                  <button
                    type="button"
                    onClick={async () => {
                      await navigator.clipboard.writeText(editableParagraph);
                      setCopiedParagraph(true);
                      setTimeout(() => setCopiedParagraph(false), 1800);
                    }}
                    className="clay-btn inline-flex min-h-[34px] cursor-pointer items-center gap-1 px-2.5 py-1 text-xs font-bold text-[#3E2723]"
                  >
                    {copiedParagraph ? <Check className="h-3.5 w-3.5 text-emerald-700" /> : <Copy className="h-3.5 w-3.5" />}
                    {copiedParagraph ? 'Copied' : 'Copy'}
                  </button>
                </div>
                <textarea
                  rows={5}
                  value={editableParagraph}
                  onChange={(e) => setEditableParagraph(e.target.value)}
                  className="neu-inset w-full p-3.5 text-sm leading-relaxed text-[#2B1D19] outline-none"
                />
              </div>

              {/* Formal Police Application Letter */}
              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label className="text-xs font-bold uppercase tracking-wider text-[#4E342E]">
                    Formal Police Application Letter
                  </label>
                  <button
                    type="button"
                    onClick={async () => {
                      await navigator.clipboard.writeText(editableLetter);
                      setCopiedLetter(true);
                      setTimeout(() => setCopiedLetter(false), 1800);
                    }}
                    className="clay-btn inline-flex min-h-[34px] cursor-pointer items-center gap-1 px-2.5 py-1 text-xs font-bold text-[#3E2723]"
                  >
                    {copiedLetter ? <Check className="h-3.5 w-3.5 text-emerald-700" /> : <Copy className="h-3.5 w-3.5" />}
                    {copiedLetter ? 'Copied' : 'Copy'}
                  </button>
                </div>
                <textarea
                  rows={7}
                  value={editableLetter}
                  onChange={(e) => setEditableLetter(e.target.value)}
                  className="neu-inset w-full p-3.5 text-sm leading-relaxed text-[#2B1D19] outline-none"
                />
              </div>

              <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-[11px] text-amber-950">
                <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
                <span>
                  If 112 WhatsApp is unavailable in your state, tap <strong>Call 112</strong>, <strong>1098 Childline</strong>, or <strong>Share Photo + Alert</strong> to send directly to your nearest police station.
                </span>
              </div>

              <div className="flex flex-col gap-3 sm:flex-row">
                <button
                  type="button"
                  onClick={handleOpenWhatsApp112}
                  className="clay-btn-whatsapp flex min-h-[48px] flex-1 cursor-pointer items-center justify-center gap-2 px-5 py-3 text-sm font-bold"
                >
                  <Send className="h-4 w-4" />
                  Open WhatsApp Chat (112)
                </button>
                {typeof navigator !== 'undefined' && 'share' in navigator && (
                  <button
                    type="button"
                    onClick={handleShareAll}
                    className="clay-btn inline-flex min-h-[48px] cursor-pointer items-center justify-center gap-2 px-4 py-3 text-sm font-bold text-[#3E2723]"
                  >
                    <Share2 className="h-4 w-4" />
                    Share Photo + Alert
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

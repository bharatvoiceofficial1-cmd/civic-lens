import {
  AlertTriangle,
  Camera,
  Check,
  CheckCircle2,
  Copy,
  Globe,
  ImagePlus,
  Loader2,
  ShieldAlert,
  ShieldCheck,
  Share2,
  Trash2,
  Utensils,
} from 'lucide-react';
import { useRef, useState } from 'react';
import { analyzeFoodFssaiViaBackend } from '../services/openMindAiService';
import {
  consumeScanCredit,
  hasEnoughCredits,
  loadRewardSession,
  SCAN_CREDIT_COST,
} from '../services/rewardService';
import type { FoodFssaiAnalysisResult } from '../types/civic';
import { processImageFile } from '../utils/imageProcessor';

interface FoodFssaiScannerProps {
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

export function FoodFssaiScanner({ onRewardUpdated }: FoodFssaiScannerProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const cameraInputRef = useRef<HTMLInputElement | null>(null);
  const [imagePreview, setImagePreview] = useState('');
  const [imageMimeType, setImageMimeType] = useState('image/jpeg');
  const [barcodeInput, setBarcodeInput] = useState('');
  const [language, setLanguage] = useState('English');
  const [processing, setProcessing] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<FoodFssaiAnalysisResult | null>(null);
  const [copied, setCopied] = useState(false);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setProcessing(true);
    setError(null);
    setResult(null);
    try {
      const processed = await processImageFile(file);
      setImagePreview(processed.dataUrl);
      setImageMimeType(processed.mimeType);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to process photo.');
    } finally {
      setProcessing(false);
      e.target.value = '';
    }
  };

  const handleCheckFood = async () => {
    if (!imagePreview && !barcodeInput.trim()) {
      setError('Upload a photo of the food pack (ingredients / expiry / FSSAI) or enter its barcode.');
      return;
    }
    if (!hasEnoughCredits(loadRewardSession(), SCAN_CREDIT_COST)) {
      setError('Daily credit limit reached. Earn Junior/Senior Civic Sevak status for more credits.');
      return;
    }
    setAnalyzing(true);
    setError(null);
    try {
      const res = await analyzeFoodFssaiViaBackend({
        imageBase64: imagePreview || undefined,
        mimeType: imageMimeType,
        barcode: barcodeInput.trim() || undefined,
        language,
      });
      consumeScanCredit();
      onRewardUpdated();
      setResult(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Food & FSSAI check failed. Please retry.');
    } finally {
      setAnalyzing(false);
    }
  };

  const buildShareText = (r: FoodFssaiAnalysisResult) =>
    [
      `Food Check: ${r.product_name} (${r.brand})`,
      `Usability: ${r.is_still_usable ? 'Still Usable' : 'DO NOT USE / Expired'} — ${r.usability_verdict}`,
      `Date Found: ${r.mfg_or_expiry_found}`,
      `FSSAI: ${r.fssai_license_number ? `${r.fssai_license_number} (${r.fssai_status})` : r.fssai_status}`,
      `Safety Verdict: ${r.overall_safety}`,
      `Ingredients: ${r.ingredients_summary}`,
      `Sugar / Additives: ${r.sugar_sodium_alert}`,
      `Allergens: ${r.allergen_warnings}`,
      `Child Safety: ${r.child_safety_note}`,
    ].join('\n');

  return (
    <div className="mx-auto grid max-w-5xl grid-cols-1 gap-6 lg:grid-cols-12">
      <div className="space-y-5 lg:col-span-5">
        <section className="clay-card space-y-4 p-5">
          <div>
            <span className="font-mono text-xs font-bold uppercase tracking-wider text-[var(--cl-leaf-strong)]">
              Packaged Food &amp; FSSAI Checker
            </span>
            <h2 className="font-display text-lg font-bold text-[var(--cl-ink)]">
              Check Label, Expiry &amp; FSSAI
            </h2>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleFileChange}
            className="hidden"
          />
          <input
            ref={cameraInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            onChange={handleFileChange}
            className="hidden"
          />

          {processing ? (
            <div className="neu-inset flex h-44 flex-col items-center justify-center">
              <Loader2 className="h-5 w-5 animate-spin text-[var(--cl-leaf-strong)]" />
              <p className="mt-2 text-xs font-semibold text-[var(--cl-ink-2)]">Preparing photo...</p>
            </div>
          ) : imagePreview ? (
            <div className="space-y-2.5">
              <div className="neu-inset overflow-hidden p-2">
                <img
                  src={imagePreview}
                  alt="Packaged food label"
                  className="block max-h-56 w-full rounded-xl object-contain"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="clay-btn cursor-pointer px-3 py-1.5 text-xs font-bold"
                >
                  Change Photo
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setImagePreview('');
                    setResult(null);
                  }}
                  className="clay-btn inline-flex cursor-pointer items-center gap-1 px-3 py-1.5 text-xs font-bold text-red-600"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Remove
                </button>
              </div>
            </div>
          ) : (
            <div className="neu-inset p-5 text-center">
              <p className="text-sm font-bold text-[var(--cl-ink)]">
                Scan or Upload Back of Product
              </p>
              <p className="mt-1 text-xs text-[var(--cl-ink-2)]">
                No FSSAI license number needed — just scan or upload the back of the pack to check FSSAI, Mfg/Expiry usability, sugar, allergens &amp; child safety.
              </p>
              <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => cameraInputRef.current?.click()}
                  className="clay-btn-primary flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 px-3 py-2.5 text-xs font-bold"
                >
                  <Camera className="h-4 w-4" />
                  Scan Back of Pack
                </button>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="clay-btn flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 px-3 py-2.5 text-xs font-bold"
                >
                  <ImagePlus className="h-4 w-4" />
                  Upload Photo
                </button>
              </div>
            </div>
          )}

          <div>
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[var(--cl-ink-2)]">
              Barcode Number (Optional)
            </label>
            <input
              type="text"
              inputMode="numeric"
              value={barcodeInput}
              onChange={(e) => setBarcodeInput(e.target.value)}
              placeholder="e.g., 8901058852493"
              className="neu-inset min-h-[42px] w-full px-3.5 py-2 font-mono text-sm text-[var(--cl-ink)] outline-none"
            />
          </div>

          <div>
            <label className="mb-1.5 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[var(--cl-ink-2)]">
              <Globe className="h-3.5 w-3.5" />
              Language
            </label>
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              className="neu-inset min-h-[42px] w-full px-3 py-2 text-sm font-semibold text-[var(--cl-ink)] outline-none"
            >
              {LANGUAGES.map((lang) => (
                <option key={lang} value={lang}>
                  {lang}
                </option>
              ))}
            </select>
          </div>

          {error && (
            <div className="flex items-start gap-2 rounded-xl border border-red-300 bg-red-50 p-3 text-xs font-bold text-red-800">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="button"
            onClick={handleCheckFood}
            disabled={analyzing}
            className="clay-btn-primary flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-2 px-5 py-3 text-sm font-bold disabled:opacity-60"
          >
            {analyzing ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Inspecting Food &amp; FSSAI...
              </>
            ) : (
              <>
                <Utensils className="h-4 w-4" />
                Verify Usability &amp; FSSAI
              </>
            )}
          </button>
        </section>
      </div>

      <div className="lg:col-span-7">
        <section className="clay-card flex h-full flex-col p-5 sm:p-6">
          <div className="border-b border-[var(--cl-line)] pb-4">
            <span className="font-mono text-xs font-bold uppercase tracking-wider text-[var(--cl-leaf-strong)]">
              Food Safety &amp; Usability Report
            </span>
            <h2 className="font-display text-xl font-bold text-[var(--cl-ink)]">
              FSSAI, Expiry &amp; Nutrition Check
            </h2>
          </div>

          {!result ? (
            <div className="flex flex-1 flex-col items-center justify-center py-14 text-center">
              <div className="neu-inset flex h-14 w-14 items-center justify-center text-[var(--cl-ink-2)]">
                <ShieldCheck className="h-6 w-6" />
              </div>
              <h3 className="mt-4 text-base font-bold text-[var(--cl-ink)]">
                Verify if packaged food is still usable
              </h3>
              <p className="mt-1.5 max-w-md text-xs leading-relaxed text-[var(--cl-ink-2)]">
                Upload a photo of the packet’s back label, expiry date, or FSSAI stamp to check usability, license validity, and health warnings.
              </p>
            </div>
          ) : !result.is_valid_food ? (
            <div className="mt-5 rounded-xl border border-red-300 bg-red-50 p-4 text-sm text-red-900">
              <strong>Label Not Recognized:</strong>{' '}
              {result.rejection_reason || 'Please upload a clearer photo of the packaged food label.'}
            </div>
          ) : (
            <div className="mt-5 space-y-4">
              {/* Top Usability Banner */}
              <div
                className={`rounded-2xl border p-4 ${
                  result.is_still_usable
                    ? 'border-emerald-500/35 bg-emerald-500/10'
                    : 'border-red-500/40 bg-red-500/10'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-sm font-bold text-[var(--cl-ink)]">
                    {result.is_still_usable ? (
                      <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                    ) : (
                      <ShieldAlert className="h-5 w-5 text-red-600" />
                    )}
                    {result.is_still_usable ? 'Still Usable / Within Shelf Life' : 'Expired / Do Not Consume'}
                  </span>
                  <span className="rounded-full border border-[var(--cl-line)] bg-[var(--cl-card)] px-2.5 py-0.5 text-xs font-bold text-[var(--cl-ink)]">
                    Verdict: {result.overall_safety}
                  </span>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-[var(--cl-ink-2)]">
                  {result.usability_verdict}
                </p>
                <p className="mt-1 font-mono text-[11px] font-semibold text-[var(--cl-ink)]">
                  Date Found: {result.mfg_or_expiry_found}
                </p>
              </div>

              <div className="neu-inset space-y-2 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-display text-lg font-bold text-[var(--cl-ink)]">
                    {result.product_name} · {result.brand}
                  </h3>
                  <span className="rounded-lg bg-[var(--cl-soft)] px-2.5 py-1 font-mono text-xs font-bold text-[var(--cl-leaf-strong)]">
                    FSSAI: {result.fssai_license_number || result.fssai_status}
                  </span>
                </div>
                <p className="text-xs leading-relaxed text-[var(--cl-ink-2)]">
                  <strong className="text-[var(--cl-ink)]">Ingredients:</strong> {result.ingredients_summary}
                </p>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="neu-inset p-3.5 text-xs">
                  <p className="font-bold text-[var(--cl-ink)]">Sugar, Sodium &amp; Additives</p>
                  <p className="mt-1 leading-relaxed text-[var(--cl-ink-2)]">{result.sugar_sodium_alert}</p>
                </div>
                <div className="neu-inset p-3.5 text-xs">
                  <p className="font-bold text-[var(--cl-ink)]">Allergens &amp; Child Safety</p>
                  <p className="mt-1 leading-relaxed text-[var(--cl-ink-2)]">
                    {result.allergen_warnings} · {result.child_safety_note}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(buildShareText(result));
                      setCopied(true);
                      setTimeout(() => setCopied(false), 2000);
                    } catch {
                      // Ignore
                    }
                  }}
                  className="clay-btn inline-flex min-h-[42px] cursor-pointer items-center gap-1.5 px-3.5 py-2 text-xs font-bold"
                >
                  {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                  {copied ? 'Copied Report' : 'Copy Full Report'}
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    const text = buildShareText(result);
                    if (navigator.share) {
                      try {
                        await navigator.share({ title: `${result.product_name} — Food Check`, text });
                        return;
                      } catch {
                        // Fallback
                      }
                    }
                    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener,noreferrer');
                  }}
                  className="clay-btn-whatsapp inline-flex min-h-[42px] cursor-pointer items-center gap-1.5 px-3.5 py-2 text-xs font-bold"
                >
                  <Share2 className="h-3.5 w-3.5" />
                  Share Food Report
                </button>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

import {
  AlertTriangle,
  Check,
  Copy,
  ExternalLink,
  Globe,
  ImagePlus,
  Loader2,
  ScanBarcode,
  Share2,
  ShieldAlert,
  ShoppingBag,
  Tag,
  Trash2,
} from 'lucide-react';
import { useRef, useState } from 'react';
import { analyzeProductBarcodeViaBackend } from '../services/openMindAiService';
import {
  consumeScanCredit,
  hasEnoughCredits,
  loadRewardSession,
  SCAN_CREDIT_COST,
} from '../services/rewardService';
import type { ProductScanResult } from '../types/civic';
import { processImageFile, tryNativePhotoCapture } from '../utils/imageProcessor';

interface ProductScannerProps {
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

async function tryDecodeBarcodeFromDataUrl(dataUrl: string): Promise<string> {
  try {
    const Detector = (
      window as unknown as {
        BarcodeDetector?: new (opts: { formats: string[] }) => {
          detect: (img: HTMLImageElement) => Promise<Array<{ rawValue?: string }>>;
        };
      }
    ).BarcodeDetector;
    if (!Detector) return '';

    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = reject;
      el.src = dataUrl;
    });

    const detector = new Detector({
      formats: ['ean_13', 'ean_8', 'upc_a', 'upc_e', 'code_128', 'qr_code'],
    });
    const results = await detector.detect(img);
    return results[0]?.rawValue || '';
  } catch {
    return '';
  }
}

export function ProductScanner({ onRewardUpdated }: ProductScannerProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [imagePreview, setImagePreview] = useState('');
  const [imageMimeType, setImageMimeType] = useState('image/jpeg');
  const [imageProcessing, setImageProcessing] = useState(false);
  const [imageError, setImageError] = useState<string | null>(null);

  const [barcodeInput, setBarcodeInput] = useState('');
  const [language, setLanguage] = useState(
    () => localStorage.getItem('civiclens_lang') || 'English'
  );

  const [scanning, setScanning] = useState(false);
  const [scanError, setScanError] = useState<string | null>(null);
  const [product, setProduct] = useState<ProductScanResult | null>(null);
  const [copiedReport, setCopiedReport] = useState(false);

  const handleUploadClick = async () => {
    setImageError(null);
    try {
      const nativeResult = await tryNativePhotoCapture('gallery');
      if (nativeResult) {
        setImagePreview(nativeResult.dataUrl);
        setImageMimeType(nativeResult.mimeType);
        setProduct(null);
        setScanError(null);
        const decoded = await tryDecodeBarcodeFromDataUrl(nativeResult.dataUrl);
        if (decoded) setBarcodeInput(decoded);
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
    setProduct(null);
    setScanError(null);

    try {
      const processed = await processImageFile(file);
      setImagePreview(processed.dataUrl);
      setImageMimeType(processed.mimeType);
      const decoded = await tryDecodeBarcodeFromDataUrl(processed.dataUrl);
      if (decoded) setBarcodeInput(decoded);
    } catch (err) {
      setImageError(err instanceof Error ? err.message : 'Unable to read image.');
    } finally {
      setImageProcessing(false);
    }
  };

  const handleScanProduct = async () => {
    if (!imagePreview && !barcodeInput.trim()) {
      setScanError('Please upload a barcode/product photo or enter a barcode number.');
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
      const result = await analyzeProductBarcodeViaBackend({
        imageBase64: imagePreview || undefined,
        mimeType: imageMimeType,
        barcode: barcodeInput.trim() || undefined,
        language,
      });
      consumeScanCredit();
      onRewardUpdated();
      setProduct(result);
    } catch (err) {
      setScanError(
        err instanceof Error ? err.message : 'Product scan failed. Please retry.'
      );
    } finally {
      setScanning(false);
    }
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Left: Barcode / Photo Input */}
      <div className="space-y-6 lg:col-span-5">
        <section className="clay-card p-5">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-zinc-200">
              Barcode Scan · Step 1
            </span>
            <h2 className="text-lg font-bold text-white">
              Scan Product Barcode or Label
            </h2>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleFileChange}
            className="hidden"
          />

          {imageProcessing ? (
            <div className="neu-inset mt-4 flex h-48 flex-col items-center justify-center">
              <Loader2 className="h-4 w-4 animate-spin text-white" />
              <p className="mt-2 text-sm font-bold text-zinc-200">Reading barcode...</p>
            </div>
          ) : imagePreview ? (
            <div className="mt-4 space-y-3">
              <div className="neu-inset overflow-hidden p-2">
                <img
                  src={imagePreview}
                  alt="Uploaded product barcode"
                  className="block max-h-60 w-full rounded-xl bg-stone-900 object-contain"
                />
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-emerald-300">Photo ready</span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={handleUploadClick}
                    className="clay-btn min-h-[38px] cursor-pointer px-3 py-1.5 text-xs font-bold text-zinc-100"
                  >
                    Change
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setImagePreview('');
                      setProduct(null);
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
              <p className="text-sm font-bold text-white">
                Groceries, Books, Medicines &amp; Packaged Goods
              </p>
              <p className="mt-1 text-xs text-zinc-400">
                Upload the back barcode photo or enter the barcode digits below.
              </p>
              <button
                type="button"
                onClick={handleUploadClick}
                className="clay-btn-primary mt-4 flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-2 px-4 py-3 text-sm font-bold"
              >
                <ImagePlus className="h-4 w-4" />
                Upload Barcode Photo
              </button>
            </div>
          )}

          {imageError && <p className="mt-2 text-xs font-bold text-red-700">{imageError}</p>}
        </section>

        <section className="clay-card p-5 space-y-4">
          <div>
            <label
              htmlFor="barcode-digits"
              className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-zinc-200"
            >
              <ScanBarcode className="h-3.5 w-3.5 text-white" />
              Barcode / ISBN Number (Auto-detected or Manual)
            </label>
            <input
              id="barcode-digits"
              type="text"
              inputMode="numeric"
              value={barcodeInput}
              onChange={(e) => setBarcodeInput(e.target.value)}
              placeholder="e.g., 8901058000290 or 9780143452126"
              className="neu-inset min-h-[44px] w-full px-3.5 py-2 font-mono text-sm text-white outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="product-lang"
              className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-zinc-200"
            >
              <Globe className="h-3.5 w-3.5 text-white" />
              Language
            </label>
            <select
              id="product-lang"
              value={language}
              onChange={(e) => {
                setLanguage(e.target.value);
                localStorage.setItem('civiclens_lang', e.target.value);
              }}
              className="neu-inset min-h-[44px] w-full cursor-pointer px-3 py-2 text-sm font-bold text-white outline-none"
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
            onClick={handleScanProduct}
            disabled={scanning}
            className="clay-btn-primary flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-2 px-5 py-3 text-sm font-bold disabled:opacity-60"
          >
            {scanning ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Scanning Barcode &amp; Fetching Offers...
              </>
            ) : (
              <>
                <ScanBarcode className="h-4 w-4" />
                Scan Product &amp; Check Price
              </>
            )}
          </button>
        </section>
      </div>

      {/* Right: Product Info, Price, Precautions & Amazon Link */}
      <div className="lg:col-span-7">
        <section className="clay-card flex h-full flex-col p-5 sm:p-6">
          <div className="border-b border-white/10 pb-4">
            <span className="text-xs font-bold uppercase tracking-wider text-zinc-200">
              Barcode Scan · Product &amp; Offers
            </span>
            <h2 className="text-xl font-bold text-white">
              Product Brief, Price &amp; Precautions
            </h2>
          </div>

          {!product ? (
            <div className="flex flex-1 flex-col items-center justify-center py-14 text-center">
              <div className="neu-inset flex h-16 w-16 items-center justify-center text-zinc-400">
                <ScanBarcode className="h-4 w-4" />
              </div>
              <h3 className="mt-4 text-base font-bold text-white">
                Scan any product barcode
              </h3>
              <p className="mt-1.5 max-w-md text-sm text-zinc-400">
                View product details, printed MRP / price range, safety precautions, and jump straight to live offers on <strong>Amazon</strong>.
              </p>
            </div>
          ) : !product.is_valid_product ? (
            <div className="mt-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-900">
              <strong>Product Not Recognized:</strong>{' '}
              {product.rejection_reason || 'Please upload a clearer barcode or product label.'}
            </div>
          ) : (
            <div className="mt-5 space-y-4">
              <div className="neu-inset p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-[var(--cl-ink-2)]">
                    {product.category} · {product.brand}
                  </span>
                  {product.barcode_number && (
                    <span className="rounded-lg border border-[var(--cl-line)] bg-[var(--cl-card)] px-2.5 py-0.5 font-mono text-xs font-bold text-[var(--cl-ink)]">
                      #{product.barcode_number}
                    </span>
                  )}
                </div>
                <h3 className="mt-1 text-xl font-bold text-[var(--cl-ink)]">
                  {product.product_name}
                </h3>
                <p className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-[var(--cl-soft)] px-3 py-1 text-xs font-bold text-[var(--cl-leaf-strong)]">
                  <Tag className="h-3.5 w-3.5" />
                  {product.price_info}
                </p>
              </div>

              <div className="neu-inset p-4 text-sm">
                <p className="font-bold text-[var(--cl-ink-2)]">Product Brief</p>
                <p className="mt-1 leading-relaxed text-[var(--cl-ink)]">{product.product_brief}</p>
              </div>

              <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-sm text-[var(--cl-ink)]">
                <p className="flex items-center gap-1.5 font-bold text-amber-700 dark:text-amber-300">
                  <ShieldAlert className="h-4 w-4 shrink-0" />
                  Precautions &amp; Warnings
                </p>
                <p className="mt-1 leading-relaxed text-[var(--cl-ink)]">{product.precautions_and_warnings}</p>
              </div>

              <div className="flex flex-wrap gap-2.5">
                <button
                  type="button"
                  onClick={async () => {
                    const summary = [
                      `Product: ${product.product_name} (${product.brand})`,
                      `Category: ${product.category}`,
                      product.barcode_number ? `Barcode: ${product.barcode_number}` : '',
                      `Price / MRP: ${product.price_info}`,
                      `Details: ${product.product_brief}`,
                      `Precautions: ${product.precautions_and_warnings}`,
                      `Amazon: ${product.amazon_url}`,
                      `Flipkart: ${product.flipkart_url}`,
                    ]
                      .filter(Boolean)
                      .join('\n');
                    try {
                      await navigator.clipboard.writeText(summary);
                      setCopiedReport(true);
                      setTimeout(() => setCopiedReport(false), 2000);
                    } catch {
                      // Ignore
                    }
                  }}
                  className="clay-btn inline-flex min-h-[42px] cursor-pointer items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-[var(--cl-ink)]"
                >
                  {copiedReport ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                  {copiedReport ? 'Copied Details' : 'Copy Full Info'}
                </button>

                <button
                  type="button"
                  onClick={async () => {
                    const summary = [
                      `Product: ${product.product_name} (${product.brand})`,
                      `Category: ${product.category}`,
                      product.barcode_number ? `Barcode: ${product.barcode_number}` : '',
                      `Price / MRP: ${product.price_info}`,
                      `Details: ${product.product_brief}`,
                      `Precautions: ${product.precautions_and_warnings}`,
                      `Amazon: ${product.amazon_url}`,
                    ]
                      .filter(Boolean)
                      .join('\n');
                    if (navigator.share) {
                      try {
                        await navigator.share({
                          title: `${product.product_name} — CivicLens`,
                          text: summary,
                        });
                        return;
                      } catch {
                        // Fallback to WhatsApp share
                      }
                    }
                    window.open(`https://wa.me/?text=${encodeURIComponent(summary)}`, '_blank', 'noopener,noreferrer');
                  }}
                  className="clay-btn-whatsapp inline-flex min-h-[42px] cursor-pointer items-center gap-1.5 px-3.5 py-2 text-xs font-bold"
                >
                  <Share2 className="h-3.5 w-3.5" />
                  Share Product Info
                </button>
              </div>

              <div className="flex flex-col gap-3 pt-1 sm:flex-row">
                <a
                  href={product.amazon_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="clay-btn-primary flex min-h-[48px] flex-1 items-center justify-center gap-2 px-5 py-3 text-sm font-bold"
                >
                  <ShoppingBag className="h-4 w-4" />
                  View Live Offer on Amazon
                  <ExternalLink className="h-4 w-4" />
                </a>
                <a
                  href={product.flipkart_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="clay-btn flex min-h-[48px] items-center justify-center gap-2 px-4 py-3 text-sm font-bold text-[var(--cl-ink)]"
                >
                  Compare on Flipkart
                  <ExternalLink className="h-4 w-4" />
                </a>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

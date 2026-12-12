import {
  AlertTriangle,
  ExternalLink,
  Globe,
  ImagePlus,
  Loader2,
  ScanBarcode,
  ShieldAlert,
  ShoppingBag,
  Sparkles,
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
            <span className="text-xs font-bold uppercase tracking-wider text-amber-800">
              Barcode AI · Step 1
            </span>
            <h2 className="text-lg font-bold text-[#2B1D19]">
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
              <Loader2 className="h-7 w-7 animate-spin text-[#5D3A2E]" />
              <p className="mt-2 text-sm font-bold text-[#4E342E]">Reading barcode...</p>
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
              <p className="text-sm font-bold text-[#2B1D19]">
                Groceries, Books, Medicines &amp; Packaged Goods
              </p>
              <p className="mt-1 text-xs text-[#6D4C41]">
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
              className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-[#4E342E]"
            >
              <ScanBarcode className="h-3.5 w-3.5 text-[#5D3A2E]" />
              Barcode / ISBN Number (Auto-detected or Manual)
            </label>
            <input
              id="barcode-digits"
              type="text"
              inputMode="numeric"
              value={barcodeInput}
              onChange={(e) => setBarcodeInput(e.target.value)}
              placeholder="e.g., 8901058000290 or 9780143452126"
              className="neu-inset min-h-[44px] w-full px-3.5 py-2 font-mono text-sm text-[#2B1D19] outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="product-lang"
              className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-[#4E342E]"
            >
              <Globe className="h-3.5 w-3.5 text-[#5D3A2E]" />
              Language
            </label>
            <select
              id="product-lang"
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
                <Sparkles className="h-4 w-4" />
                Scan Product &amp; Check Price
              </>
            )}
          </button>
        </section>
      </div>

      {/* Right: Product Info, Price, Precautions & Amazon Link */}
      <div className="lg:col-span-7">
        <section className="clay-card flex h-full flex-col p-5 sm:p-6">
          <div className="border-b border-stone-300/60 pb-4">
            <span className="text-xs font-bold uppercase tracking-wider text-amber-800">
              Barcode AI · Product &amp; Offers
            </span>
            <h2 className="text-xl font-bold text-[#2B1D19]">
              Product Brief, Price &amp; Precautions
            </h2>
          </div>

          {!product ? (
            <div className="flex flex-1 flex-col items-center justify-center py-14 text-center">
              <div className="neu-inset flex h-16 w-16 items-center justify-center text-[#6D4C41]">
                <ScanBarcode className="h-7 w-7" />
              </div>
              <h3 className="mt-4 text-base font-bold text-[#2B1D19]">
                Scan any product barcode
              </h3>
              <p className="mt-1.5 max-w-md text-sm text-[#6D4C41]">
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
                  <span className="text-xs font-bold uppercase tracking-wider text-amber-800">
                    {product.category} · {product.brand}
                  </span>
                  {product.barcode_number && (
                    <span className="rounded-lg bg-white px-2.5 py-0.5 font-mono text-xs font-bold text-[#3E2723]">
                      #{product.barcode_number}
                    </span>
                  )}
                </div>
                <h3 className="mt-1 text-xl font-bold text-[#2B1D19]">
                  {product.product_name}
                </h3>
                <p className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-950">
                  <Tag className="h-3.5 w-3.5" />
                  {product.price_info}
                </p>
              </div>

              <div className="neu-inset p-4 text-sm">
                <p className="font-bold text-[#4E342E]">Product Brief</p>
                <p className="mt-1 leading-relaxed text-[#2B1D19]">{product.product_brief}</p>
              </div>

              <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950">
                <p className="flex items-center gap-1.5 font-bold">
                  <ShieldAlert className="h-4 w-4 shrink-0 text-amber-700" />
                  Precautions &amp; Warnings
                </p>
                <p className="mt-1 leading-relaxed">{product.precautions_and_warnings}</p>
              </div>

              <div className="flex flex-col gap-3 pt-2 sm:flex-row">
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
                  className="clay-btn flex min-h-[48px] items-center justify-center gap-2 px-4 py-3 text-sm font-bold text-[#3E2723]"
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

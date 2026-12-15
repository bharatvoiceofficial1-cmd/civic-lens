import { Check, Copy, Download, QrCode, Smartphone, X } from 'lucide-react';
import QRCode from 'qrcode';
import { useEffect, useState } from 'react';

export const DIRECT_APK_DOWNLOAD_URL =
  'https://github.com/bharatvoiceofficial1-cmd/civic-lens/releases/download/latest-apk/CivicLens-AI-debug.apk';

interface InstallQrModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function InstallQrModal({ isOpen, onClose }: InstallQrModalProps) {
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    let cancelled = false;
    QRCode.toDataURL(DIRECT_APK_DOWNLOAD_URL, {
      width: 512,
      margin: 2,
      color: {
        dark: '#2B1D19',
        light: '#FFFDF9',
      },
    })
      .then((url) => {
        if (!cancelled) setQrDataUrl(url);
      })
      .catch(() => {
        if (!cancelled) setQrDataUrl(null);
      });
    return () => {
      cancelled = true;
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(DIRECT_APK_DOWNLOAD_URL);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard failure
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/45 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Share & Install CivicLens AI"
    >
      <div className="clay-card w-full max-w-sm p-6">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="neu-inset flex h-11 w-11 items-center justify-center text-[#5D3A2E]">
              <QrCode className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-[#2B1D19]">Install App QR</h2>
              <p className="text-xs text-[#6D4C41]">
                Scan on any Android phone to download & install
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="clay-btn p-2 text-[#5D3A2E]"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-5 flex flex-col items-center">
          <div className="neu-inset flex h-60 w-60 items-center justify-center p-3">
            {qrDataUrl ? (
              <img
                src={qrDataUrl}
                alt="QR code to download CivicLens AI Android APK"
                className="h-full w-full rounded-xl object-contain"
              />
            ) : (
              <span className="text-xs font-semibold text-[#6D4C41]">Generating QR...</span>
            )}
          </div>

          <div className="mt-4 w-full rounded-xl border border-[#E6D9CE] bg-[#FAF6F1] p-3 text-xs text-[#5D3A2E]">
            <div className="flex items-center gap-1.5 font-bold text-[#2B1D19]">
              <Smartphone className="h-3.5 w-3.5 text-amber-800" />
              Private by Default
            </div>
            <p className="mt-1 leading-relaxed text-[#6D4C41]">
              Each installed device gets its own private report ledger. Your complaints and history are never shared with others.
            </p>
          </div>

          <div className="mt-4 grid w-full grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={handleCopy}
              className="clay-btn inline-flex min-h-[44px] items-center justify-center gap-1.5 px-3 py-2 text-xs font-bold text-[#3E2723]"
            >
              {copied ? <Check className="h-4 w-4 text-emerald-700" /> : <Copy className="h-4 w-4" />}
              {copied ? 'Copied' : 'Copy Link'}
            </button>
            <a
              href={DIRECT_APK_DOWNLOAD_URL}
              target="_blank"
              rel="noreferrer"
              className="clay-btn-primary inline-flex min-h-[44px] items-center justify-center gap-1.5 px-3 py-2 text-xs font-bold text-white"
            >
              <Download className="h-4 w-4" />
              Download APK
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}

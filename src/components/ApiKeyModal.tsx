import { KeyRound, ShieldCheck, X } from 'lucide-react';
import { useState } from 'react';

interface ApiKeyModalProps {
  isOpen: boolean;
  currentKey: string;
  onSave: (key: string) => void;
  onClose: () => void;
}

export function ApiKeyModal({ isOpen, currentKey, onSave, onClose }: ApiKeyModalProps) {
  const [draft, setDraft] = useState(currentKey);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="api-modal-title"
    >
      <div className="clay-card w-full max-w-md p-6">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="neu-inset flex h-11 w-11 items-center justify-center text-[#5D3A2E]">
              <KeyRound className="h-5 w-5" />
            </div>
            <div>
              <h2 id="api-modal-title" className="text-lg font-bold text-slate-950">
                Gemini Vision API Key
              </h2>
              <p className="text-xs text-slate-600">Enables live open-mind photo analysis</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="clay-btn flex h-10 w-10 cursor-pointer items-center justify-center text-slate-600 hover:text-slate-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-700"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-5 space-y-3">
          <label
            htmlFor="gemini-key-input"
            className="block text-xs font-bold uppercase tracking-wider text-slate-700"
          >
            API Key (stored locally on your device)
          </label>
          <input
            id="gemini-key-input"
            type="password"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="AIzaSy..."
            className="neu-inset min-h-[44px] w-full px-3.5 py-2.5 font-mono text-sm text-slate-950 outline-none focus:ring-2 focus:ring-sky-700/30"
          />
          <div className="neu-inset flex items-start gap-2.5 p-3.5 text-xs leading-relaxed text-slate-700">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
            <span>
              Leave blank to use <strong>Demo Simulation Mode</strong>. Paste a Gemini API key to analyze any real photo with <strong>gemini-2.5-flash</strong>.
            </span>
          </div>
        </div>

        <div className="mt-6 flex items-center justify-end gap-3">
          {currentKey && (
            <button
              type="button"
              onClick={() => {
                setDraft('');
                onSave('');
                onClose();
              }}
              className="clay-btn mr-auto min-h-[44px] cursor-pointer px-3.5 py-2 text-xs font-bold text-red-700"
            >
              Clear Key
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="clay-btn min-h-[44px] cursor-pointer px-4 py-2 text-sm font-bold text-slate-700"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              onSave(draft.trim());
              onClose();
            }}
            className="clay-btn-dark min-h-[44px] cursor-pointer px-5 py-2 text-sm font-bold"
          >
            Save Key
          </button>
        </div>
      </div>
    </div>
  );
}

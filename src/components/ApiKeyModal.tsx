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
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="api-modal-title"
    >
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-sky-200 bg-sky-50 text-sky-700">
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
            className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-700"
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
            className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 font-mono text-sm text-slate-950 outline-none transition-all focus:border-sky-700 focus:bg-white focus:ring-2 focus:ring-sky-700/20"
          />
          <div className="flex items-start gap-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs leading-relaxed text-slate-700">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
            <span>
              Leave blank to use <strong>Demo Simulation Mode</strong>. Paste a Gemini API key to analyze any real-world photo with <strong>gemini-2.5-flash</strong>.
            </span>
          </div>
        </div>

        <div className="mt-6 flex items-center justify-end gap-2.5">
          {currentKey && (
            <button
              type="button"
              onClick={() => {
                setDraft('');
                onSave('');
                onClose();
              }}
              className="mr-auto min-h-[44px] cursor-pointer rounded-xl px-3 py-2 text-xs font-bold text-red-700 transition-colors hover:bg-red-50"
            >
              Clear Key
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] cursor-pointer rounded-xl border border-slate-300 px-4 py-2 text-sm font-bold text-slate-700 transition-colors hover:bg-slate-100"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              onSave(draft.trim());
              onClose();
            }}
            className="min-h-[44px] cursor-pointer rounded-xl bg-slate-900 px-5 py-2 text-sm font-bold text-white transition-all hover:bg-slate-800 active:scale-[0.98]"
          >
            Save Key
          </button>
        </div>
      </div>
    </div>
  );
}

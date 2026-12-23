import {
  Bookmark,
  ExternalLink,
  Layers,
  Search,
  Sparkles,
  Star,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  AI_MODELS_CATALOG,
  MODEL_TASK_SECTIONS,
  type ModelTaskId,
} from '../data/aiModelsCatalog';
import { ScrollReveal } from './ScrollReveal';

const BOOKMARKS_KEY = 'civiclens_ai_model_bookmarks_v1';

function loadBookmarks(): string[] {
  try {
    const raw = localStorage.getItem(BOOKMARKS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

function saveBookmarks(ids: string[]): void {
  try {
    localStorage.setItem(BOOKMARKS_KEY, JSON.stringify(ids));
  } catch {
    // Ignore
  }
}

export function AiModelsHub() {
  const [selectedTask, setSelectedTask] = useState<'all' | 'saved' | ModelTaskId>('all');
  const [query, setQuery] = useState('');
  const [sortBy, setSortBy] = useState<'rank' | 'rating'>('rank');
  const [bookmarks, setBookmarks] = useState<string[]>(() => loadBookmarks());

  const toggleBookmark = (id: string) => {
    setBookmarks((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      saveBookmarks(next);
      return next;
    });
  };

  const normalizedQuery = query.trim().toLowerCase();

  const sectionsToRender = useMemo(() => {
    return MODEL_TASK_SECTIONS.filter((sec) => {
      if (selectedTask === 'all' || selectedTask === 'saved') return true;
      return sec.id === selectedTask;
    })
      .map((sec) => {
        const models = AI_MODELS_CATALOG.filter((m) => m.task === sec.id)
          .filter((m) => (selectedTask === 'saved' ? bookmarks.includes(m.id) : true))
          .filter((m) => {
            if (!normalizedQuery) return true;
            return (
              m.name.toLowerCase().includes(normalizedQuery) ||
              m.creator.toLowerCase().includes(normalizedQuery) ||
              m.about.toLowerCase().includes(normalizedQuery) ||
              m.specialty.toLowerCase().includes(normalizedQuery) ||
              m.whyUse.toLowerCase().includes(normalizedQuery) ||
              m.access.toLowerCase().includes(normalizedQuery)
            );
          })
          .sort((a, b) => (sortBy === 'rating' ? b.rating - a.rating : a.rank - b.rank));
        return { ...sec, models };
      })
      .filter((sec) => sec.models.length > 0);
  }, [selectedTask, normalizedQuery, sortBy, bookmarks]);

  const totalVisible = sectionsToRender.reduce((acc, s) => acc + s.models.length, 0);

  return (
    <div className="mx-auto max-w-6xl space-y-7 pb-8">
      {/* Header Hero */}
      <ScrollReveal>
        <section className="arch-grid relative overflow-hidden rounded-[22px] border border-white/12 bg-[#090d0a] px-6 py-8 text-white shadow-[0_24px_60px_rgba(0,0,0,0.38)] sm:px-9 sm:py-10">
          <div
            aria-hidden="true"
            className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#9fe83c]/60 to-transparent"
          />

          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-2 rounded-full border border-white/12 bg-white/[0.04] px-3 py-1 font-mono text-[11px] font-medium text-[#a6eb46]">
                <Layers className="h-3.5 w-3.5" />
                <span>60 CURATED AI MODELS · 6 TASK SECTIONS</span>
              </div>

              <h2 className="mt-4 font-display text-[32px] leading-[1.08] font-extrabold tracking-[-0.03em] text-white sm:text-[42px]">
                Every top AI model,{' '}
                <span className="font-serif-editorial font-normal text-[#9fe83c] italic">
                  ranked by task.
                </span>
              </h2>

              <p className="mt-2.5 text-sm leading-relaxed text-[#a6b0a1]">
                Browse 10 ranked models per task—coding, video, image, reasoning, audio/voice, and vision/documents. Each card explains what it is, its specialty, why to use it, and links directly to both Hugging Face and the official site.
              </p>
            </div>

            <div className="grid shrink-0 grid-cols-3 divide-x divide-white/10 rounded-2xl border border-white/12 bg-white/[0.03]">
              <div className="px-4 py-3 text-center">
                <p className="font-display text-xl font-extrabold text-white">60</p>
                <p className="font-mono text-[10px] text-[#9aa595] uppercase">Models</p>
              </div>
              <div className="px-4 py-3 text-center">
                <p className="font-display text-xl font-extrabold text-white">06</p>
                <p className="font-mono text-[10px] text-[#9aa595] uppercase">Tasks</p>
              </div>
              <div className="px-4 py-3 text-center">
                <p className="font-display text-xl font-extrabold text-[#9fe83c]">
                  {bookmarks.length}
                </p>
                <p className="font-mono text-[10px] text-[#9aa595] uppercase">Saved</p>
              </div>
            </div>
          </div>

          {/* Quick Search & Sort Bar */}
          <div className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#7e8a79]" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search models, creators, specialties (e.g. Qwen, video, OCR, Apache, Hindi)..."
                className="min-h-[44px] w-full rounded-xl border border-white/15 bg-[#0e1410] py-2 pr-10 pl-10 text-sm text-white placeholder-[#73806e] outline-none focus:border-[#9fe83c]/60"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  aria-label="Clear search"
                  className="absolute top-1/2 right-2.5 flex h-7 w-7 -translate-y-1/2 cursor-pointer items-center justify-center rounded-lg text-[#9aa595] hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            <div className="inline-flex shrink-0 rounded-xl border border-white/15 bg-[#0e1410] p-1">
              <button
                type="button"
                onClick={() => setSortBy('rank')}
                className={`cursor-pointer rounded-lg px-3 py-2 font-mono text-[11px] font-semibold transition ${
                  sortBy === 'rank'
                    ? 'bg-[#9fe83c] text-[#090d0a]'
                    : 'text-[#a6b0a1] hover:text-white'
                }`}
              >
                By Rank
              </button>
              <button
                type="button"
                onClick={() => setSortBy('rating')}
                className={`cursor-pointer rounded-lg px-3 py-2 font-mono text-[11px] font-semibold transition ${
                  sortBy === 'rating'
                    ? 'bg-[#9fe83c] text-[#090d0a]'
                    : 'text-[#a6b0a1] hover:text-white'
                }`}
              >
                Top Rated
              </button>
            </div>
          </div>
        </section>
      </ScrollReveal>

      {/* Task Section Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1.5">
          {[
            { id: 'all' as const, label: 'All Tasks (60)' },
            { id: 'coding' as const, label: 'Coding (10)' },
            { id: 'video' as const, label: 'Video (10)' },
            { id: 'image' as const, label: 'Image (10)' },
            { id: 'reasoning' as const, label: 'Reasoning (10)' },
            { id: 'audio' as const, label: 'Audio & Voice (10)' },
            { id: 'vision' as const, label: 'Vision & Local (10)' },
            { id: 'saved' as const, label: `Saved (${bookmarks.length})` },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSelectedTask(tab.id)}
              className={`cursor-pointer rounded-full border px-3.5 py-1.5 font-mono text-[11px] font-semibold transition ${
                selectedTask === tab.id
                  ? 'border-[var(--cl-leaf)] bg-[var(--cl-soft)] text-[var(--cl-leaf-strong)]'
                  : 'border-[var(--cl-line)] bg-[var(--cl-card)] text-[var(--cl-ink-2)] hover:text-[var(--cl-ink)]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
        <span className="font-mono text-[11px] text-[var(--cl-ink-2)]">
          Showing {totalVisible} model{totalVisible === 1 ? '' : 's'}
        </span>
      </div>

      {/* Empty State */}
      {sectionsToRender.length === 0 ? (
        <div className="clay-card p-10 text-center">
          <Sparkles className="mx-auto h-7 w-7 text-[var(--cl-ink-2)]" />
          <p className="mt-3 font-display text-base font-bold text-[var(--cl-ink)]">
            {selectedTask === 'saved' ? 'No bookmarked models yet' : 'No models matched your search'}
          </p>
          <p className="mt-1 text-xs text-[var(--cl-ink-2)]">
            {selectedTask === 'saved'
              ? 'Click the bookmark icon on any model card to pin your favorites here.'
              : 'Try clearing your search or switching back to All Tasks.'}
          </p>
        </div>
      ) : (
        <div className="space-y-9">
          {sectionsToRender.map((section) => (
            <section key={section.id} className="space-y-3.5">
              {/* Section Heading */}
              <div className="flex flex-wrap items-end justify-between gap-2 border-b border-[var(--cl-line)] pb-2.5">
                <div>
                  <span className="font-mono text-[11px] font-semibold tracking-wider text-[var(--cl-leaf-strong)] uppercase">
                    ( {section.code} ) Task Directory
                  </span>
                  <h3 className="mt-0.5 font-display text-xl font-bold text-[var(--cl-ink)] sm:text-2xl">
                    {section.title}
                  </h3>
                  <p className="mt-0.5 text-xs text-[var(--cl-ink-2)]">{section.subtitle}</p>
                </div>
                <span className="rounded-full border border-[var(--cl-line)] bg-[var(--cl-card)] px-2.5 py-0.5 font-mono text-[10.5px] font-semibold text-[var(--cl-ink-2)]">
                  Top {section.models.length} ranked
                </span>
              </div>

              {/* 10 Model Cards Grid */}
              <div className="grid gap-3.5 md:grid-cols-2">
                {section.models.map((model) => {
                  const isSaved = bookmarks.includes(model.id);
                  return (
                    <article
                      key={model.id}
                      className="flex flex-col justify-between rounded-[20px] border border-[var(--cl-line)] bg-[var(--cl-card)] p-5 shadow-[var(--cl-shadow)] transition-all duration-200 hover:border-[var(--cl-leaf)]/40"
                    >
                      <div>
                        {/* Card Top Row */}
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex min-w-0 items-start gap-3">
                            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--cl-line)] bg-[var(--cl-card-2)] font-mono text-[11px] font-bold text-[var(--cl-leaf-strong)]">
                              #{String(model.rank).padStart(2, '0')}
                            </span>
                            <div className="min-w-0">
                              <h4 className="font-display text-base leading-snug font-bold text-[var(--cl-ink)]">
                                {model.name}
                              </h4>
                              <p className="font-mono text-[11px] text-[var(--cl-ink-2)]">
                                {model.creator}
                              </p>
                            </div>
                          </div>

                          <div className="flex shrink-0 items-center gap-1.5">
                            <span className="inline-flex items-center gap-1 rounded-full border border-[var(--cl-line)] bg-[var(--cl-card-2)] px-2.5 py-1 font-mono text-[11px] font-bold text-[var(--cl-ink)]">
                              <Star className="h-3 w-3 text-amber-500" />
                              {model.rating.toFixed(1)}
                            </span>
                            <button
                              type="button"
                              onClick={() => toggleBookmark(model.id)}
                              aria-label={isSaved ? 'Remove bookmark' : 'Bookmark model'}
                              aria-pressed={isSaved}
                              className={`flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border transition ${
                                isSaved
                                  ? 'border-[var(--cl-leaf)]/45 bg-[var(--cl-soft)] text-[var(--cl-leaf-strong)]'
                                  : 'border-[var(--cl-line)] bg-[var(--cl-card-2)] text-[var(--cl-ink-2)] hover:text-[var(--cl-ink)]'
                              }`}
                            >
                              <Bookmark className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>

                        {/* Access Tag */}
                        <div className="mt-2.5">
                          <span className="rounded border border-[var(--cl-line)] bg-[var(--cl-card-2)] px-2 py-0.5 font-mono text-[10px] font-semibold text-[var(--cl-ink-2)] uppercase">
                            {model.access}
                          </span>
                        </div>

                        {/* About / Specialty / Why Use */}
                        <dl className="mt-3 space-y-2 text-xs leading-relaxed">
                          <div>
                            <dt className="inline font-mono text-[10px] font-bold tracking-wide text-[var(--cl-ink-2)] uppercase">
                              About:{' '}
                            </dt>
                            <dd className="inline text-[var(--cl-ink)]">{model.about}</dd>
                          </div>
                          <div>
                            <dt className="inline font-mono text-[10px] font-bold tracking-wide text-[var(--cl-leaf-strong)] uppercase">
                              Specialty:{' '}
                            </dt>
                            <dd className="inline text-[var(--cl-ink)]">{model.specialty}</dd>
                          </div>
                          <div>
                            <dt className="inline font-mono text-[10px] font-bold tracking-wide text-[var(--cl-ink-2)] uppercase">
                              Why use:{' '}
                            </dt>
                            <dd className="inline text-[var(--cl-ink-2)]">{model.whyUse}</dd>
                          </div>
                        </dl>
                      </div>

                      {/* Two Direct Links: Hugging Face + Official Website */}
                      <div className="mt-4 grid grid-cols-2 gap-2 border-t border-[var(--cl-line)] pt-3.5">
                        <a
                          href={model.huggingFaceUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="clay-btn inline-flex min-h-[38px] items-center justify-center gap-1.5 px-3 text-[11.5px] font-bold text-[var(--cl-ink)]"
                        >
                          <span>Hugging Face</span>
                          <ExternalLink className="h-3.5 w-3.5 text-[var(--cl-leaf-strong)]" />
                        </a>
                        <a
                          href={model.officialUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="clay-btn-primary inline-flex min-h-[38px] items-center justify-center gap-1.5 px-3 text-[11.5px] font-bold"
                        >
                          <span>Official Site</span>
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}

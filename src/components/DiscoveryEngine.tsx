'use client';

import { useEffect, useState } from 'react';
import {
  AlertCircle,
  Layers,
  Network,
  RefreshCw,
  Sparkles,
  Tag,
  Wand2,
} from 'lucide-react';
import {
  BIBLICAL_LANGUAGES,
  CATEGORICAL_THEMES,
  LENS_META,
  TOPICAL_THEMES,
  TRANSLATIONS,
  type BiblicalLanguage,
  type BibleTranslation,
  type DiscoveryLens,
  type Revelation,
} from '@/types/revelation';
import { DISCOVERY_INSPIRATION_SEEDS } from '@/data/revelations';

interface DiscoveryEngineProps {
  initialLens?: DiscoveryLens;
  initialQuery?: string;
  onDiscovered: (revelation: Revelation) => void;
}

const CONTEMPLATION_PHRASES = [
  'Scanning the Hebrew, Greek & Aramaic roots…',
  'Tracing Septuagint bridges across the centuries…',
  'Weaving Old & New Testament cross-references…',
  'Looking behind the scenes of the act and word…',
  'Shaping the unveiling in Phanerosis’ voice…',
];

export function DiscoveryEngine({
  initialLens = 'multi-connection',
  initialQuery = '',
  onDiscovered,
}: DiscoveryEngineProps) {
  const [lens, setLens] = useState<DiscoveryLens>(initialLens);
  const [query, setQuery] = useState(initialQuery);
  const [selectedThemes, setSelectedThemes] = useState<string[]>([]);
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [languages, setLanguages] = useState<BiblicalLanguage[]>(['Hebrew', 'Greek', 'Aramaic']);
  const [translation, setTranslation] = useState<BibleTranslation>('KJV');
  const [depthMode, setDepthMode] = useState<'standard' | 'deep'>('standard');

  const [seedIndex, setSeedIndex] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [phraseIdx, setPhraseIdx] = useState(0);
  const [errorState, setErrorState] = useState<{
    code?: string;
    message: string;
    setupHint?: string;
  } | null>(null);

  useEffect(() => {
    if (initialQuery) setQuery(initialQuery);
  }, [initialQuery]);

  useEffect(() => {
    setLens(initialLens);
  }, [initialLens]);

  useEffect(() => {
    if (!isLoading) return;
    const timer = setInterval(() => {
      setPhraseIdx((prev) => (prev + 1) % CONTEMPLATION_PHRASES.length);
    }, 3200);
    return () => clearInterval(timer);
  }, [isLoading]);

  const toggleItem = (
    item: string,
    list: string[],
    setter: (next: string[]) => void
  ) => {
    if (list.includes(item)) {
      setter(list.filter((i) => i !== item));
    } else if (list.length < 4) {
      setter([...list, item]);
    }
  };

  const toggleLanguage = (lang: BiblicalLanguage) => {
    if (languages.includes(lang)) {
      if (languages.length > 1) {
        setLanguages(languages.filter((l) => l !== lang));
      }
    } else {
      setLanguages([...languages, lang]);
    }
  };

  const handleInspire = () => {
    const next = DISCOVERY_INSPIRATION_SEEDS[seedIndex % DISCOVERY_INSPIRATION_SEEDS.length];
    setQuery(next);
    setSeedIndex((i) => i + 1);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (query.trim().length < 2) {
      setErrorState({
        message: 'Enter a scripture reference, Hebrew/Greek word, theme, or question to unveil.',
      });
      return;
    }

    setErrorState(null);
    setIsLoading(true);
    setPhraseIdx(0);

    try {
      const res = await fetch('/api/discover', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          lens,
          query: query.trim(),
          selectedThemes,
          selectedCategories,
          languages,
          translation,
          depthMode,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setErrorState({
          code: data.code,
          message: data.error || 'Could not unveil this revelation right now.',
          setupHint: data.setupHint,
        });
        return;
      }

      if (data.revelation) {
        onDiscovered(data.revelation as Revelation);
      } else {
        setErrorState({ message: 'No revelation payload was returned.' });
      }
    } catch {
      setErrorState({
        message: 'Network interruption while reaching the revelation engine. Please try again.',
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl px-4 pb-24 pt-8 sm:px-6 lg:px-8">
      <header className="mb-10 text-center">
        <p
          className="text-[11px] font-medium uppercase tracking-[0.26em]"
          style={{ color: 'var(--accent-gold)' }}
        >
          Live AI Discovery Studio · Vercel AI Gateway
        </p>
        <h1
          className="font-display mt-2 text-4xl font-semibold leading-tight sm:text-5xl"
          style={{ color: 'var(--text-primary)' }}
        >
          Excavate an Unsearched Thread
        </h1>
        <p
          className="font-scripture mx-auto mt-3 max-w-2xl text-sm italic leading-relaxed sm:text-base"
          style={{ color: 'var(--text-secondary)' }}
        >
          Choose a lens, plant a verse or mystery, and let Phanerosis pull back the veil through Hebrew,
          Greek, Aramaic, and the hidden architecture of Scripture alone.
        </p>
      </header>

      <form onSubmit={handleSubmit} className="sanctuary-card space-y-8 rounded-2xl p-6 sm:p-8">
        {/* Step 1: Lens Selection */}
        <div>
          <label
            className="mb-3 block text-[11px] font-semibold uppercase tracking-[0.2em]"
            style={{ color: 'var(--accent-gold)' }}
          >
            1 · Choose Your Discovery Lens
          </label>
          <div className="grid gap-3 sm:grid-cols-3">
            {(['topical', 'categorical', 'multi-connection'] as DiscoveryLens[]).map((item) => {
              const active = lens === item;
              const Icon = item === 'topical' ? Tag : item === 'categorical' ? Layers : Network;
              return (
                <button
                  key={item}
                  type="button"
                  onClick={() => setLens(item)}
                  className="rounded-xl border p-4 text-left transition-all"
                  style={{
                    backgroundColor: active ? 'var(--accent-gold-soft)' : 'var(--bg-inset)',
                    borderColor: active ? 'var(--accent-gold)' : 'var(--border-muted)',
                  }}
                >
                  <div className="flex items-center gap-2">
                    <Icon className="h-4 w-4" style={{ color: 'var(--accent-gold)' }} />
                    <span
                      className="text-xs font-semibold uppercase tracking-wider"
                      style={{ color: active ? 'var(--accent-gold)' : 'var(--text-primary)' }}
                    >
                      {LENS_META[item].shortLabel}
                    </span>
                  </div>
                  <p
                    className="mt-1.5 text-[11px] leading-relaxed"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    {LENS_META[item].description}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Step 2: Query Seed */}
        <div>
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <label
              htmlFor="discovery-query"
              className="text-[11px] font-semibold uppercase tracking-[0.2em]"
              style={{ color: 'var(--accent-gold)' }}
            >
              2 · Plant a Verse, Word, or Hidden Question
            </label>
            <button
              type="button"
              onClick={handleInspire}
              className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-medium transition-colors"
              style={{
                borderColor: 'var(--border-strong)',
                backgroundColor: 'var(--accent-gold-soft)',
                color: 'var(--accent-gold)',
              }}
            >
              <Wand2 className="h-3 w-3" />
              Inspire a Hidden Thread
            </button>
          </div>
          <textarea
            id="discovery-query"
            rows={3}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            maxLength={400}
            placeholder="e.g. Connect the seamless robe of Jesus (John 19:23) with the High Priest’s tunic in Exodus 28..."
            className="font-scripture w-full rounded-xl border p-4 text-sm leading-relaxed outline-none transition-colors sm:text-[15px]"
            style={{
              backgroundColor: 'var(--bg-inset)',
              borderColor: 'var(--border-subtle)',
              color: 'var(--text-primary)',
            }}
          />
          <div className="mt-1 flex justify-end text-[10px]" style={{ color: 'var(--text-muted)' }}>
            {query.length}/400
          </div>
        </div>

        {/* Theme / Category Chips */}
        <div className="space-y-4">
          <div>
            <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.18em]" style={{ color: 'var(--text-muted)' }}>
              Optional Topical Veins (up to 4)
            </p>
            <div className="flex flex-wrap gap-1.5">
              {TOPICAL_THEMES.map((t) => {
                const active = selectedThemes.includes(t);
                return (
                  <button
                    key={t}
                    type="button"
                    onClick={() => toggleItem(t, selectedThemes, setSelectedThemes)}
                    className="rounded-full border px-3 py-1 text-[11px] transition-all"
                    style={{
                      backgroundColor: active ? 'var(--accent-gold-soft)' : 'transparent',
                      borderColor: active ? 'var(--accent-gold)' : 'var(--border-muted)',
                      color: active ? 'var(--accent-gold)' : 'var(--text-secondary)',
                    }}
                  >
                    {t}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.18em]" style={{ color: 'var(--text-muted)' }}>
              Optional Categorical Anchors (up to 4)
            </p>
            <div className="flex flex-wrap gap-1.5">
              {CATEGORICAL_THEMES.map((c) => {
                const active = selectedCategories.includes(c);
                return (
                  <button
                    key={c}
                    type="button"
                    onClick={() => toggleItem(c, selectedCategories, setSelectedCategories)}
                    className="rounded-full border px-3 py-1 text-[11px] transition-all"
                    style={{
                      backgroundColor: active ? 'var(--lang-greek-soft)' : 'transparent',
                      borderColor: active ? 'var(--lang-greek)' : 'var(--border-muted)',
                      color: active ? 'var(--lang-greek)' : 'var(--text-secondary)',
                    }}
                  >
                    {c}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Step 3: Controls */}
        <div className="grid gap-5 border-t pt-6 sm:grid-cols-3" style={{ borderColor: 'var(--border-muted)' }}>
          <div>
            <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.18em]" style={{ color: 'var(--text-muted)' }}>
              Original Languages
            </p>
            <div className="flex flex-wrap gap-1.5">
              {BIBLICAL_LANGUAGES.map((lang) => {
                const active = languages.includes(lang);
                return (
                  <button
                    key={lang}
                    type="button"
                    onClick={() => toggleLanguage(lang)}
                    className="rounded-full border px-2.5 py-1 text-[11px] font-medium transition-all"
                    style={{
                      backgroundColor: active ? 'var(--accent-gold-soft)' : 'transparent',
                      borderColor: active ? 'var(--border-strong)' : 'var(--border-muted)',
                      color: active ? 'var(--accent-gold)' : 'var(--text-muted)',
                    }}
                  >
                    {lang}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.18em]" style={{ color: 'var(--text-muted)' }}>
              Translation
            </p>
            <div className="flex gap-1.5">
              {TRANSLATIONS.map((tr) => {
                const active = translation === tr;
                return (
                  <button
                    key={tr}
                    type="button"
                    onClick={() => setTranslation(tr)}
                    className="rounded-full border px-3 py-1 text-[11px] font-medium transition-all"
                    style={{
                      backgroundColor: active ? 'var(--accent-gold-soft)' : 'transparent',
                      borderColor: active ? 'var(--border-strong)' : 'var(--border-muted)',
                      color: active ? 'var(--accent-gold)' : 'var(--text-muted)',
                    }}
                  >
                    {tr}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.18em]" style={{ color: 'var(--text-muted)' }}>
              Contemplation Depth
            </p>
            <div className="flex gap-1.5">
              {(['standard', 'deep'] as const).map((mode) => {
                const active = depthMode === mode;
                return (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setDepthMode(mode)}
                    className="rounded-full border px-3 py-1 text-[11px] font-medium capitalize transition-all"
                    style={{
                      backgroundColor: active ? 'var(--accent-gold-soft)' : 'transparent',
                      borderColor: active ? 'var(--border-strong)' : 'var(--border-muted)',
                      color: active ? 'var(--accent-gold)' : 'var(--text-muted)',
                    }}
                    title={
                      mode === 'standard'
                        ? 'Fast synthesis via Gemini 3.8 Flash'
                        : 'Deeper reasoning via Gemini 4 Neon'
                    }
                  >
                    {mode === 'standard' ? 'Standard' : 'Deepest'}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Error / Setup Card */}
        {errorState && (
          <div
            className="rounded-xl border p-4 text-xs leading-relaxed sm:text-sm"
            style={{
              backgroundColor:
                errorState.code === 'GATEWAY_UNCONFIGURED'
                  ? 'var(--accent-gold-soft)'
                  : 'rgba(185, 68, 56, 0.12)',
              borderColor:
                errorState.code === 'GATEWAY_UNCONFIGURED'
                  ? 'var(--border-strong)'
                  : 'rgba(219, 98, 84, 0.4)',
              color: 'var(--text-primary)',
            }}
          >
            <div className="flex items-start gap-2.5">
              <AlertCircle
                className="mt-0.5 h-4 w-4 shrink-0"
                style={{
                  color:
                    errorState.code === 'GATEWAY_UNCONFIGURED'
                      ? 'var(--accent-gold)'
                      : '#e07a6f',
                }}
              />
              <div>
                <p className="font-semibold">{errorState.message}</p>
                {errorState.setupHint && (
                  <p className="mt-1.5 text-xs" style={{ color: 'var(--text-secondary)' }}>
                    {errorState.setupHint}
                  </p>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Submit / Contemplating State */}
        <div className="flex flex-col items-center justify-between gap-4 sm:flex-row">
          <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
            {depthMode === 'deep'
              ? 'Deepest mode routes through Gemini 4 Neon via Vercel AI Gateway.'
              : 'Standard mode routes through Gemini 3.8 Flash via Vercel AI Gateway.'}
          </p>

          <button
            type="submit"
            disabled={isLoading}
            className="inline-flex min-w-[200px] items-center justify-center gap-2 rounded-full px-7 py-3 text-xs font-semibold uppercase tracking-[0.18em] transition-all hover:opacity-92 disabled:opacity-70"
            style={{
              backgroundColor: 'var(--accent-gold)',
              color: 'var(--bg-canvas)',
            }}
          >
            {isLoading ? (
              <>
                <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                Unveiling…
              </>
            ) : (
              <>
                <Sparkles className="h-3.5 w-3.5" />
                Unveil the Mystery
              </>
            )}
          </button>
        </div>
      </form>

      {/* Calm Loading Veil */}
      {isLoading && (
        <div className="sanctuary-card mt-6 rounded-2xl p-8 text-center">
          <div
            className="animate-gentle-pulse mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full border"
            style={{
              borderColor: 'var(--accent-gold)',
              backgroundColor: 'var(--accent-gold-soft)',
              color: 'var(--accent-gold)',
            }}
          >
            <Sparkles className="h-5 w-5" />
          </div>
          <p
            className="font-display text-xl italic"
            style={{ color: 'var(--text-primary)' }}
          >
            {CONTEMPLATION_PHRASES[phraseIdx]}
          </p>
          <p className="mt-1 text-xs" style={{ color: 'var(--text-muted)' }}>
            Searching original word pictures &amp; canonical cross-references…
          </p>
        </div>
      )}
    </div>
  );
}

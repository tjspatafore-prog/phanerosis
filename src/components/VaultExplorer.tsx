'use client';

import { useMemo, useState } from 'react';
import {
  ArrowRight,
  Bookmark,
  Download,
  Layers,
  Network,
  RefreshCw,
  Search,
  Sparkles,
  Tag,
  X,
} from 'lucide-react';
import {
  BIBLICAL_LANGUAGES,
  CATEGORICAL_THEMES,
  LENS_META,
  TOPICAL_THEMES,
  type BiblicalLanguage,
  type DiscoveryLens,
  type Revelation,
} from '@/types/revelation';
import {
  downloadAllRevelationsPdf,
  downloadSingleRevelationPdf,
} from '@/lib/pdf-download';

interface VaultExplorerProps {
  revelations: Revelation[];
  savedIds: Set<string>;
  onSelectRevelation: (rev: Revelation) => void;
  onOpenEngine: (presetLens?: DiscoveryLens) => void;
  headingOverride?: { eyebrow: string; title: string; subtitle: string };
}

export function VaultExplorer({
  revelations,
  savedIds,
  onSelectRevelation,
  onOpenEngine,
  headingOverride,
}: VaultExplorerProps) {
  const [lensFilter, setLensFilter] = useState<'all' | DiscoveryLens>('all');
  const [subFilter, setSubFilter] = useState<string | null>(null);
  const [langFilter, setLangFilter] = useState<BiblicalLanguage | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [downloadingAll, setDownloadingAll] = useState(false);
  const [downloadError, setDownloadError] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return revelations.filter((rev) => {
      if (lensFilter !== 'all' && rev.lens !== lensFilter) return false;
      if (lensFilter === 'topical' && subFilter && !rev.topicalThemes.includes(subFilter)) return false;
      if (lensFilter === 'categorical' && subFilter && !rev.categoricalThemes.includes(subFilter)) return false;
      if (lensFilter === 'all' && subFilter) {
        const matchesAny =
          rev.topicalThemes.includes(subFilter) || rev.categoricalThemes.includes(subFilter);
        if (!matchesAny) return false;
      }
      if (langFilter && !rev.languages.includes(langFilter)) return false;

      if (q) {
        const haystack = [
          rev.title,
          rev.subtitle,
          rev.summary,
          rev.epigraph,
          ...rev.topicalThemes,
          ...rev.categoricalThemes,
          ...rev.lexicon.map((l) => `${l.word} ${l.transliteration} ${l.literalMeaning}`),
          ...rev.canonArc.map((a) => `${a.reference} ${a.book} ${a.roleInWeave}`),
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }

      return true;
    });
  }, [revelations, lensFilter, subFilter, langFilter, searchQuery]);

  const handleLensChange = (next: 'all' | DiscoveryLens) => {
    setLensFilter(next);
    setSubFilter(null);
  };

  const handleDownloadAll = async () => {
    if (downloadingAll || revelations.length === 0) return;
    setDownloadError(null);
    setDownloadingAll(true);
    try {
      await downloadAllRevelationsPdf(revelations);
    } catch (err) {
      setDownloadError(
        err instanceof Error ? err.message : 'Unable to prepare the PDF compendium right now.'
      );
    } finally {
      setDownloadingAll(false);
    }
  };

  const handleDownloadOne = async (e: React.MouseEvent, rev: Revelation) => {
    e.stopPropagation();
    if (downloadingId === rev.id) return;
    setDownloadError(null);
    setDownloadingId(rev.id);
    try {
      await downloadSingleRevelationPdf(rev);
    } catch (err) {
      setDownloadError(
        err instanceof Error ? err.message : 'Unable to download this PDF right now.'
      );
    } finally {
      setDownloadingId(null);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 pb-24 pt-8 sm:px-6 lg:px-8">
      {/* Sanctuary Hero */}
      <section className="mb-12 text-center">
        <p
          className="text-[11px] font-medium uppercase tracking-[0.28em]"
          style={{ color: 'var(--accent-gold)' }}
        >
          {headingOverride?.eyebrow ?? 'Over 65,000 Cross-References · One Living Story'}
        </p>
        <h1
          className="font-display mx-auto mt-3 max-w-4xl text-4xl font-semibold leading-[1.08] tracking-tight sm:text-5xl lg:text-6xl"
          style={{ color: 'var(--text-primary)' }}
        >
          {headingOverride?.title ?? 'Come… Behold the Wonder Hidden in Plain Sight'}
        </h1>
        <p
          className="font-scripture mx-auto mt-4 max-w-2xl text-sm italic leading-relaxed sm:text-base"
          style={{ color: 'var(--text-secondary)' }}
        >
          {headingOverride?.subtitle ??
            'Deep biblical truths excavated strictly from Scripture—Hebrew, Greek, and Aramaic word pictures woven from Genesis to Revelation.'}
        </p>

        <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
          {!headingOverride && (
            <>
              <button
                onClick={() => onOpenEngine('multi-connection')}
                className="inline-flex items-center gap-2 rounded-full px-6 py-2.5 text-xs font-semibold uppercase tracking-[0.16em] transition-all hover:opacity-92"
                style={{
                  backgroundColor: 'var(--accent-gold)',
                  color: 'var(--bg-canvas)',
                }}
              >
                <Sparkles className="h-3.5 w-3.5" />
                Unveil a New Truth
              </button>
              <button
                onClick={() => handleLensChange('multi-connection')}
                className="inline-flex items-center gap-2 rounded-full border px-5 py-2.5 text-xs font-medium tracking-wide transition-colors"
                style={{
                  borderColor: 'var(--border-strong)',
                  backgroundColor: 'var(--bg-surface)',
                  color: 'var(--text-primary)',
                }}
              >
                <Network className="h-3.5 w-3.5" style={{ color: 'var(--accent-gold)' }} />
                Explore Multi-Connection Weaves
              </button>
            </>
          )}

          {revelations.length > 0 && (
            <button
              onClick={handleDownloadAll}
              disabled={downloadingAll}
              className="inline-flex items-center gap-2 rounded-full border px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] transition-all hover:opacity-92 disabled:opacity-65"
              style={{
                borderColor: 'var(--border-strong)',
                backgroundColor: 'var(--accent-gold-soft)',
                color: 'var(--accent-gold)',
              }}
            >
              {downloadingAll ? (
                <RefreshCw className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Download className="h-3.5 w-3.5" />
              )}
              {downloadingAll
                ? 'Preparing PDF…'
                : `Download ALL Revelations (${revelations.length})`}
            </button>
          )}
        </div>

        {downloadError && (
          <div
            className="mx-auto mt-5 flex max-w-xl items-center justify-between gap-3 rounded-xl border px-4 py-2.5 text-left text-xs"
            style={{
              backgroundColor: 'rgba(185, 68, 56, 0.12)',
              borderColor: 'rgba(219, 98, 84, 0.45)',
              color: 'var(--text-primary)',
            }}
          >
            <span>{downloadError}</span>
            <button
              type="button"
              onClick={() => setDownloadError(null)}
              aria-label="Dismiss error"
              style={{ color: 'var(--text-muted)' }}
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </section>

      {/* Three Lenses Bar */}
      <section aria-label="Discovery lenses" className="mb-6">
        <div className="grid gap-3 md:grid-cols-4">
          <button
            onClick={() => handleLensChange('all')}
            className="sanctuary-card flex flex-col justify-between rounded-xl p-4 text-left transition-all"
            style={{
              borderColor: lensFilter === 'all' ? 'var(--accent-gold)' : 'var(--border-subtle)',
              backgroundColor: lensFilter === 'all' ? 'var(--accent-gold-soft)' : 'var(--bg-surface)',
            }}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-[0.16em]" style={{ color: 'var(--accent-gold)' }}>
                All Archives
              </span>
              <span className="font-mono text-xs" style={{ color: 'var(--text-muted)' }}>
                {revelations.length}
              </span>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
              Every curated &amp; permanently unveiled truth across the entire canon.
            </p>
          </button>

          {(['topical', 'categorical', 'multi-connection'] as DiscoveryLens[]).map((lens) => {
            const count = revelations.filter((r) => r.lens === lens).length;
            const active = lensFilter === lens;
            const Icon = lens === 'topical' ? Tag : lens === 'categorical' ? Layers : Network;
            return (
              <button
                key={lens}
                onClick={() => handleLensChange(lens)}
                className="sanctuary-card flex flex-col justify-between rounded-xl p-4 text-left transition-all"
                style={{
                  borderColor: active ? 'var(--accent-gold)' : 'var(--border-subtle)',
                  backgroundColor: active ? 'var(--accent-gold-soft)' : 'var(--bg-surface)',
                }}
              >
                <div className="flex items-center justify-between">
                  <span
                    className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.14em]"
                    style={{ color: active ? 'var(--accent-gold)' : 'var(--text-primary)' }}
                  >
                    <Icon className="h-3.5 w-3.5" style={{ color: 'var(--accent-gold)' }} />
                    {LENS_META[lens].shortLabel}
                  </span>
                  <span className="font-mono text-xs" style={{ color: 'var(--text-muted)' }}>
                    {count}
                  </span>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                  {LENS_META[lens].description}
                </p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Search & Language Filter Row */}
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2"
            style={{ color: 'var(--text-muted)' }}
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search a scripture, Hebrew/Greek root, or theme..."
            className="w-full rounded-full border py-2 pl-10 pr-9 text-xs outline-none transition-colors sm:text-sm"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-subtle)',
              color: 'var(--text-primary)',
            }}
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-3 top-1/2 -translate-y-1/2"
              style={{ color: 'var(--text-muted)' }}
              aria-label="Clear search"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-1 text-[10px] font-medium uppercase tracking-[0.16em]" style={{ color: 'var(--text-muted)' }}>
            Language:
          </span>
          {BIBLICAL_LANGUAGES.map((lang) => {
            const active = langFilter === lang;
            const color =
              lang === 'Hebrew'
                ? 'var(--lang-hebrew)'
                : lang === 'Aramaic'
                  ? 'var(--lang-aramaic)'
                  : 'var(--lang-greek)';
            const bg =
              lang === 'Hebrew'
                ? 'var(--lang-hebrew-soft)'
                : lang === 'Aramaic'
                  ? 'var(--lang-aramaic-soft)'
                  : 'var(--lang-greek-soft)';
            return (
              <button
                key={lang}
                onClick={() => setLangFilter(active ? null : lang)}
                className="rounded-full border px-3 py-1 text-[11px] font-medium transition-all"
                style={{
                  backgroundColor: active ? bg : 'transparent',
                  borderColor: active ? color : 'var(--border-muted)',
                  color: active ? color : 'var(--text-secondary)',
                }}
              >
                {lang}
              </button>
            );
          })}
        </div>
      </div>

      {/* Sub-theme Pills */}
      {(lensFilter === 'topical' || lensFilter === 'categorical' || lensFilter === 'all') && (
        <div className="mb-8 flex flex-wrap gap-1.5">
          {(lensFilter === 'categorical' ? CATEGORICAL_THEMES : TOPICAL_THEMES).map((themeName) => {
            const active = subFilter === themeName;
            return (
              <button
                key={themeName}
                onClick={() => setSubFilter(active ? null : themeName)}
                className="rounded-full border px-3 py-1 text-[11px] transition-all"
                style={{
                  backgroundColor: active ? 'var(--accent-gold-soft)' : 'var(--bg-inset)',
                  borderColor: active ? 'var(--border-strong)' : 'var(--border-muted)',
                  color: active ? 'var(--accent-gold)' : 'var(--text-secondary)',
                }}
              >
                {themeName}
              </button>
            );
          })}
          {subFilter && (
            <button
              onClick={() => setSubFilter(null)}
              className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px]"
              style={{ color: 'var(--text-muted)' }}
            >
              <X className="h-3 w-3" /> Clear filter
            </button>
          )}
        </div>
      )}

      {/* Revelation Card Grid */}
      {filtered.length === 0 ? (
        <div className="sanctuary-card rounded-2xl p-12 text-center">
          <p className="font-display text-2xl font-semibold" style={{ color: 'var(--text-primary)' }}>
            No matching unveilings in this view yet
          </p>
          <p className="mx-auto mt-2 max-w-md text-sm" style={{ color: 'var(--text-secondary)' }}>
            {headingOverride
              ? 'Explore The Vault or launch the Live Engine to discover and save your first revelation.'
              : 'Clear your filters—or ask the Live AI Revelation Engine to excavate this exact thread fresh from Scripture.'}
          </p>
          <button
            onClick={() => onOpenEngine(lensFilter === 'all' ? 'multi-connection' : lensFilter)}
            className="mt-6 inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.16em]"
            style={{
              backgroundColor: 'var(--accent-gold)',
              color: 'var(--bg-canvas)',
            }}
          >
            <Sparkles className="h-3.5 w-3.5" />
            Ask the Live Engine
          </button>
        </div>
      ) : (
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((rev) => {
            const bookChain = Array.from(new Set(rev.canonArc.map((a) => a.book))).slice(0, 5);
            const saved = savedIds.has(rev.id);
            const isDownloading = downloadingId === rev.id;

            return (
              <article
                key={rev.id}
                role="button"
                tabIndex={0}
                onClick={() => onSelectRevelation(rev)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectRevelation(rev);
                  }
                }}
                className="sanctuary-card group flex h-full cursor-pointer flex-col rounded-2xl p-6 text-left transition-all duration-300 hover:-translate-y-1 focus:outline-none focus:ring-1"
                style={{ borderColor: 'var(--border-subtle)' }}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className="rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.16em]"
                    style={{
                      backgroundColor: 'var(--accent-gold-soft)',
                      color: 'var(--accent-gold)',
                    }}
                  >
                    {LENS_META[rev.lens].shortLabel}
                  </span>
                  <div className="flex items-center gap-2">
                    {rev.isLiveGenerated && (
                      <Sparkles className="h-3.5 w-3.5" style={{ color: 'var(--lang-aramaic)' }} />
                    )}
                    {saved && (
                      <Bookmark
                        className="h-3.5 w-3.5 fill-current"
                        style={{ color: 'var(--accent-gold)' }}
                      />
                    )}
                  </div>
                </div>

                <h2
                  className="font-display mt-4 text-2xl font-semibold leading-tight transition-colors"
                  style={{ color: 'var(--text-primary)' }}
                >
                  {rev.title}
                </h2>
                <p
                  className="mt-1.5 text-xs font-medium leading-snug"
                  style={{ color: 'var(--accent-gold)' }}
                >
                  {rev.subtitle}
                </p>

                <p
                  className="font-scripture mt-3.5 flex-1 text-sm italic leading-relaxed"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  “{rev.epigraph}”
                </p>

                <div className="gilded-rule my-4" />

                {/* Mini Book Span Strip */}
                <div className="flex flex-wrap items-center gap-1 text-[10px]" style={{ color: 'var(--text-muted)' }}>
                  {bookChain.map((b, i) => (
                    <span key={`${b}-${i}`} className="inline-flex items-center gap-1">
                      <span>{b}</span>
                      {i < bookChain.length - 1 && (
                        <span style={{ color: 'var(--accent-gold)', opacity: 0.55 }}>→</span>
                      )}
                    </span>
                  ))}
                  {rev.canonArc.length > 5 && <span>…</span>}
                </div>

                <div className="mt-3 flex flex-wrap gap-1">
                  {rev.languages.map((lang) => (
                    <span
                      key={lang}
                      className="rounded px-2 py-0.5 text-[10px] font-medium"
                      style={{
                        backgroundColor:
                          lang === 'Hebrew'
                            ? 'var(--lang-hebrew-soft)'
                            : lang === 'Aramaic'
                              ? 'var(--lang-aramaic-soft)'
                              : 'var(--lang-greek-soft)',
                        color:
                          lang === 'Hebrew'
                            ? 'var(--lang-hebrew)'
                            : lang === 'Aramaic'
                              ? 'var(--lang-aramaic)'
                              : 'var(--lang-greek)',
                      }}
                    >
                      {lang}
                    </span>
                  ))}
                </div>

                {/* Card Actions Row */}
                <div
                  className="mt-4 flex items-center justify-between gap-2 border-t pt-3.5"
                  style={{ borderColor: 'var(--border-muted)' }}
                >
                  <button
                    type="button"
                    onClick={(e) => handleDownloadOne(e, rev)}
                    disabled={isDownloading}
                    className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[10px] font-semibold uppercase tracking-wider transition-colors hover:opacity-90 disabled:opacity-60"
                    style={{
                      borderColor: 'var(--border-strong)',
                      backgroundColor: 'var(--bg-inset)',
                      color: 'var(--accent-gold)',
                    }}
                  >
                    {isDownloading ? (
                      <RefreshCw className="h-3 w-3 animate-spin" />
                    ) : (
                      <Download className="h-3 w-3" />
                    )}
                    {isDownloading ? 'PDF…' : 'Download Revelation'}
                  </button>

                  <span
                    className="inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider"
                    style={{ color: 'var(--accent-gold)' }}
                  >
                    Read
                    <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
                  </span>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

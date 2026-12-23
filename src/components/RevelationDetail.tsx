'use client';

import { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  BookmarkCheck,
  Check,
  Copy,
  Download,
  Printer,
  RefreshCw,
  Scale,
  Sparkles,
} from 'lucide-react';
import { LENS_META, type Revelation } from '@/types/revelation';
import { downloadSingleRevelationPdf } from '@/lib/pdf-download';
import { CanonArcVisualizer } from './CanonArcVisualizer';
import { LexiconCard } from './LexiconCard';

interface RevelationDetailProps {
  revelation: Revelation;
  isSaved: boolean;
  onToggleSave: (rev: Revelation) => void;
  onBack: () => void;
  onExploreThread: (thread: string) => void;
}

function buildMarkdownExport(rev: Revelation): string {
  const lines: string[] = [];
  lines.push(`# ${rev.title}`);
  lines.push(`*${rev.subtitle}*`);
  lines.push('');
  lines.push(`> ${rev.epigraph}`);
  lines.push('');
  lines.push(`**Lens:** ${LENS_META[rev.lens].label} | **Depth:** ${rev.depthTier} | **Languages:** ${rev.languages.join(', ')}`);
  lines.push('');
  lines.push(`## Summary`);
  lines.push(rev.summary);
  lines.push('');
  lines.push(`## Canonical Arc`);
  rev.canonArc.forEach((a, idx) => {
    lines.push(`${idx + 1}. **${a.reference} (${a.translation})** — *${a.roleInWeave}*  `);
    lines.push(`   > “${a.text}”`);
  });
  lines.push('');
  lines.push(`## Original Language Word Pictures`);
  rev.lexicon.forEach((lex) => {
    lines.push(`### ${lex.word} — *${lex.transliteration}* (${lex.language}, ${lex.strongs})`);
    lines.push(`- **Literal:** ${lex.literalMeaning}`);
    lines.push(`- **Word Picture:** ${lex.wordPicture}`);
    lines.push(`- **Occurrences:** ${lex.keyOccurrences.join(', ')}`);
    lines.push('');
  });
  lines.push(`## Unveiling Movements`);
  rev.movements.forEach((m) => {
    lines.push(`### ${m.number}. ${m.heading}`);
    lines.push(m.narrative);
    lines.push('');
    m.scriptures.forEach((s) => {
      lines.push(`> “${s.quote}” — **${s.reference}**`);
      lines.push('');
    });
    if (m.comparisonTable) {
      lines.push(`#### ${m.comparisonTable.title}`);
      lines.push(`| ${m.comparisonTable.leftHeader} | ${m.comparisonTable.rightHeader} |`);
      lines.push(`| --- | --- |`);
      m.comparisonTable.rows.forEach((r) => {
        lines.push(`| ${r.left} | ${r.right} |`);
      });
      lines.push('');
    }
    if (m.progressionSteps?.length) {
      m.progressionSteps.forEach((step, i) => {
        lines.push(`${i + 1}. ${step}`);
      });
      lines.push('');
    }
    lines.push(`**Distilled Truth:** *${m.keyTakeaway}*`);
    lines.push('');
  });
  if (rev.epistemicNote) {
    lines.push(`---`);
    lines.push(`*${rev.epistemicNote}*`);
    lines.push('');
  }
  lines.push(`## Selah — Think on This`);
  lines.push(rev.phanerosisReflection);
  lines.push('');
  lines.push(`---`);
  lines.push(`*Unveiled via PHANEROSIS (φανέρωσις)*`);
  return lines.join('\n');
}

export function RevelationDetail({
  revelation,
  isSaved,
  onToggleSave,
  onBack,
  onExploreThread,
}: RevelationDetailProps) {
  const [copied, setCopied] = useState(false);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [pdfError, setPdfError] = useState<string | null>(null);
  const [showLexicon, setShowLexicon] = useState(true);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(buildMarkdownExport(revelation));
      setCopied(true);
      setTimeout(() => setCopied(false), 2400);
    } catch {
      // Fallback ignored gracefully
    }
  };

  const handleDownloadPdf = async () => {
    if (downloadingPdf) return;
    setPdfError(null);
    setDownloadingPdf(true);
    try {
      await downloadSingleRevelationPdf(revelation);
    } catch (err) {
      setPdfError(err instanceof Error ? err.message : 'Unable to download this PDF right now.');
    } finally {
      setDownloadingPdf(false);
    }
  };

  return (
    <article className="mx-auto max-w-5xl px-4 pb-24 pt-6 sm:px-6 lg:px-8">
      {/* Top Action Bar */}
      <div className="no-print mb-8 flex flex-wrap items-center justify-between gap-3">
        <button
          onClick={onBack}
          className="inline-flex items-center gap-2 rounded-full border px-4 py-2 text-xs font-medium transition-colors hover:opacity-100"
          style={{
            borderColor: 'var(--border-subtle)',
            backgroundColor: 'var(--bg-surface)',
            color: 'var(--text-secondary)',
          }}
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Archive
        </button>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => onToggleSave(revelation)}
            className="inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-medium transition-all"
            style={{
              backgroundColor: isSaved ? 'var(--accent-gold-soft)' : 'var(--bg-surface)',
              borderColor: isSaved ? 'var(--border-strong)' : 'var(--border-subtle)',
              color: isSaved ? 'var(--accent-gold)' : 'var(--text-secondary)',
            }}
          >
            {isSaved ? <BookmarkCheck className="h-3.5 w-3.5" /> : <Bookmark className="h-3.5 w-3.5" />}
            {isSaved ? 'Saved to My Unveiled' : 'Save Revelation'}
          </button>

          <button
            onClick={handleDownloadPdf}
            disabled={downloadingPdf}
            className="inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold transition-all hover:opacity-92 disabled:opacity-70"
            style={{
              backgroundColor: 'var(--accent-gold)',
              color: 'var(--bg-canvas)',
            }}
          >
            {downloadingPdf ? (
              <RefreshCw className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Download className="h-3.5 w-3.5" />
            )}
            {downloadingPdf ? 'Preparing PDF…' : 'Download Revelation'}
          </button>

          <button
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-medium transition-colors"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-subtle)',
              color: copied ? 'var(--accent-gold)' : 'var(--text-secondary)',
            }}
          >
            {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? 'Copied Markdown' : 'Copy Study'}
          </button>

          <button
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-medium transition-colors"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-subtle)',
              color: 'var(--text-secondary)',
            }}
            title="Print study sheet"
          >
            <Printer className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Print</span>
          </button>
        </div>
      </div>

      {pdfError && (
        <div
          className="no-print mb-6 rounded-xl border px-4 py-2.5 text-xs"
          style={{
            backgroundColor: 'rgba(185, 68, 56, 0.12)',
            borderColor: 'rgba(219, 98, 84, 0.45)',
            color: 'var(--text-primary)',
          }}
        >
          {pdfError}
        </div>
      )}

      {/* Hero Title Block */}
      <header className="mb-10 text-center">
        <div className="mb-4 flex flex-wrap items-center justify-center gap-2">
          <span
            className="rounded-full border px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.2em]"
            style={{
              backgroundColor: 'var(--accent-gold-soft)',
              borderColor: 'var(--border-strong)',
              color: 'var(--accent-gold)',
            }}
          >
            {LENS_META[revelation.lens].label}
          </span>
          <span
            className="rounded-full border px-3 py-1 text-[10px] font-medium uppercase tracking-[0.18em]"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-muted)',
              color: 'var(--text-muted)',
            }}
          >
            {revelation.depthTier} Depth
          </span>
          {revelation.isLiveGenerated && (
            <span
              className="inline-flex items-center gap-1 rounded-full border px-3 py-1 text-[10px] font-medium uppercase tracking-[0.16em]"
              style={{
                backgroundColor: 'var(--lang-aramaic-soft)',
                borderColor: 'rgba(130, 179, 144, 0.35)',
                color: 'var(--lang-aramaic)',
              }}
            >
              <Sparkles className="h-3 w-3" />
              {revelation.modelLabel ? `Live · ${revelation.modelLabel}` : 'Live Unveiling'}
            </span>
          )}
          {revelation.persisted && (
            <span
              className="inline-flex items-center gap-1 rounded-full border px-3 py-1 text-[10px] font-medium uppercase tracking-[0.16em]"
              style={{
                backgroundColor: 'var(--accent-gold-soft)',
                borderColor: 'var(--border-strong)',
                color: 'var(--accent-gold)',
              }}
            >
              <Check className="h-3 w-3" />
              Permanently Added to Vault
            </span>
          )}
        </div>

        <h1
          className="font-display text-4xl font-semibold leading-[1.08] tracking-tight sm:text-5xl lg:text-6xl"
          style={{ color: 'var(--text-primary)' }}
        >
          {revelation.title}
        </h1>
        <p
          className="mt-3 text-sm font-medium tracking-wide sm:text-base"
          style={{ color: 'var(--accent-gold)' }}
        >
          {revelation.subtitle}
        </p>

        <blockquote
          className="font-display mx-auto mt-6 max-w-3xl text-xl italic leading-relaxed sm:text-2xl"
          style={{ color: 'var(--text-secondary)' }}
        >
          “{revelation.epigraph}”
        </blockquote>

        <div className="gilded-rule mx-auto my-8 max-w-xl" />

        <p
          className="mx-auto max-w-2xl text-sm leading-relaxed sm:text-[15px]"
          style={{ color: 'var(--text-secondary)' }}
        >
          {revelation.summary}
        </p>
      </header>

      {/* Interactive 66-Book Arc Visualizer */}
      <div className="mb-10">
        <CanonArcVisualizer anchors={revelation.canonArc} />
      </div>

      {/* Original-Language Word Pictures */}
      <section className="mb-12" aria-label="Original language lexicon">
        <div className="mb-4 flex items-center justify-between gap-2">
          <div>
            <p
              className="text-[11px] font-medium uppercase tracking-[0.22em]"
              style={{ color: 'var(--accent-gold)' }}
            >
              Lexical Foundation
            </p>
            <h2 className="font-display mt-0.5 text-2xl font-semibold sm:text-3xl">
              Hebrew, Greek &amp; Aramaic Word Pictures
            </h2>
          </div>
          <button
            onClick={() => setShowLexicon((v) => !v)}
            className="no-print rounded-full border px-3 py-1 text-[11px] font-medium transition-colors"
            style={{
              borderColor: 'var(--border-muted)',
              color: 'var(--text-muted)',
            }}
          >
            {showLexicon ? 'Hide' : 'Show'}
          </button>
        </div>

        {showLexicon && (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {revelation.lexicon.map((entry, idx) => (
              <LexiconCard key={`${entry.transliteration}-${idx}`} entry={entry} />
            ))}
          </div>
        )}
      </section>

      {/* Numbered Unveiling Movements */}
      <section className="space-y-10" aria-label="Unveiling movements">
        {revelation.movements.map((movement) => (
          <div
            key={movement.number}
            className="sanctuary-card rounded-2xl p-6 sm:p-8 lg:p-10"
          >
            <div className="mb-5 flex items-start gap-4">
              <span
                className="font-display flex h-10 w-10 shrink-0 items-center justify-center rounded-full border text-xl font-semibold"
                style={{
                  borderColor: 'var(--border-strong)',
                  backgroundColor: 'var(--accent-gold-soft)',
                  color: 'var(--accent-gold)',
                }}
              >
                {movement.number}
              </span>
              <div>
                <p
                  className="text-[10px] font-medium uppercase tracking-[0.22em]"
                  style={{ color: 'var(--text-muted)' }}
                >
                  Movement {movement.number}
                </p>
                <h2
                  className="font-display mt-0.5 text-2xl font-semibold leading-tight sm:text-3xl"
                  style={{ color: 'var(--text-primary)' }}
                >
                  {movement.heading}
                </h2>
              </div>
            </div>

            {/* Phanerosis Prose */}
            <div
              className="space-y-4 text-[15px] leading-[1.8] sm:text-base"
              style={{ color: 'var(--text-secondary)' }}
            >
              {movement.narrative.split(/\n\n+/).map((para, i) => (
                <p key={i}>{para}</p>
              ))}
            </div>

            {/* Verbatim Scriptures */}
            <div className="mt-6 space-y-3">
              {movement.scriptures.map((s, i) => (
                <blockquote
                  key={`${s.reference}-${i}`}
                  className="rounded-r-xl border-l-2 px-5 py-3.5"
                  style={{
                    borderColor: 'var(--accent-gold)',
                    backgroundColor: 'var(--bg-inset)',
                  }}
                >
                  <p
                    className="font-scripture text-sm italic leading-relaxed sm:text-[15px]"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    “{s.quote}”
                  </p>
                  <footer
                    className="mt-1.5 text-[11px] font-semibold uppercase tracking-[0.14em]"
                    style={{ color: 'var(--accent-gold)' }}
                  >
                    — {s.reference}
                  </footer>
                </blockquote>
              ))}
            </div>

            {/* Optional Original Language Spotlight */}
            {movement.originalLanguageSpotlight && (
              <div
                className="mt-6 rounded-xl border p-4 sm:p-5"
                style={{
                  backgroundColor:
                    movement.originalLanguageSpotlight.language === 'Hebrew'
                      ? 'var(--lang-hebrew-soft)'
                      : movement.originalLanguageSpotlight.language === 'Aramaic'
                        ? 'var(--lang-aramaic-soft)'
                        : 'var(--lang-greek-soft)',
                  borderColor: 'var(--border-subtle)',
                }}
              >
                <div className="flex flex-wrap items-baseline gap-3">
                  <span
                    className={`text-xl font-semibold sm:text-2xl ${
                      movement.originalLanguageSpotlight.language !== 'Greek'
                        ? 'rtl-script'
                        : 'font-display'
                    }`}
                    style={{
                      color:
                        movement.originalLanguageSpotlight.language === 'Hebrew'
                          ? 'var(--lang-hebrew)'
                          : movement.originalLanguageSpotlight.language === 'Aramaic'
                            ? 'var(--lang-aramaic)'
                            : 'var(--lang-greek)',
                    }}
                  >
                    {movement.originalLanguageSpotlight.word}
                  </span>
                  <span
                    className="font-scripture text-sm italic"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    {movement.originalLanguageSpotlight.transliteration}
                  </span>
                  {movement.originalLanguageSpotlight.strongs && (
                    <span className="font-mono text-[10px]" style={{ color: 'var(--text-muted)' }}>
                      ({movement.originalLanguageSpotlight.strongs})
                    </span>
                  )}
                </div>
                <p
                  className="mt-2 text-sm leading-relaxed"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  {movement.originalLanguageSpotlight.insight}
                </p>
              </div>
            )}

            {/* Optional Comparison Table */}
            {movement.comparisonTable && (
              <div className="mt-6 overflow-hidden rounded-xl border" style={{ borderColor: 'var(--border-subtle)' }}>
                <div
                  className="px-4 py-2.5 text-xs font-semibold uppercase tracking-[0.16em]"
                  style={{
                    backgroundColor: 'var(--accent-gold-soft)',
                    color: 'var(--accent-gold)',
                    borderBottom: '1px solid var(--border-subtle)',
                  }}
                >
                  {movement.comparisonTable.title}
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[460px] text-left text-sm">
                    <thead>
                      <tr
                        style={{
                          backgroundColor: 'var(--bg-elevated)',
                          borderBottom: '1px solid var(--border-muted)',
                        }}
                      >
                        <th className="w-1/2 px-4 py-2.5 text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>
                          {movement.comparisonTable.leftHeader}
                        </th>
                        <th className="w-1/2 px-4 py-2.5 text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>
                          {movement.comparisonTable.rightHeader}
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {movement.comparisonTable.rows.map((row, idx) => (
                        <tr
                          key={idx}
                          style={{
                            borderBottom:
                              idx < movement.comparisonTable!.rows.length - 1
                                ? '1px solid var(--border-muted)'
                                : 'none',
                            backgroundColor: idx % 2 === 0 ? 'var(--bg-inset)' : 'transparent',
                          }}
                        >
                          <td className="px-4 py-3 align-top text-xs leading-relaxed sm:text-sm" style={{ color: 'var(--text-secondary)' }}>
                            {row.left}
                          </td>
                          <td className="px-4 py-3 align-top text-xs leading-relaxed sm:text-sm" style={{ color: 'var(--text-primary)' }}>
                            {row.right}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Optional Progression Steps */}
            {movement.progressionSteps && movement.progressionSteps.length > 0 && (
              <ol className="mt-6 space-y-2.5">
                {movement.progressionSteps.map((step, i) => (
                  <li key={i} className="flex items-start gap-3 text-sm" style={{ color: 'var(--text-secondary)' }}>
                    <span
                      className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border text-[10px] font-semibold"
                      style={{
                        borderColor: 'var(--border-strong)',
                        color: 'var(--accent-gold)',
                      }}
                    >
                      {i + 1}
                    </span>
                    <span className="leading-relaxed">{step}</span>
                  </li>
                ))}
              </ol>
            )}

            {/* Distilled Key Takeaway */}
            <div className="gilded-rule mt-6 mb-4" />
            <p
              className="font-scripture text-sm italic leading-relaxed sm:text-[15px]"
              style={{ color: 'var(--accent-gold)' }}
            >
              ✦ {movement.keyTakeaway}
            </p>
          </div>
        ))}
      </section>

      {/* Scholarly Honesty / Epistemic Note */}
      {revelation.epistemicNote && (
        <aside
          className="mt-10 flex items-start gap-3 rounded-2xl border p-5"
          style={{
            backgroundColor: 'var(--bg-inset)',
            borderColor: 'var(--border-muted)',
          }}
        >
          <Scale className="mt-0.5 h-4 w-4 shrink-0" style={{ color: 'var(--accent-gold)' }} />
          <p className="text-xs leading-relaxed sm:text-[13px]" style={{ color: 'var(--text-muted)' }}>
            {revelation.epistemicNote}
          </p>
        </aside>
      )}

      {/* Selah — Phanerosis Reflection */}
      <section
        className="sanctuary-card mt-10 rounded-2xl p-7 text-center sm:p-10"
        style={{
          background:
            'linear-gradient(180deg, var(--bg-surface) 0%, color-mix(in srgb, var(--accent-gold-soft) 65%, var(--bg-surface)) 100%)',
          borderColor: 'var(--border-strong)',
        }}
      >
        <p
          className="text-[11px] font-semibold uppercase tracking-[0.28em]"
          style={{ color: 'var(--accent-gold)' }}
        >
          Selah · Think on This
        </p>
        <div className="gilded-rule mx-auto my-5 max-w-xs" />
        <div
          className="font-scripture mx-auto max-w-2xl space-y-4 text-base italic leading-[1.85] sm:text-lg"
          style={{ color: 'var(--text-primary)' }}
        >
          {revelation.phanerosisReflection.split(/\n\n+/).map((para, i) => (
            <p key={i}>{para}</p>
          ))}
        </div>
      </section>

      {/* Continue Deeper Threads */}
      <section className="no-print mt-12">
        <div className="mb-4 text-center">
          <p
            className="text-[11px] font-medium uppercase tracking-[0.24em]"
            style={{ color: 'var(--accent-gold)' }}
          >
            Follow the Thread Further
          </p>
          <h3 className="font-display mt-1 text-2xl font-semibold">
            Launch Deeper Into the Live Engine
          </h3>
        </div>
        <div className="grid gap-3 md:grid-cols-3">
          {revelation.nextThreads.map((thread) => (
            <button
              key={thread}
              onClick={() => onExploreThread(thread)}
              className="sanctuary-card group flex h-full flex-col justify-between rounded-xl p-4 text-left transition-all hover:-translate-y-0.5"
            >
              <span
                className="text-xs leading-relaxed sm:text-[13px]"
                style={{ color: 'var(--text-secondary)' }}
              >
                {thread}
              </span>
              <span
                className="mt-3 inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider"
                style={{ color: 'var(--accent-gold)' }}
              >
                Unveil This
                <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-1" />
              </span>
            </button>
          ))}
        </div>
      </section>
    </article>
  );
}

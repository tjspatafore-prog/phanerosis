'use client';

import type { BiblicalLanguage, LexiconEntry } from '@/types/revelation';

function getLanguageStyle(lang: BiblicalLanguage) {
  if (lang === 'Hebrew') {
    return {
      color: 'var(--lang-hebrew)',
      bg: 'var(--lang-hebrew-soft)',
      isRtl: true,
    };
  }
  if (lang === 'Aramaic') {
    return {
      color: 'var(--lang-aramaic)',
      bg: 'var(--lang-aramaic-soft)',
      isRtl: true,
    };
  }
  return {
    color: 'var(--lang-greek)',
    bg: 'var(--lang-greek-soft)',
    isRtl: false,
  };
}

export function LexiconCard({ entry }: { entry: LexiconEntry }) {
  const style = getLanguageStyle(entry.language);

  return (
    <article
      className="sanctuary-card flex h-full flex-col rounded-2xl p-5 transition-all"
      style={{ backgroundColor: 'var(--bg-surface)' }}
    >
      <div className="flex items-center justify-between gap-2">
        <span
          className="rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.16em]"
          style={{
            backgroundColor: style.bg,
            color: style.color,
          }}
        >
          {entry.language}
        </span>
        <span
          className="rounded border px-2 py-0.5 font-mono text-[10px]"
          style={{
            borderColor: 'var(--border-muted)',
            color: 'var(--text-muted)',
          }}
        >
          {entry.strongs}
        </span>
      </div>

      <div className="mt-4">
        <div
          className={`text-2xl font-semibold leading-snug sm:text-3xl ${
            style.isRtl ? 'rtl-script text-right' : 'font-display'
          }`}
          style={{ color: style.color }}
        >
          {entry.word}
        </div>
        <p
          className="font-scripture mt-1 text-sm italic"
          style={{ color: 'var(--text-primary)' }}
        >
          {entry.transliteration}
        </p>
        <p
          className="mt-1 text-xs font-medium uppercase tracking-wider"
          style={{ color: 'var(--accent-gold)' }}
        >
          {entry.literalMeaning}
        </p>
      </div>

      <div className="gilded-rule my-3.5" />

      <p
        className="flex-1 text-sm leading-relaxed"
        style={{ color: 'var(--text-secondary)' }}
      >
        {entry.wordPicture}
      </p>

      <div className="mt-4 flex flex-wrap gap-1.5">
        {entry.keyOccurrences.map((occ) => (
          <span
            key={occ}
            className="rounded-md border px-2 py-0.5 text-[10px]"
            style={{
              backgroundColor: 'var(--bg-inset)',
              borderColor: 'var(--border-muted)',
              color: 'var(--text-muted)',
            }}
          >
            {occ}
          </span>
        ))}
      </div>
    </article>
  );
}

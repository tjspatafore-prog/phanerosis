'use client';

import { useMemo, useState } from 'react';
import type { ScriptureAnchor } from '@/types/revelation';
import { BIBLE_BOOKS, DIVISION_SEGMENTS, resolveBookIndex } from '@/lib/bible-books';

interface CanonArcVisualizerProps {
  anchors: ScriptureAnchor[];
  onSelectAnchor?: (anchor: ScriptureAnchor) => void;
}

const SVG_WIDTH = 960;
const SVG_HEIGHT = 270;
const PAD_X = 28;
const BASE_Y = 212;

export function CanonArcVisualizer({ anchors, onSelectAnchor }: CanonArcVisualizerProps) {
  const [activeIndex, setActiveIndex] = useState<number>(0);

  const mapped = useMemo(() => {
    const usableWidth = SVG_WIDTH - PAD_X * 2;
    return anchors.map((anchor, idx) => {
      const bookIdx = resolveBookIndex(anchor.book || anchor.reference);
      const book = BIBLE_BOOKS[bookIdx];
      const x = PAD_X + (bookIdx / 65) * usableWidth;
      return { anchor, idx, bookIdx, book, x };
    });
  }, [anchors]);

  // Build luminous quadratic Bezier arcs connecting consecutive anchors
  const arcs = useMemo(() => {
    const result: Array<{
      id: string;
      d: string;
      stroke: string;
      kind: 'ot-nt' | 'ot-ot' | 'nt-nt';
      fromIdx: number;
      toIdx: number;
    }> = [];

    for (let i = 0; i < mapped.length - 1; i++) {
      const a = mapped[i];
      const b = mapped[i + 1];
      const x1 = a.x;
      const x2 = b.x;
      const distance = Math.abs(x2 - x1);
      const midX = (x1 + x2) / 2;
      const arcHeight = Math.min(182, Math.max(44, distance * 0.36 + (i % 2) * 14));
      const cpY = BASE_Y - arcHeight;

      const sameTestament = a.book.testament === b.book.testament;
      let kind: 'ot-nt' | 'ot-ot' | 'nt-nt' = 'ot-nt';
      let stroke = 'var(--accent-gold)';
      if (sameTestament && a.book.testament === 'OT') {
        kind = 'ot-ot';
        stroke = 'var(--lang-hebrew)';
      } else if (sameTestament && a.book.testament === 'NT') {
        kind = 'nt-nt';
        stroke = 'var(--lang-greek)';
      }

      result.push({
        id: `${i}-${i + 1}`,
        d: `M ${x1} ${BASE_Y} Q ${midX} ${cpY} ${x2} ${BASE_Y}`,
        stroke,
        kind,
        fromIdx: i,
        toIdx: i + 1,
      });
    }

    return result;
  }, [mapped]);

  const active = mapped[activeIndex] ?? mapped[0];
  const usableWidth = SVG_WIDTH - PAD_X * 2;
  const otEndX = PAD_X + (38.5 / 65) * usableWidth;

  return (
    <section
      aria-label="Canonical cross-reference arc visualization"
      className="sanctuary-card overflow-hidden rounded-2xl p-4 sm:p-6"
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p
            className="text-[11px] font-medium uppercase tracking-[0.22em]"
            style={{ color: 'var(--accent-gold)' }}
          >
            Canonical Architecture · 66 Books
          </p>
          <h3 className="font-display mt-0.5 text-xl font-semibold sm:text-2xl">
            Scripture Weave Across the Ages
          </h3>
        </div>
        <div className="flex flex-wrap items-center gap-3 text-[11px]" style={{ color: 'var(--text-muted)' }}>
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full" style={{ backgroundColor: 'var(--accent-gold)' }} />
            OT ↔ NT Bridge
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full" style={{ backgroundColor: 'var(--lang-hebrew)' }} />
            OT Thread
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full" style={{ backgroundColor: 'var(--lang-greek)' }} />
            NT Thread
          </span>
        </div>
      </div>

      {/* Responsive SVG Canvas */}
      <div className="w-full overflow-x-auto pb-1">
        <svg
          viewBox={`0 0 ${SVG_WIDTH} ${SVG_HEIGHT}`}
          className="h-auto w-full min-w-[640px]"
          role="img"
          aria-label="Cross-reference arcs spanning Genesis to Revelation"
        >
          <defs>
            <filter id="phanerosis-glow" x="-30%" y="-30%" width="160%" height="160%">
              <feGaussianBlur stdDeviation="2.5" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* Subtle Testament divider */}
          <line
            x1={otEndX}
            y1={24}
            x2={otEndX}
            y2={BASE_Y + 38}
            stroke="var(--border-muted)"
            strokeDasharray="4 4"
            strokeWidth="1"
          />
          <text
            x={otEndX - 10}
            y={34}
            textAnchor="end"
            fill="var(--text-muted)"
            fontSize="10"
            letterSpacing="0.14em"
          >
            OLD TESTAMENT
          </text>
          <text
            x={otEndX + 10}
            y={34}
            textAnchor="start"
            fill="var(--text-muted)"
            fontSize="10"
            letterSpacing="0.14em"
          >
            NEW TESTAMENT
          </text>

          {/* Arcs */}
          {arcs.map((arc) => {
            const isHighlighted = arc.fromIdx === activeIndex || arc.toIdx === activeIndex;
            return (
              <path
                key={arc.id}
                d={arc.d}
                fill="none"
                stroke={arc.stroke}
                strokeWidth={isHighlighted ? 2.4 : 1.35}
                strokeOpacity={isHighlighted ? 0.96 : 0.42}
                filter={isHighlighted ? 'url(#phanerosis-glow)' : undefined}
                className="transition-all duration-300"
              />
            );
          })}

          {/* Baseline Ledger */}
          <line
            x1={PAD_X}
            y1={BASE_Y}
            x2={SVG_WIDTH - PAD_X}
            y2={BASE_Y}
            stroke="var(--border-strong)"
            strokeWidth="1"
            opacity="0.65"
          />

          {/* 66 Book Ticks */}
          {BIBLE_BOOKS.map((book) => {
            const x = PAD_X + (book.index / 65) * usableWidth;
            const hasNode = mapped.some((m) => m.bookIdx === book.index);
            return (
              <line
                key={book.index}
                x1={x}
                y1={BASE_Y - (hasNode ? 6 : 3)}
                x2={x}
                y2={BASE_Y + (hasNode ? 8 : 5)}
                stroke={hasNode ? 'var(--accent-gold)' : 'var(--border-muted)'}
                strokeWidth={hasNode ? 1.6 : 0.8}
              />
            );
          })}

          {/* Division Bands */}
          {DIVISION_SEGMENTS.map((seg) => {
            const xStart = PAD_X + (seg.startIndex / 65) * usableWidth;
            const xEnd = PAD_X + (seg.endIndex / 65) * usableWidth;
            const mid = (xStart + xEnd) / 2;
            const showLabel = seg.endIndex - seg.startIndex >= 1 || seg.division === 'Revelation';
            return (
              <g key={seg.division}>
                <line
                  x1={xStart}
                  y1={BASE_Y + 20}
                  x2={xEnd}
                  y2={BASE_Y + 20}
                  stroke={seg.testament === 'OT' ? 'var(--lang-hebrew)' : 'var(--lang-greek)'}
                  strokeWidth="2.5"
                  opacity="0.35"
                  strokeLinecap="round"
                />
                {showLabel && (
                  <text
                    x={mid}
                    y={BASE_Y + 37}
                    textAnchor="middle"
                    fill="var(--text-muted)"
                    fontSize="9.5"
                    letterSpacing="0.06em"
                  >
                    {seg.label}
                  </text>
                )}
              </g>
            );
          })}

          {/* Interactive Anchor Nodes */}
          {mapped.map((m) => {
            const isSelected = m.idx === activeIndex;
            const color = m.book.testament === 'OT' ? 'var(--lang-hebrew)' : 'var(--lang-greek)';
            return (
              <g
                key={`${m.anchor.reference}-${m.idx}`}
                className="cursor-pointer"
                onMouseEnter={() => setActiveIndex(m.idx)}
                onClick={() => {
                  setActiveIndex(m.idx);
                  onSelectAnchor?.(m.anchor);
                }}
              >
                {isSelected && (
                  <circle
                    cx={m.x}
                    cy={BASE_Y}
                    r={12}
                    fill="var(--accent-gold-soft)"
                    stroke="var(--accent-gold)"
                    strokeWidth="1"
                  />
                )}
                <circle
                  cx={m.x}
                  cy={BASE_Y}
                  r={isSelected ? 6 : 4.5}
                  fill={isSelected ? 'var(--accent-gold)' : color}
                  stroke="var(--bg-surface)"
                  strokeWidth="1.5"
                  filter={isSelected ? 'url(#phanerosis-glow)' : undefined}
                />
                <circle cx={m.x} cy={BASE_Y} r={14} fill="transparent" />
              </g>
            );
          })}
        </svg>
      </div>

      {/* Anchor Selector Chips */}
      <div className="mt-3 flex flex-wrap gap-1.5">
        {mapped.map((m) => {
          const isSelected = m.idx === activeIndex;
          return (
            <button
              key={`chip-${m.anchor.reference}-${m.idx}`}
              onClick={() => {
                setActiveIndex(m.idx);
                onSelectAnchor?.(m.anchor);
              }}
              className="rounded-full border px-2.5 py-1 text-[11px] font-medium transition-all"
              style={{
                backgroundColor: isSelected ? 'var(--accent-gold-soft)' : 'var(--bg-inset)',
                borderColor: isSelected ? 'var(--border-strong)' : 'var(--border-muted)',
                color: isSelected ? 'var(--accent-gold)' : 'var(--text-secondary)',
              }}
            >
              <span className="opacity-65 mr-1">{m.idx + 1}.</span>
              {m.anchor.reference}
            </button>
          );
        })}
      </div>

      {/* Active Scripture Plaque */}
      {active && (
        <div
          className="mt-4 rounded-xl border p-4 transition-all"
          style={{
            backgroundColor: 'var(--bg-inset)',
            borderColor: 'var(--border-subtle)',
          }}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span
                className="rounded px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider"
                style={{
                  backgroundColor:
                    active.book.testament === 'OT'
                      ? 'var(--lang-hebrew-soft)'
                      : 'var(--lang-greek-soft)',
                  color:
                    active.book.testament === 'OT'
                      ? 'var(--lang-hebrew)'
                      : 'var(--lang-greek)',
                }}
              >
                {active.book.testament} · {active.book.division}
              </span>
              <span className="font-display text-lg font-semibold" style={{ color: 'var(--text-primary)' }}>
                {active.anchor.reference}
              </span>
              <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                ({active.anchor.translation})
              </span>
            </div>
            <span
              className="text-xs font-medium italic"
              style={{ color: 'var(--accent-gold)' }}
            >
              {active.anchor.roleInWeave}
            </span>
          </div>
          <p
            className="font-scripture mt-2 text-sm italic leading-relaxed sm:text-[15px]"
            style={{ color: 'var(--text-secondary)' }}
          >
            “{active.anchor.text}”
          </p>
        </div>
      )}
    </section>
  );
}

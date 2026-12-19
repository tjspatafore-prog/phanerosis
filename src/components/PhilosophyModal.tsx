'use client';

import { X } from 'lucide-react';

interface PhilosophyModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function PhilosophyModal({ isOpen, onClose }: PhilosophyModalProps) {
  if (!isOpen) return null;

  const pillars = [
    {
      title: 'Original-Language Word Pictures',
      body: 'Excavates Hebrew consonantal roots, Aramaic idioms, and New Testament Greek nuances alongside Septuagint (LXX) bridges invisible in standard English.',
    },
    {
      title: 'Scripture Interpreting Scripture',
      body: 'Follows the 65,000+ cross-references threading Genesis through Revelation—catching what happens immediately before and after overlooked verses.',
    },
    {
      title: 'Epistemic Honesty',
      body: 'Distinguishes unambiguous textual citations from shared wordplays, debated etymologies, or gematria—never forcing doctrine on fragile ground.',
    },
    {
      title: 'Encounter Over Biography',
      body: 'Speaks in Phanerosis’ voice: unhurried, piercing, contemplative—pulling back the veil so you move from studying a distant book to beholding a Living Face.',
    },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(5, 7, 10, 0.78)', backdropFilter: 'blur(6px)' }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="philosophy-modal-title"
      onClick={onClose}
    >
      <div
        className="sanctuary-card relative max-h-[88vh] w-full max-w-2xl overflow-y-auto rounded-2xl p-6 sm:p-8"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onClose}
          className="absolute right-4 top-4 rounded-full border p-2 transition-opacity hover:opacity-100"
          style={{
            borderColor: 'var(--border-muted)',
            color: 'var(--text-secondary)',
          }}
          aria-label="Close modal"
        >
          <X className="h-4 w-4" />
        </button>

        <p
          className="text-[11px] font-medium uppercase tracking-[0.24em]"
          style={{ color: 'var(--accent-gold)' }}
        >
          φανέρωσις · Strong’s G5321
        </p>
        <h2
          id="philosophy-modal-title"
          className="font-display mt-1 text-3xl font-semibold sm:text-4xl"
        >
          What Is Phanerosis?
        </h2>

        <p
          className="font-scripture mt-4 text-base italic leading-relaxed"
          style={{ color: 'var(--accent-gold)' }}
        >
          “But the manifestation [phanerosis] of the Spirit is given to every man to profit withal.”
          <span className="ml-2 not-italic text-xs" style={{ color: 'var(--text-muted)' }}>
            — 1 Corinthians 12:7
          </span>
        </p>

        <p className="mt-4 text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
          In Koine Greek, <em>phanerosis</em> means making visible what was always present yet hidden in
          plain sight—not inventing new doctrine, but lifting the veil from what God already etched inside
          the 66 books of Scripture.
        </p>

        <div className="gilded-rule my-6" />

        <div className="grid gap-4 sm:grid-cols-2">
          {pillars.map((pillar) => (
            <div
              key={pillar.title}
              className="rounded-xl border p-4"
              style={{
                backgroundColor: 'var(--bg-inset)',
                borderColor: 'var(--border-subtle)',
              }}
            >
              <h3
                className="font-display text-lg font-semibold"
                style={{ color: 'var(--text-primary)' }}
              >
                {pillar.title}
              </h3>
              <p
                className="mt-1.5 text-xs leading-relaxed"
                style={{ color: 'var(--text-secondary)' }}
              >
                {pillar.body}
              </p>
            </div>
          ))}
        </div>

        <div
          className="mt-6 rounded-xl border p-4 text-xs leading-relaxed"
          style={{
            backgroundColor: 'var(--accent-gold-soft)',
            borderColor: 'var(--border-strong)',
            color: 'var(--text-secondary)',
          }}
        >
          <strong style={{ color: 'var(--accent-gold)' }}>Live AI Engine &amp; Vercel Deployment:</strong>{' '}
          The Vault is available immediately with 9 deeply curated multi-connection revelations. The Live
          Engine connects through <strong>Vercel AI Gateway</strong> using automatic OIDC authentication when
          deployed on Vercel (or <code>AI_GATEWAY_API_KEY</code> in <code>.env.local</code> for local
          exploration).
        </div>

        <div className="mt-6 flex justify-end">
          <button
            onClick={onClose}
            className="rounded-full px-6 py-2 text-xs font-semibold uppercase tracking-[0.16em] transition-opacity hover:opacity-90"
            style={{
              backgroundColor: 'var(--accent-gold)',
              color: 'var(--bg-canvas)',
            }}
          >
            Enter the Sanctuary
          </button>
        </div>
      </div>
    </div>
  );
}

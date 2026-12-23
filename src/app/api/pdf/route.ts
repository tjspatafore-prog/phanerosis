import { NextResponse } from 'next/server';
import { metric } from '@vercel/functions';
import { z } from 'zod';
import { getAllSiteRevelations } from '@/lib/revelation-store';
import { generateRevelationsPdf, slugifyFilename } from '@/lib/pdf-generator';
import type { Revelation } from '@/types/revelation';

export const maxDuration = 60;
export const dynamic = 'force-dynamic';

const PdfPostSchema = z.object({
  revelations: z.array(z.custom<Revelation>()).min(1).max(200),
  isCompendium: z.boolean().optional(),
  filename: z.string().trim().max(120).optional(),
});

function buildPdfResponse(buffer: Buffer, filename: string): Response {
  const safeName = filename.replace(/[^a-zA-Z0-9._-]/g, '-');
  return new Response(new Uint8Array(buffer), {
    status: 200,
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="${safeName}"`,
      'Cache-Control': 'no-store',
      'Content-Length': String(buffer.byteLength),
    },
  });
}

export async function GET(req: Request) {
  const startedAt = performance.now();
  const { searchParams } = new URL(req.url);
  const all = searchParams.get('all') === 'true';
  const id = searchParams.get('id')?.trim();
  const scope: 'single' | 'all' = all ? 'all' : 'single';

  try {
    const { revelations } = await getAllSiteRevelations();

    if (all) {
      const pdf = await generateRevelationsPdf(revelations, { isCompendium: true });
      metric('phanerosis.pdf.generated', 1, { outcome: 'success', scope });
      metric('phanerosis.pdf.duration_ms', Math.round(performance.now() - startedAt), { scope });
      return buildPdfResponse(pdf, 'phanerosis-all-revelations.pdf');
    }

    if (!id) {
      return NextResponse.json(
        { error: 'Provide either ?all=true or ?id=<revelation-id>.' },
        { status: 400 }
      );
    }

    const target = revelations.find((r) => r.id === id);
    if (!target) {
      return NextResponse.json({ error: 'Revelation not found.' }, { status: 404 });
    }

    const pdf = await generateRevelationsPdf([target], { isCompendium: false });
    metric('phanerosis.pdf.generated', 1, { outcome: 'success', scope });
    metric('phanerosis.pdf.duration_ms', Math.round(performance.now() - startedAt), { scope });
    return buildPdfResponse(pdf, `phanerosis-${slugifyFilename(target.title)}.pdf`);
  } catch (err) {
    console.error('[phanerosis/pdf] GET error:', err);
    const detail = err instanceof Error ? err.message.slice(0, 220) : 'Unexpected PDF error';
    metric('phanerosis.pdf.generated', 1, { outcome: 'error', scope });
    metric('phanerosis.pdf.duration_ms', Math.round(performance.now() - startedAt), { scope });
    return NextResponse.json({ error: 'Failed to generate PDF.', detail }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const startedAt = performance.now();
  let scope: 'single' | 'all' = 'single';

  try {
    let rawBody: unknown;
    try {
      rawBody = await req.json();
    } catch {
      return NextResponse.json({ error: 'Invalid JSON request body.' }, { status: 400 });
    }

    const parsed = PdfPostSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Invalid revelations payload for PDF export.' },
        { status: 400 }
      );
    }

    const { revelations, isCompendium, filename } = parsed.data;
    const valid = revelations.filter(
      (r) =>
        r &&
        typeof r === 'object' &&
        typeof r.title === 'string' &&
        Array.isArray(r.movements) &&
        Array.isArray(r.canonArc) &&
        Array.isArray(r.lexicon)
    );

    if (valid.length === 0) {
      return NextResponse.json(
        { error: 'No valid revelations provided for PDF export.' },
        { status: 400 }
      );
    }

    const compendiumMode = isCompendium ?? valid.length > 1;
    scope = compendiumMode ? 'all' : 'single';

    const pdf = await generateRevelationsPdf(valid, { isCompendium: compendiumMode });
    const downloadName =
      filename && filename.endsWith('.pdf')
        ? filename
        : compendiumMode
          ? 'phanerosis-all-revelations.pdf'
          : `phanerosis-${slugifyFilename(valid[0].title)}.pdf`;

    metric('phanerosis.pdf.generated', 1, { outcome: 'success', scope });
    metric('phanerosis.pdf.duration_ms', Math.round(performance.now() - startedAt), { scope });

    return buildPdfResponse(pdf, downloadName);
  } catch (err) {
    console.error('[phanerosis/pdf] POST error:', err);
    const detail = err instanceof Error ? err.message.slice(0, 220) : 'Unexpected PDF error';
    metric('phanerosis.pdf.generated', 1, { outcome: 'error', scope });
    metric('phanerosis.pdf.duration_ms', Math.round(performance.now() - startedAt), { scope });
    return NextResponse.json({ error: 'Failed to generate PDF.', detail }, { status: 500 });
  }
}

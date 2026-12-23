import type { Revelation } from '@/types/revelation';

function slugify(title: string): string {
  const slug = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
  return slug || 'revelation';
}

function triggerBlobDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

async function readErrorMessage(res: Response, fallbackLabel: string): Promise<string> {
  try {
    const data = (await res.json()) as { error?: string; detail?: string };
    if (data.detail) return `${data.error || fallbackLabel} (${data.detail})`;
    if (data.error) return data.error;
  } catch {
    // Non-JSON response
  }
  return `${fallbackLabel} (HTTP ${res.status})`;
}

export async function downloadSingleRevelationPdf(revelation: Revelation): Promise<void> {
  const filename = `phanerosis-${slugify(revelation.title)}.pdf`;
  const res = await fetch('/api/pdf', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      revelations: [revelation],
      isCompendium: false,
      filename,
    }),
  });

  if (!res.ok) {
    throw new Error(await readErrorMessage(res, 'PDF export failed'));
  }

  const blob = await res.blob();
  triggerBlobDownload(blob, filename);
}

export async function downloadAllRevelationsPdf(revelations: Revelation[]): Promise<void> {
  const filename = 'phanerosis-all-revelations.pdf';
  const res = await fetch('/api/pdf', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      revelations,
      isCompendium: true,
      filename,
    }),
  });

  if (!res.ok) {
    throw new Error(await readErrorMessage(res, 'Compendium PDF export failed'));
  }

  const blob = await res.blob();
  triggerBlobDownload(blob, filename);
}

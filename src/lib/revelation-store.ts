import { list, put } from '@vercel/blob';
import { CURATED_REVELATIONS } from '@/data/revelations';
import type { Revelation } from '@/types/revelation';

const BLOB_PREFIX = 'revelations/';

export function isBlobConfigured(): boolean {
  return Boolean(process.env.BLOB_READ_WRITE_TOKEN?.trim());
}

function isValidRevelationShape(data: unknown): data is Revelation {
  if (!data || typeof data !== 'object') return false;
  const obj = data as Record<string, unknown>;
  return (
    typeof obj.id === 'string' &&
    obj.id.trim().length > 0 &&
    typeof obj.title === 'string' &&
    obj.title.trim().length > 0 &&
    Array.isArray(obj.movements) &&
    obj.movements.length > 0 &&
    Array.isArray(obj.canonArc) &&
    Array.isArray(obj.lexicon)
  );
}

/**
 * Persists a newly generated revelation permanently in Vercel Blob so every
 * visitor to the site sees it in The Vault forever.
 */
export async function savePermanentRevelation(
  revelation: Revelation
): Promise<{ persisted: boolean; url?: string }> {
  if (!isBlobConfigured()) {
    return { persisted: false };
  }

  const safeId = revelation.id.replace(/[^a-zA-Z0-9_-]/g, '');
  const pathname = `${BLOB_PREFIX}${safeId}.json`;

  const blob = await put(pathname, JSON.stringify(revelation, null, 2), {
    access: 'public',
    contentType: 'application/json',
    addRandomSuffix: false,
    allowOverwrite: true,
  });

  return { persisted: true, url: blob.url };
}

/**
 * Loads all permanently stored community revelations from Vercel Blob, sorted newest first.
 */
export async function listPermanentRevelations(): Promise<Revelation[]> {
  if (!isBlobConfigured()) {
    return [];
  }

  try {
    const collectedBlobs: Array<{ url: string; uploadedAt: Date }> = [];
    let cursor: string | undefined;

    do {
      const page = await list({
        prefix: BLOB_PREFIX,
        limit: 100,
        cursor,
      });

      for (const blob of page.blobs) {
        if (blob.pathname.endsWith('.json')) {
          collectedBlobs.push({
            url: blob.url,
            uploadedAt: blob.uploadedAt,
          });
        }
      }

      cursor = page.hasMore ? page.cursor : undefined;
    } while (cursor && collectedBlobs.length < 500);

    collectedBlobs.sort((a, b) => b.uploadedAt.getTime() - a.uploadedAt.getTime());

    const results = await Promise.allSettled(
      collectedBlobs.map(async (blob) => {
        const res = await fetch(blob.url, { cache: 'no-store' });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const json = (await res.json()) as unknown;
        if (!isValidRevelationShape(json)) {
          throw new Error('Invalid revelation shape');
        }
        return json;
      })
    );

    const valid: Revelation[] = [];
    for (const r of results) {
      if (r.status === 'fulfilled') {
        valid.push(r.value);
      }
    }

    return valid;
  } catch (err) {
    console.error('[phanerosis/storage] Failed to list permanent revelations:', err);
    return [];
  }
}

/**
 * Merges permanently stored community revelations (newest first) with the 9 curated
 * Vault revelations, deduplicating by id.
 */
export async function getAllSiteRevelations(): Promise<{
  revelations: Revelation[];
  communityCount: number;
}> {
  const community = await listPermanentRevelations();
  const seen = new Set<string>();
  const merged: Revelation[] = [];

  for (const rev of community) {
    if (!seen.has(rev.id)) {
      seen.add(rev.id);
      merged.push(rev);
    }
  }

  for (const rev of CURATED_REVELATIONS) {
    if (!seen.has(rev.id)) {
      seen.add(rev.id);
      merged.push(rev);
    }
  }

  return {
    revelations: merged,
    communityCount: community.length,
  };
}

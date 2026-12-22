import { NextResponse } from 'next/server';
import { getAllSiteRevelations, isBlobConfigured } from '@/lib/revelation-store';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const { revelations, communityCount } = await getAllSiteRevelations();
    return NextResponse.json(
      {
        revelations,
        communityCount,
        storageEnabled: isBlobConfigured(),
      },
      {
        headers: {
          'Cache-Control': 'no-store',
        },
      }
    );
  } catch (err) {
    console.error('[phanerosis/revelations] GET error:', err);
    return NextResponse.json(
      { error: 'Failed to load site revelations.' },
      { status: 500 }
    );
  }
}

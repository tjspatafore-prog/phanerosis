import { NextResponse } from 'next/server';
import { generateText, Output } from 'ai';
import { metric } from '@vercel/functions';
import { z } from 'zod';
import {
  BiblicalLanguageSchema,
  DiscoveryLensSchema,
  RevelationOutputSchema,
  type Revelation,
} from '@/types/revelation';
import { buildDiscoveryPrompt, PHANEROSIS_SYSTEM_PROMPT } from '@/lib/phanerosis-prompt';

export const maxDuration = 60;

const DiscoverRequestSchema = z.object({
  lens: DiscoveryLensSchema,
  query: z.string().trim().min(2, 'Please enter a verse, word, theme, or question to explore.').max(400),
  selectedThemes: z.array(z.string()).max(6).optional(),
  selectedCategories: z.array(z.string()).max(6).optional(),
  languages: z.array(BiblicalLanguageSchema).min(1).max(3).optional(),
  translation: z.enum(['KJV', 'ESV', 'NASB']).optional(),
  depthMode: z.enum(['standard', 'deep']).optional(),
});

function hasGatewayAuth(): boolean {
  return Boolean(
    process.env.AI_GATEWAY_API_KEY?.trim() ||
      process.env.VERCEL_OIDC_TOKEN?.trim()
  );
}

export async function POST(req: Request) {
  const startedAt = performance.now();
  let lensForMetric = 'unknown';
  let depthForMetric = 'standard';

  try {
    let rawBody: unknown;
    try {
      rawBody = await req.json();
    } catch {
      return NextResponse.json(
        { error: 'Invalid JSON request body.' },
        { status: 400 }
      );
    }

    const parsed = DiscoverRequestSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: parsed.error.issues[0]?.message ?? 'Invalid discovery parameters.',
          issues: parsed.error.issues,
        },
        { status: 400 }
      );
    }

    const input = parsed.data;
    lensForMetric = input.lens;
    depthForMetric = input.depthMode ?? 'standard';

    if (!hasGatewayAuth()) {
      metric('phanerosis.discovery.requests', 1, {
        outcome: 'unconfigured',
        lens: lensForMetric,
        depth: depthForMetric,
      });
      return NextResponse.json(
        {
          code: 'GATEWAY_UNCONFIGURED',
          error: 'Live AI Discovery awaits a Vercel AI Gateway connection.',
          setupHint:
            'When deployed to Vercel, AI Gateway authenticates automatically via VERCEL_OIDC_TOKEN with zero extra provider keys. For local development, add AI_GATEWAY_API_KEY to your .env.local file (or run `vercel link && vercel env pull`), then restart the dev server.',
        },
        { status: 503 }
      );
    }

    const defaultModel =
      depthForMetric === 'deep' ? 'google/gemini-4-neon' : 'google/gemini-3.8-flash';
    const primaryModel = process.env.AI_GATEWAY_MODEL?.trim() || defaultModel;

    const fallbackModels =
      primaryModel === 'google/gemini-3.8-flash'
        ? ['google/gemini-2.5-pro']
        : ['google/gemini-3.8-flash', 'google/gemini-2.5-pro'];

    const { output, response } = await generateText({
      model: primaryModel,
      system: PHANEROSIS_SYSTEM_PROMPT,
      prompt: buildDiscoveryPrompt(input),
      output: Output.object({
        schema: RevelationOutputSchema,
      }),
      providerOptions: {
        gateway: {
          models: fallbackModels,
          tags: ['phanerosis', `lens:${input.lens}`, `depth:${depthForMetric}`],
        },
      },
    });

    if (!output) {
      throw new Error('The revelation engine returned an empty structured response.');
    }

    const revelation: Revelation = {
      ...output,
      id: `live-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      isLiveGenerated: true,
      createdAt: new Date().toISOString(),
    };

    metric('phanerosis.discovery.requests', 1, {
      outcome: 'success',
      lens: lensForMetric,
      depth: depthForMetric,
    });
    metric('phanerosis.discovery.duration_ms', Math.round(performance.now() - startedAt), {
      lens: lensForMetric,
      depth: depthForMetric,
    });

    return NextResponse.json({
      revelation,
      modelUsed: response.modelId ?? primaryModel,
    });
  } catch (err) {
    metric('phanerosis.discovery.requests', 1, {
      outcome: 'error',
      lens: lensForMetric,
      depth: depthForMetric,
    });
    metric('phanerosis.discovery.duration_ms', Math.round(performance.now() - startedAt), {
      lens: lensForMetric,
      depth: depthForMetric,
    });

    const message = err instanceof Error ? err.message : 'An unexpected error occurred.';
    const lower = message.toLowerCase();

    if (
      lower.includes('unauthenticated') ||
      lower.includes('unauthorized') ||
      lower.includes('api key') ||
      lower.includes('oidc')
    ) {
      return NextResponse.json(
        {
          code: 'GATEWAY_UNCONFIGURED',
          error: 'Authentication to Vercel AI Gateway failed.',
          setupHint:
            'Verify your AI_GATEWAY_API_KEY in .env.local or confirm Vercel OIDC is enabled on your deployed project.',
        },
        { status: 503 }
      );
    }

    if (lower.includes('credit') || lower.includes('budget') || lower.includes('quota')) {
      return NextResponse.json(
        {
          code: 'GATEWAY_BUDGET',
          error: 'The AI Gateway credit balance or budget limit was reached.',
        },
        { status: 402 }
      );
    }

    if (lower.includes('rate limit') || lower.includes('429')) {
      return NextResponse.json(
        {
          code: 'RATE_LIMITED',
          error: 'Too many unveiling requests right now. Pause a moment and try again.',
        },
        { status: 429 }
      );
    }

    return NextResponse.json(
      {
        code: 'DISCOVERY_ERROR',
        error: 'Unable to complete this revelation unveiling. Please refine your prompt and try again.',
        detail: process.env.NODE_ENV === 'development' ? message : undefined,
      },
      { status: 500 }
    );
  }
}

import { NextResponse } from 'next/server';
import { createGateway, generateText, Output } from 'ai';
import { createGoogleGenerativeAI } from '@ai-sdk/google';
import { createOpenAI } from '@ai-sdk/openai';
import { createAnthropic } from '@ai-sdk/anthropic';
import { metric } from '@vercel/functions';
import { z } from 'zod';
import {
  BiblicalLanguageSchema,
  DiscoveryLensSchema,
  MODEL_CATALOG,
  ModelPresetIdSchema,
  ReasoningEffortSchema,
  RevelationOutputSchema,
  RoutingModeSchema,
  type ProviderId,
  type Revelation,
} from '@/types/revelation';
import { buildDiscoveryPrompt, PHANEROSIS_SYSTEM_PROMPT } from '@/lib/phanerosis-prompt';

export const maxDuration = 60;

const DiscoverRequestSchema = z.object({
  lens: DiscoveryLensSchema,
  query: z
    .string()
    .trim()
    .min(2, 'Please enter a verse, word, theme, or question to explore.')
    .max(400),
  selectedThemes: z.array(z.string()).max(6).optional(),
  selectedCategories: z.array(z.string()).max(6).optional(),
  languages: z.array(BiblicalLanguageSchema).min(1).max(3).optional(),
  translation: z.enum(['KJV', 'ESV', 'NASB']).optional(),
  modelPreset: ModelPresetIdSchema.optional(),
  reasoningEffort: ReasoningEffortSchema.optional(),
  customModelId: z.string().trim().max(100).optional(),
  routingMode: RoutingModeSchema.optional(),
});

function getServerProviderKey(provider: ProviderId): string {
  if (provider === 'google') {
    return (
      process.env.GOOGLE_GENERATIVE_AI_API_KEY?.trim() ||
      process.env.GOOGLE_API_KEY?.trim() ||
      ''
    );
  }
  if (provider === 'openai') {
    return process.env.OPENAI_API_KEY?.trim() || '';
  }
  return process.env.ANTHROPIC_API_KEY?.trim() || '';
}

function getServerGatewayToken(): string {
  return (
    process.env.AI_GATEWAY_API_KEY?.trim() ||
    process.env.VERCEL_OIDC_TOKEN?.trim() ||
    ''
  );
}

function createDirectModel(provider: ProviderId, apiKey: string, modelId: string) {
  if (provider === 'google') {
    const google = createGoogleGenerativeAI({ apiKey });
    return google(modelId);
  }
  if (provider === 'openai') {
    const openai = createOpenAI({ apiKey });
    return openai(modelId);
  }
  const anthropic = createAnthropic({ apiKey });
  return anthropic(modelId);
}

export async function POST(req: Request) {
  const startedAt = performance.now();
  let lensForMetric = 'unknown';
  let modelIdForMetric = 'gemini-neon-high';
  let pathForMetric: 'direct' | 'gateway' | 'unconfigured' = 'unconfigured';

  try {
    let rawBody: unknown;
    try {
      rawBody = await req.json();
    } catch {
      return NextResponse.json({ error: 'Invalid JSON request body.' }, { status: 400 });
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
    const preset = MODEL_CATALOG[input.modelPreset ?? 'gemini-neon-high'];
    modelIdForMetric = preset.id;
    const reasoningEffort = input.reasoningEffort ?? preset.defaultReasoning;
    const routingMode = input.routingMode ?? 'auto';
    const customModel = input.customModelId?.trim() || '';

    // Per-request personal keys arrive strictly via headers (never logged or persisted)
    const headerProviderKey = req.headers.get('x-phanerosis-api-key')?.trim() || '';
    const headerGatewayKey = req.headers.get('x-phanerosis-gateway-key')?.trim() || '';

    const providerKey = headerProviderKey || getServerProviderKey(preset.provider);
    const gatewayToken = headerGatewayKey || getServerGatewayToken();

    const useDirect =
      routingMode === 'direct'
        ? Boolean(providerKey)
        : routingMode === 'auto' && Boolean(providerKey);

    const useGateway = !useDirect && routingMode !== 'direct' && Boolean(gatewayToken);

    if (!useDirect && !useGateway) {
      metric('phanerosis.discovery.requests', 1, {
        outcome: 'unconfigured',
        lens: lensForMetric,
        model: modelIdForMetric,
        path: 'unconfigured',
      });
      return NextResponse.json(
        {
          code: 'KEY_REQUIRED',
          provider: preset.provider,
          providerLabel: preset.providerLabel,
          modelLabel: preset.label,
          error: `Add your ${preset.providerLabel} API key to run ${preset.label}.`,
          setupHint: `Click "API Keys" to paste your ${preset.providerLabel} key (or upload a .env / .json keys file). Your keys remain privately inside your browser's localStorage. Alternatively, connect a Vercel AI Gateway key.`,
        },
        { status: 503 }
      );
    }

    let result;

    if (useDirect) {
      pathForMetric = 'direct';
      const resolvedModelId = customModel || preset.directModelId;
      result = await generateText({
        model: createDirectModel(preset.provider, providerKey, resolvedModelId),
        system: PHANEROSIS_SYSTEM_PROMPT,
        prompt: buildDiscoveryPrompt(input),
        reasoning: reasoningEffort,
        output: Output.object({
          schema: RevelationOutputSchema,
        }),
      });
    } else {
      pathForMetric = 'gateway';
      const resolvedGatewayModelId = customModel
        ? customModel.includes('/')
          ? customModel
          : `${preset.provider}/${customModel}`
        : preset.gatewayModelId;

      const gatewayModel = headerGatewayKey
        ? createGateway({ apiKey: headerGatewayKey })(resolvedGatewayModelId)
        : resolvedGatewayModelId;

      const gatewayOptions: {
        tags: string[];
        byok?: Record<string, Array<{ apiKey: string }>>;
      } = {
        tags: ['phanerosis', `lens:${input.lens}`, `model:${preset.id}`],
      };

      // Forward request-scoped BYOK credential only when user opted into gateway routing with a provider key
      if (providerKey) {
        gatewayOptions.byok = {
          [preset.provider]: [{ apiKey: providerKey }],
        };
      }

      result = await generateText({
        model: gatewayModel,
        system: PHANEROSIS_SYSTEM_PROMPT,
        prompt: buildDiscoveryPrompt(input),
        reasoning: reasoningEffort,
        output: Output.object({
          schema: RevelationOutputSchema,
        }),
        providerOptions: {
          gateway: gatewayOptions,
        },
      });
    }

    if (!result.output) {
      throw new Error('The revelation engine returned an empty structured response.');
    }

    const revelation: Revelation = {
      ...result.output,
      id: `live-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      isLiveGenerated: true,
      createdAt: new Date().toISOString(),
      modelLabel: `${preset.label} (${reasoningEffort})`,
    };

    metric('phanerosis.discovery.requests', 1, {
      outcome: 'success',
      lens: lensForMetric,
      model: modelIdForMetric,
      path: pathForMetric,
    });
    metric('phanerosis.discovery.duration_ms', Math.round(performance.now() - startedAt), {
      lens: lensForMetric,
      model: modelIdForMetric,
    });

    return NextResponse.json({
      revelation,
      modelUsed: result.response.modelId ?? preset.directModelId,
      routePath: pathForMetric,
    });
  } catch (err) {
    metric('phanerosis.discovery.requests', 1, {
      outcome: 'error',
      lens: lensForMetric,
      model: modelIdForMetric,
      path: pathForMetric,
    });
    metric('phanerosis.discovery.duration_ms', Math.round(performance.now() - startedAt), {
      lens: lensForMetric,
      model: modelIdForMetric,
    });

    const rawMessage = err instanceof Error ? err.message : 'An unexpected error occurred.';
    const lower = rawMessage.toLowerCase();

    if (
      lower.includes('invalid api key') ||
      lower.includes('incorrect api key') ||
      lower.includes('api key not valid') ||
      lower.includes('unauthenticated') ||
      lower.includes('unauthorized') ||
      lower.includes('authentication')
    ) {
      return NextResponse.json(
        {
          code: 'KEY_REQUIRED',
          error: 'The provider rejected the API key. Double-check your key in API Keys settings.',
          setupHint: 'Verify there are no extra spaces or expired credentials for the selected model.',
        },
        { status: 401 }
      );
    }

    if (lower.includes('credit') || lower.includes('budget') || lower.includes('quota') || lower.includes('billing')) {
      return NextResponse.json(
        {
          code: 'GATEWAY_BUDGET',
          error: 'The API account reported a quota, credit, or billing limit for this model.',
        },
        { status: 402 }
      );
    }

    if (lower.includes('model') && (lower.includes('not found') || lower.includes('does not exist') || lower.includes('access'))) {
      return NextResponse.json(
        {
          code: 'MODEL_ACCESS',
          error: 'Your key does not currently have access to that exact model ID. You can enter a custom model ID under Advanced in API Keys settings.',
        },
        { status: 404 }
      );
    }

    if (lower.includes('rate limit') || lower.includes('429')) {
      return NextResponse.json(
        {
          code: 'RATE_LIMITED',
          error: 'Rate limit reached for this provider right now. Pause a moment and try again.',
        },
        { status: 429 }
      );
    }

    return NextResponse.json(
      {
        code: 'DISCOVERY_ERROR',
        error: 'Unable to complete this revelation unveiling. Please refine your prompt and try again.',
      },
      { status: 500 }
    );
  }
}

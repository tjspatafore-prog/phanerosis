import { NextResponse } from 'next/server';
import { createGateway, generateText, Output, streamText } from 'ai';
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
  RevelationLLMOutputSchema,
  RoutingModeSchema,
  normalizeRevelationOutput,
  type ProviderId,
  type Revelation,
  type RevelationLLMOutput,
} from '@/types/revelation';
import { buildDiscoveryPrompt, PHANEROSIS_SYSTEM_PROMPT } from '@/lib/phanerosis-prompt';
import { savePermanentRevelation } from '@/lib/revelation-store';

// Vercel Fluid Compute supports 300s on all plans including Hobby
export const maxDuration = 300;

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

function extractErrorDetails(err: unknown): { message: string; statusCode?: number; name: string } {
  if (!err || typeof err !== 'object') {
    return { message: String(err ?? 'Unknown error'), name: 'UnknownError' };
  }

  const obj = err as Record<string, unknown>;
  const name = typeof obj.name === 'string' ? obj.name : 'Error';

  if (obj.lastError && typeof obj.lastError === 'object') {
    const inner = extractErrorDetails(obj.lastError);
    if (inner.message) {
      return {
        message: inner.message,
        statusCode: inner.statusCode ?? (typeof obj.statusCode === 'number' ? obj.statusCode : undefined),
        name: inner.name || name,
      };
    }
  }

  const statusCode = typeof obj.statusCode === 'number' ? obj.statusCode : undefined;
  let bodySnippet = '';

  if (typeof obj.responseBody === 'string' && obj.responseBody.trim()) {
    try {
      const parsedBody = JSON.parse(obj.responseBody) as Record<string, unknown>;
      const nestedErr = parsedBody.error as Record<string, unknown> | string | undefined;
      if (typeof nestedErr === 'string') {
        bodySnippet = nestedErr;
      } else if (nestedErr && typeof nestedErr === 'object' && typeof nestedErr.message === 'string') {
        bodySnippet = nestedErr.message;
      } else if (typeof parsedBody.message === 'string') {
        bodySnippet = parsedBody.message;
      }
    } catch {
      bodySnippet = obj.responseBody.trim().slice(0, 220);
    }
  }

  const baseMessage = typeof obj.message === 'string' ? obj.message : 'An unexpected error occurred.';
  const combined =
    bodySnippet && !baseMessage.includes(bodySnippet)
      ? `${baseMessage} — ${bodySnippet}`
      : baseMessage;

  return { message: combined, statusCode, name };
}

function sanitizeErrorDetail(raw: string, secrets: string[]): string {
  let clean = raw;
  for (const secret of secrets) {
    if (secret && secret.length >= 6) {
      clean = clean.split(secret).join('[REDACTED]');
    }
  }
  clean = clean
    .replace(/\b(sk-ant-[A-Za-z0-9_-]{8,})\b/g, '[REDACTED]')
    .replace(/\b(sk-[A-Za-z0-9_-]{12,})\b/g, '[REDACTED]')
    .replace(/\b(AIza[A-Za-z0-9_-]{12,})\b/g, '[REDACTED]')
    .replace(/\b(vck_[A-Za-z0-9_-]{12,})\b/g, '[REDACTED]')
    .replace(/\s+/g, ' ')
    .trim();
  return clean.slice(0, 280);
}

function isStructuredOutputFailure(name: string, message: string): boolean {
  const lowerName = name.toLowerCase();
  const lowerMsg = message.toLowerCase();
  return (
    lowerName.includes('noobjectgenerated') ||
    lowerName.includes('typevalidation') ||
    lowerName.includes('jsonparse') ||
    lowerMsg.includes('response_format') ||
    lowerMsg.includes('json schema') ||
    lowerMsg.includes('structured output') ||
    lowerMsg.includes('schema validation') ||
    lowerMsg.includes('could not parse') ||
    lowerMsg.includes('no object generated') ||
    lowerMsg.includes('did not match schema')
  );
}

function classifyError(
  statusCode: number | undefined,
  sanitizedDetail: string
): { code: string; error: string; setupHint?: string } {
  const lower = sanitizedDetail.toLowerCase();

  if (
    statusCode === 401 ||
    lower.includes('invalid api key') ||
    lower.includes('incorrect api key') ||
    lower.includes('api key not valid') ||
    lower.includes('invalid x-api-key') ||
    lower.includes('unauthenticated') ||
    lower.includes('unauthorized')
  ) {
    return {
      code: 'KEY_REQUIRED',
      error: 'The provider rejected the API key. Double-check your key in API Keys settings.',
      setupHint: 'Verify there are no extra spaces or expired credentials for the selected model.',
    };
  }

  if (
    statusCode === 402 ||
    lower.includes('credit') ||
    lower.includes('budget') ||
    lower.includes('quota') ||
    lower.includes('billing') ||
    lower.includes('insufficient')
  ) {
    return {
      code: 'GATEWAY_BUDGET',
      error: 'The API account reported a quota, credit, or billing limit for this model.',
    };
  }

  if (
    statusCode === 404 ||
    (lower.includes('model') &&
      (lower.includes('not found') ||
        lower.includes('does not exist') ||
        lower.includes('not_found') ||
        lower.includes('not supported') ||
        lower.includes('access')))
  ) {
    return {
      code: 'MODEL_ACCESS',
      error:
        'Your key does not currently have access to that exact model ID. You can test your key or enter a custom model ID under Advanced in API Keys settings.',
    };
  }

  if (statusCode === 429 || lower.includes('rate limit') || lower.includes('too many requests')) {
    return {
      code: 'RATE_LIMITED',
      error: 'Rate limit reached for this provider right now. Pause a moment and try again.',
    };
  }

  if (
    statusCode === 504 ||
    lower.includes('timeout') ||
    lower.includes('timed out') ||
    lower.includes('aborted')
  ) {
    return {
      code: 'TIMEOUT',
      error:
        'The request took longer than expected. Try switching Reasoning Effort to Low or Medium and running again.',
    };
  }

  if (
    lower.includes('content-filter') ||
    lower.includes('recitation') ||
    lower.includes('safety') ||
    lower.includes('prohibited_content')
  ) {
    return {
      code: 'CONTENT_FILTER',
      error:
        'The provider’s content or recitation filter paused this response. Try switching Translation to KJV, choosing Fable 5.2 or GPT Astra 6.3, or slightly rephrasing your prompt.',
    };
  }

  return {
    code: 'DISCOVERY_ERROR',
    error: 'Unable to complete this revelation unveiling. See diagnostic detail below.',
  };
}

function extractJsonObject(text: string): unknown {
  const trimmed = text.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1].trim() : trimmed;
  try {
    return JSON.parse(candidate);
  } catch {
    const start = candidate.indexOf('{');
    const end = candidate.lastIndexOf('}');
    if (start !== -1 && end > start) {
      return JSON.parse(candidate.slice(start, end + 1));
    }
    throw new Error('Fallback response did not contain a valid JSON object.');
  }
}

const RAW_JSON_SHAPE_HINT = `Return ONLY a single valid JSON object (no markdown fences, no commentary before or after) matching these exact keys:
{
  "title": string,
  "subtitle": string,
  "epigraph": string,
  "lens": "topical" | "categorical" | "multi-connection",
  "topicalThemes": string[],
  "categoricalThemes": string[],
  "languages": ("Hebrew" | "Greek" | "Aramaic")[],
  "depthTier": "Deep" | "Profound" | "Unsearchable",
  "summary": string,
  "canonArc": [{ "reference": string, "book": string, "text": string, "translation": string, "roleInWeave": string }],
  "lexicon": [{ "word": string, "transliteration": string, "language": "Hebrew" | "Greek" | "Aramaic", "strongs": string, "literalMeaning": string, "wordPicture": string, "keyOccurrences": string[] }],
  "movements": [{
    "number": number,
    "heading": string,
    "narrative": string,
    "scriptures": [{ "reference": string, "quote": string }],
    "originalLanguageSpotlight": { "word": string, "transliteration": string, "language": "Hebrew" | "Greek" | "Aramaic", "strongs": string | null, "insight": string } | null,
    "comparisonTable": { "title": string, "leftHeader": string, "rightHeader": string, "rows": [{ "left": string, "right": string }] } | null,
    "progressionSteps": string[] | null,
    "keyTakeaway": string
  }],
  "epistemicNote": string | null,
  "phanerosisReflection": string,
  "nextThreads": [string, string, string]
}`;

export async function POST(req: Request) {
  const startedAt = performance.now();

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
  const preset = MODEL_CATALOG[input.modelPreset ?? 'gemini-neon-high'];
  const reasoningEffort = input.reasoningEffort ?? preset.defaultReasoning;
  const routingMode = input.routingMode ?? 'auto';
  const customModel = input.customModelId?.trim() || '';

  const secretsToScrub: string[] = [];
  const headerProviderKey = req.headers.get('x-phanerosis-api-key')?.trim() || '';
  const headerGatewayKey = req.headers.get('x-phanerosis-gateway-key')?.trim() || '';
  if (headerProviderKey) secretsToScrub.push(headerProviderKey);
  if (headerGatewayKey) secretsToScrub.push(headerGatewayKey);

  const providerKey = headerProviderKey || getServerProviderKey(preset.provider);
  const gatewayToken = headerGatewayKey || getServerGatewayToken();
  if (providerKey) secretsToScrub.push(providerKey);
  if (gatewayToken) secretsToScrub.push(gatewayToken);

  const useDirect =
    routingMode === 'direct'
      ? Boolean(providerKey)
      : routingMode === 'auto' && Boolean(providerKey);

  const useGateway = !useDirect && routingMode !== 'direct' && Boolean(gatewayToken);

  if (!useDirect && !useGateway) {
    metric('phanerosis.discovery.requests', 1, {
      outcome: 'unconfigured',
      lens: input.lens,
      model: preset.id,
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

  const pathForMetric: 'direct' | 'gateway' = useDirect ? 'direct' : 'gateway';
  let resolvedModelForLog = '';
  let activeModel: Parameters<typeof streamText>[0]['model'];
  let gatewayOptions:
    | {
        tags: string[];
        byok?: Record<string, Array<{ apiKey: string }>>;
      }
    | undefined;

  if (useDirect) {
    resolvedModelForLog = customModel || preset.directModelId;
    activeModel = createDirectModel(preset.provider, providerKey, resolvedModelForLog);
  } else {
    resolvedModelForLog = customModel
      ? customModel.includes('/')
        ? customModel
        : `${preset.provider}/${customModel}`
      : preset.gatewayModelId;

    activeModel = headerGatewayKey
      ? createGateway({ apiKey: headerGatewayKey })(resolvedModelForLog)
      : resolvedModelForLog;

    gatewayOptions = {
      tags: ['phanerosis', `lens:${input.lens}`, `model:${preset.id}`],
    };

    if (providerKey) {
      gatewayOptions.byok = {
        [preset.provider]: [{ apiKey: providerKey }],
      };
    }
  }

  const providerOpts: Record<string, unknown> = {};
  if (gatewayOptions) {
    providerOpts.gateway = gatewayOptions;
  }
  if (preset.provider === 'google') {
    // Reduce false-positive safety blocks on scholarly biblical/theological terminology
    providerOpts.google = {
      safetySettings: [
        { category: 'HARM_CATEGORY_HARASSMENT', threshold: 'BLOCK_ONLY_HIGH' },
        { category: 'HARM_CATEGORY_HATE_SPEECH', threshold: 'BLOCK_ONLY_HIGH' },
        { category: 'HARM_CATEGORY_SEXUALLY_EXPLICIT', threshold: 'BLOCK_ONLY_HIGH' },
        { category: 'HARM_CATEGORY_DANGEROUS_CONTENT', threshold: 'BLOCK_ONLY_HIGH' },
      ],
    };
  }
  const hasProviderOpts = Object.keys(providerOpts).length > 0;
  const userPrompt = buildDiscoveryPrompt(input);
  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      let closed = false;
      const send = (payload: Record<string, unknown>) => {
        if (closed) return;
        try {
          controller.enqueue(encoder.encode(`${JSON.stringify(payload)}\n`));
        } catch {
          closed = true;
        }
      };

      const elapsedSec = () => Math.max(0, Math.round((performance.now() - startedAt) / 1000));

      send({
        type: 'status',
        stage: 'thinking',
        elapsedSec: 0,
        message: `Entering deep contemplation with ${preset.label} (${reasoningEffort})…`,
      });

      // Keep connection alive with lightweight heartbeats during long reasoning phases
      const heartbeat = setInterval(() => {
        send({
          type: 'heartbeat',
          elapsedSec: elapsedSec(),
        });
      }, 3000);

      try {
        let rawOutput: RevelationLLMOutput | undefined;
        let usedModelId: string | undefined;
        let capturedStreamError: unknown = null;
        let primaryFinishReason: string | undefined;
        let primaryRawFinishReason: string | undefined;
        let primaryTotalTokens: number | undefined;
        let lastProgressSig = '';
        let lastProgressAt = 0;

        try {
          const result = streamText({
            model: activeModel,
            system: PHANEROSIS_SYSTEM_PROMPT,
            prompt: userPrompt,
            reasoning: reasoningEffort,
            output: Output.object({
              schema: RevelationLLMOutputSchema,
            }),
            providerOptions: hasProviderOpts ? (providerOpts as Parameters<typeof streamText>[0]['providerOptions']) : undefined,
            onError({ error }) {
              capturedStreamError = error;
            },
          });

          try {
            for await (const partial of result.partialOutputStream) {
              const p = partial as Partial<RevelationLLMOutput> | undefined;
              if (!p) continue;

              const title = typeof p.title === 'string' ? p.title : '';
              const subtitle = typeof p.subtitle === 'string' ? p.subtitle : '';
              const anchorsCount = Array.isArray(p.canonArc) ? p.canonArc.length : 0;
              const lexiconCount = Array.isArray(p.lexicon) ? p.lexicon.length : 0;
              const movementsCount = Array.isArray(p.movements) ? p.movements.length : 0;

              const sig = `${title.length}:${subtitle.length}:${anchorsCount}:${lexiconCount}:${movementsCount}`;
              const now = Date.now();
              if (sig !== lastProgressSig && now - lastProgressAt >= 400) {
                lastProgressSig = sig;
                lastProgressAt = now;
                send({
                  type: 'progress',
                  title,
                  subtitle,
                  anchorsCount,
                  lexiconCount,
                  movementsCount,
                  elapsedSec: elapsedSec(),
                });
              }
            }
          } finally {
            try {
              primaryFinishReason = await result.finishReason;
              const usage = await result.usage;
              primaryTotalTokens = usage?.totalTokens;
              const meta = await result.providerMetadata;
              const googleMeta = meta?.google as Record<string, unknown> | undefined;
              if (typeof googleMeta?.finishReason === 'string') {
                primaryRawFinishReason = googleMeta.finishReason;
              }
            } catch {
              // Ignore metadata read errors if stream errored early
            }
          }

          if (capturedStreamError) {
            throw capturedStreamError;
          }

          if (primaryFinishReason === 'content-filter') {
            throw new Error(
              `No object generated: content-filter (${primaryRawFinishReason ?? 'unspecified'})`
            );
          }

          rawOutput = await result.output;
          const respMeta = await result.response;
          usedModelId = respMeta.modelId;
        } catch (primaryErr) {
          const extracted = extractErrorDetails(primaryErr);
          const wasContentFiltered =
            primaryFinishReason === 'content-filter' ||
            extracted.message.toLowerCase().includes('content-filter');

          if (!wasContentFiltered && !isStructuredOutputFailure(extracted.name, extracted.message)) {
            throw primaryErr;
          }

          const fallbackReasoning =
            reasoningEffort === 'xhigh' || reasoningEffort === 'high' ? 'medium' : 'low';

          console.warn('[phanerosis/discover] structured output fallback triggered', {
            model: resolvedModelForLog,
            path: pathForMetric,
            name: extracted.name,
            finishReason: primaryFinishReason,
            rawFinishReason: primaryRawFinishReason,
            totalTokens: primaryTotalTokens,
            wasContentFiltered,
            fallbackReasoning,
            message: sanitizeErrorDetail(extracted.message, secretsToScrub),
          });

          send({
            type: 'status',
            stage: 'fallback',
            elapsedSec: elapsedSec(),
            message: wasContentFiltered
              ? 'Re-framing with concise original-language citations…'
              : 'Refining structure via direct JSON unveiling…',
          });

          const recitationSafeNote = wasContentFiltered
            ? '\n\nIMPORTANT: Do NOT reproduce long verbatim Bible verses; instead cite exact book/chapter:verse references accompanied by brief 6-to-12-word key phrases or your own fresh translation from the Hebrew, Greek, or Aramaic.'
            : '';

          const fallbackResult = await generateText({
            model: activeModel,
            system: `${PHANEROSIS_SYSTEM_PROMPT}\n\n${RAW_JSON_SHAPE_HINT}${recitationSafeNote}`,
            prompt: `${userPrompt}${recitationSafeNote}`,
            reasoning: fallbackReasoning,
            providerOptions: hasProviderOpts ? (providerOpts as Parameters<typeof generateText>[0]['providerOptions']) : undefined,
          });

          const trimmedFallback = fallbackResult.text.trim();
          if (!trimmedFallback) {
            const fbGoogleMeta = fallbackResult.providerMetadata?.google as
              | Record<string, unknown>
              | undefined;
            const fbRaw =
              typeof fbGoogleMeta?.finishReason === 'string'
                ? `, raw: ${fbGoogleMeta.finishReason}`
                : '';
            throw new Error(
              `Model returned empty text (finishReason: ${fallbackResult.finishReason ?? 'unknown'}${fbRaw})`
            );
          }

          const parsedJson = extractJsonObject(trimmedFallback);
          const validated = RevelationLLMOutputSchema.safeParse(parsedJson);
          if (!validated.success) {
            throw new Error(
              `Structured JSON validation failed: ${validated.error.issues[0]?.path.join('.')} ${validated.error.issues[0]?.message ?? ''}`
            );
          }
          rawOutput = validated.data;
          usedModelId = fallbackResult.response.modelId;
        }

        if (!rawOutput) {
          throw new Error('The revelation engine returned an empty structured response.');
        }

        const normalized = normalizeRevelationOutput(rawOutput, input.lens);

        const revelation: Revelation = {
          ...normalized,
          id: `live-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          isLiveGenerated: true,
          createdAt: new Date().toISOString(),
          modelLabel: `${preset.label} (${reasoningEffort})`,
        };

        metric('phanerosis.discovery.requests', 1, {
          outcome: 'success',
          lens: input.lens,
          model: preset.id,
          path: pathForMetric,
        });
        metric('phanerosis.discovery.duration_ms', Math.round(performance.now() - startedAt), {
          lens: input.lens,
          model: preset.id,
        });

        let persisted = false;
        try {
          const saveRes = await savePermanentRevelation(revelation);
          persisted = saveRes.persisted;
          if (persisted) {
            revelation.persisted = true;
          }
        } catch (storeErr) {
          console.error('[phanerosis/discover] Failed to persist revelation to Blob:', storeErr);
        }

        send({
          type: 'complete',
          revelation,
          persisted,
          modelUsed: usedModelId ?? resolvedModelForLog,
          routePath: pathForMetric,
          elapsedSec: elapsedSec(),
        });
      } catch (err) {
        metric('phanerosis.discovery.requests', 1, {
          outcome: 'error',
          lens: input.lens,
          model: preset.id,
          path: pathForMetric,
        });
        metric('phanerosis.discovery.duration_ms', Math.round(performance.now() - startedAt), {
          lens: input.lens,
          model: preset.id,
        });

        const { message, statusCode, name } = extractErrorDetails(err);
        const sanitizedDetail = sanitizeErrorDetail(message, secretsToScrub);

        console.error('[phanerosis/discover]', {
          model: resolvedModelForLog,
          path: pathForMetric,
          statusCode,
          name,
          elapsedSec: elapsedSec(),
          message: sanitizedDetail,
        });

        const classified = classifyError(statusCode, sanitizedDetail);
        send({
          type: 'error',
          code: classified.code,
          error: classified.error,
          setupHint: classified.setupHint,
          detail: sanitizedDetail,
        });
      } finally {
        clearInterval(heartbeat);
        closed = true;
        try {
          controller.close();
        } catch {
          // Stream may already be closed if client aborted
        }
      }
    },
  });

  return new Response(stream, {
    status: 200,
    headers: {
      'Content-Type': 'application/x-ndjson; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      'X-Accel-Buffering': 'no',
    },
  });
}

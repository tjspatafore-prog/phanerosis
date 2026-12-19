import { NextResponse } from 'next/server';
import { createGateway, generateText } from 'ai';
import { createGoogleGenerativeAI } from '@ai-sdk/google';
import { createOpenAI } from '@ai-sdk/openai';
import { createAnthropic } from '@ai-sdk/anthropic';
import { z } from 'zod';
import { MODEL_CATALOG, MODEL_PRESET_IDS } from '@/types/revelation';

export const maxDuration = 20;

const TestKeySchema = z.object({
  provider: z.enum(['google', 'openai', 'anthropic', 'gateway']),
  modelId: z.string().trim().max(100).optional(),
});

function sanitizeDetail(raw: string, secret: string): string {
  let clean = raw;
  if (secret && secret.length >= 6) {
    clean = clean.split(secret).join('[REDACTED]');
  }
  return clean
    .replace(/\b(sk-ant-[A-Za-z0-9_-]{8,})\b/g, '[REDACTED]')
    .replace(/\b(sk-[A-Za-z0-9_-]{12,})\b/g, '[REDACTED]')
    .replace(/\b(AIza[A-Za-z0-9_-]{12,})\b/g, '[REDACTED]')
    .replace(/\b(vck_[A-Za-z0-9_-]{12,})\b/g, '[REDACTED]')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 220);
}

function unwrapError(err: unknown): { message: string; statusCode?: number } {
  if (!err || typeof err !== 'object') {
    return { message: String(err ?? 'Unknown error') };
  }
  const obj = err as Record<string, unknown>;
  if (obj.lastError && typeof obj.lastError === 'object') {
    const inner = unwrapError(obj.lastError);
    return {
      message: inner.message,
      statusCode: inner.statusCode ?? (typeof obj.statusCode === 'number' ? obj.statusCode : undefined),
    };
  }
  const statusCode = typeof obj.statusCode === 'number' ? obj.statusCode : undefined;
  let bodyMsg = '';
  if (typeof obj.responseBody === 'string' && obj.responseBody.trim()) {
    try {
      const parsed = JSON.parse(obj.responseBody) as Record<string, unknown>;
      const nested = parsed.error as Record<string, unknown> | string | undefined;
      if (typeof nested === 'string') bodyMsg = nested;
      else if (nested && typeof nested === 'object' && typeof nested.message === 'string') bodyMsg = nested.message;
      else if (typeof parsed.message === 'string') bodyMsg = parsed.message;
    } catch {
      bodyMsg = obj.responseBody.slice(0, 160);
    }
  }
  const base = typeof obj.message === 'string' ? obj.message : 'Test request failed.';
  return {
    message: bodyMsg && !base.includes(bodyMsg) ? `${base} — ${bodyMsg}` : base,
    statusCode,
  };
}

export async function POST(req: Request) {
  let apiKey = '';
  let testedModel = '';
  let providerLabel = '';

  try {
    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json({ ok: false, error: 'Invalid JSON request body.' }, { status: 400 });
    }

    const parsed = TestKeySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ ok: false, error: 'Invalid provider selection.' }, { status: 400 });
    }

    const { provider, modelId } = parsed.data;
    providerLabel = provider;
    apiKey = req.headers.get('x-phanerosis-api-key')?.trim() || '';

    if (!apiKey) {
      return NextResponse.json(
        { ok: false, error: 'Enter an API key before testing.' },
        { status: 400 }
      );
    }

    const defaultPreset =
      provider === 'gateway'
        ? MODEL_CATALOG['gemini-neon-high']
        : MODEL_PRESET_IDS.map((id) => MODEL_CATALOG[id]).find((p) => p.provider === provider)!;

    testedModel =
      modelId?.trim() ||
      (provider === 'gateway' ? defaultPreset.gatewayModelId : defaultPreset.directModelId);

    let model: Parameters<typeof generateText>[0]['model'];
    if (provider === 'google') {
      model = createGoogleGenerativeAI({ apiKey })(testedModel);
    } else if (provider === 'openai') {
      model = createOpenAI({ apiKey })(testedModel);
    } else if (provider === 'anthropic') {
      model = createAnthropic({ apiKey })(testedModel);
    } else {
      model = createGateway({ apiKey })(testedModel);
    }

    const result = await generateText({
      model,
      prompt: 'Reply with only the word OK.',
      maxOutputTokens: 32,
    });

    return NextResponse.json({
      ok: true,
      modelUsed: result.response.modelId ?? testedModel,
    });
  } catch (err) {
    const { message, statusCode } = unwrapError(err);
    const detail = sanitizeDetail(message, apiKey);
    console.error('[phanerosis/test-key]', {
      provider: providerLabel,
      model: testedModel,
      statusCode,
      message: detail,
    });

    return NextResponse.json(
      {
        ok: false,
        error:
          statusCode === 401
            ? 'Invalid API key.'
            : statusCode === 404
              ? `Model "${testedModel}" not found or unavailable for this key.`
              : statusCode === 402
                ? 'Quota or billing limit reached.'
                : 'Key verification failed.',
        detail,
      },
      { status: statusCode && statusCode >= 400 && statusCode < 600 ? statusCode : 500 }
    );
  }
}

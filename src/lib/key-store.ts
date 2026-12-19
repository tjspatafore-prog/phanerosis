import {
  MODEL_PRESET_IDS,
  REASONING_EFFORTS,
  ROUTING_MODES,
  type ModelPresetId,
  type ProviderId,
  type ReasoningEffort,
  type RoutingMode,
} from '@/types/revelation';

export interface ApiKeySettings {
  keys: {
    google: string;
    openai: string;
    anthropic: string;
    gateway: string;
  };
  customModels: {
    google: string;
    openai: string;
    anthropic: string;
  };
  defaultModel: ModelPresetId;
  defaultReasoning: ReasoningEffort;
  routingMode: RoutingMode;
}

export const STORAGE_API_SETTINGS_KEY = 'phanerosis_api_settings_v1';

export const DEFAULT_API_SETTINGS: ApiKeySettings = {
  keys: {
    google: '',
    openai: '',
    anthropic: '',
    gateway: '',
  },
  customModels: {
    google: '',
    openai: '',
    anthropic: '',
  },
  defaultModel: 'gemini-neon-high',
  defaultReasoning: 'high',
  routingMode: 'auto',
};

function sanitizeString(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

export function loadApiSettings(): ApiKeySettings {
  if (typeof window === 'undefined') {
    return DEFAULT_API_SETTINGS;
  }

  try {
    const raw = window.localStorage.getItem(STORAGE_API_SETTINGS_KEY);
    if (!raw) return DEFAULT_API_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<ApiKeySettings>;

    const defaultModel = MODEL_PRESET_IDS.includes(parsed.defaultModel as ModelPresetId)
      ? (parsed.defaultModel as ModelPresetId)
      : DEFAULT_API_SETTINGS.defaultModel;

    const defaultReasoning = REASONING_EFFORTS.includes(parsed.defaultReasoning as ReasoningEffort)
      ? (parsed.defaultReasoning as ReasoningEffort)
      : DEFAULT_API_SETTINGS.defaultReasoning;

    const routingMode = ROUTING_MODES.includes(parsed.routingMode as RoutingMode)
      ? (parsed.routingMode as RoutingMode)
      : DEFAULT_API_SETTINGS.routingMode;

    return {
      keys: {
        google: sanitizeString(parsed.keys?.google),
        openai: sanitizeString(parsed.keys?.openai),
        anthropic: sanitizeString(parsed.keys?.anthropic),
        gateway: sanitizeString(parsed.keys?.gateway),
      },
      customModels: {
        google: sanitizeString(parsed.customModels?.google),
        openai: sanitizeString(parsed.customModels?.openai),
        anthropic: sanitizeString(parsed.customModels?.anthropic),
      },
      defaultModel,
      defaultReasoning,
      routingMode,
    };
  } catch {
    return DEFAULT_API_SETTINGS;
  }
}

export function saveApiSettings(settings: ApiKeySettings): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_API_SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota errors
  }
}

export function clearApiKeys(current: ApiKeySettings): ApiKeySettings {
  const cleared: ApiKeySettings = {
    ...current,
    keys: {
      google: '',
      openai: '',
      anthropic: '',
      gateway: '',
    },
  };
  saveApiSettings(cleared);
  return cleared;
}

export function countConfiguredProviderKeys(settings: ApiKeySettings): number {
  let count = 0;
  if (settings.keys.google.trim()) count += 1;
  if (settings.keys.openai.trim()) count += 1;
  if (settings.keys.anthropic.trim()) count += 1;
  if (settings.keys.gateway.trim()) count += 1;
  return count;
}

export interface ParsedKeyUploadResult {
  keys: Partial<ApiKeySettings['keys']>;
  detectedLabels: string[];
}

function mapEnvOrJsonKey(rawKey: string): keyof ApiKeySettings['keys'] | null {
  const normalized = rawKey.trim().toLowerCase().replace(/[\s-]+/g, '_');

  if (
    normalized === 'google' ||
    normalized === 'gemini' ||
    normalized === 'google_api_key' ||
    normalized === 'google_generative_ai_api_key' ||
    normalized === 'gemini_api_key' ||
    normalized === 'google_ai_key'
  ) {
    return 'google';
  }

  if (
    normalized === 'openai' ||
    normalized === 'openai_api_key' ||
    normalized === 'gpt_api_key' ||
    normalized === 'astra_api_key'
  ) {
    return 'openai';
  }

  if (
    normalized === 'anthropic' ||
    normalized === 'claude' ||
    normalized === 'fable' ||
    normalized === 'anthropic_api_key' ||
    normalized === 'claude_api_key'
  ) {
    return 'anthropic';
  }

  if (
    normalized === 'gateway' ||
    normalized === 'ai_gateway' ||
    normalized === 'ai_gateway_api_key' ||
    normalized === 'vercel_ai_gateway_api_key'
  ) {
    return 'gateway';
  }

  return null;
}

const KEY_LABELS: Record<keyof ApiKeySettings['keys'], string> = {
  google: 'Google AI',
  openai: 'OpenAI',
  anthropic: 'Anthropic',
  gateway: 'Vercel AI Gateway',
};

/**
 * Parses uploaded .env, .txt, or .json files 100% locally in the browser to extract API keys.
 */
export function parseUploadedKeyFile(filename: string, content: string): ParsedKeyUploadResult {
  const found: Partial<ApiKeySettings['keys']> = {};
  const trimmed = content.trim();

  const tryAssign = (rawKey: string, rawVal: unknown) => {
    const slot = mapEnvOrJsonKey(rawKey);
    if (!slot || typeof rawVal !== 'string') return;
    const cleaned = rawVal.trim().replace(/^(['"])(.*)\1$/, '$2').trim();
    if (cleaned) {
      found[slot] = cleaned;
    }
  };

  const looksLikeJson = filename.toLowerCase().endsWith('.json') || trimmed.startsWith('{');
  if (looksLikeJson) {
    try {
      const obj = JSON.parse(trimmed) as Record<string, unknown>;
      if (obj && typeof obj === 'object' && !Array.isArray(obj)) {
        for (const [k, v] of Object.entries(obj)) {
          if (v && typeof v === 'object' && !Array.isArray(v)) {
            for (const [nk, nv] of Object.entries(v as Record<string, unknown>)) {
              tryAssign(nk, nv);
            }
          } else {
            tryAssign(k, v);
          }
        }
      }
    } catch {
      // Fall through to line-by-line parsing if JSON fails
    }
  }

  if (Object.keys(found).length === 0) {
    const lines = content.split(/\r?\n/);
    for (const line of lines) {
      const stripped = line.trim();
      if (!stripped || stripped.startsWith('#')) continue;
      const withoutExport = stripped.replace(/^export\s+/, '');
      const eqIdx = withoutExport.indexOf('=');
      if (eqIdx === -1) continue;
      const key = withoutExport.slice(0, eqIdx).trim();
      const value = withoutExport.slice(eqIdx + 1).trim();
      tryAssign(key, value);
    }
  }

  const order: Array<keyof ApiKeySettings['keys']> = ['google', 'openai', 'anthropic', 'gateway'];
  const detectedLabels = order
    .filter((k) => Boolean(found[k]))
    .map((k) => KEY_LABELS[k]);

  return { keys: found, detectedLabels };
}

export function getProviderKey(settings: ApiKeySettings, provider: ProviderId): string {
  return settings.keys[provider].trim();
}

'use client';

import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Check,
  ChevronDown,
  ChevronUp,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  RefreshCw,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  MODEL_CATALOG,
  MODEL_PRESET_IDS,
  REASONING_EFFORTS,
  type ModelPresetId,
  type ProviderId,
  type ReasoningEffort,
  type RoutingMode,
} from '@/types/revelation';
import {
  clearApiKeys,
  parseUploadedKeyFile,
  type ApiKeySettings,
} from '@/lib/key-store';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  settings: ApiKeySettings;
  onSave: (next: ApiKeySettings) => void;
}

const KEY_FIELDS: Array<{
  slot: keyof ApiKeySettings['keys'];
  label: string;
  modelBadge: string;
  placeholder: string;
  envHint: string;
  color: string;
  bg: string;
}> = [
  {
    slot: 'google',
    label: 'Google AI API Key',
    modelBadge: 'Gemini Neon High',
    placeholder: 'AIza...',
    envHint: 'GOOGLE_API_KEY / GEMINI_API_KEY',
    color: 'var(--lang-greek)',
    bg: 'var(--lang-greek-soft)',
  },
  {
    slot: 'openai',
    label: 'OpenAI API Key',
    modelBadge: 'GPT Astra 6.3',
    placeholder: 'sk-...',
    envHint: 'OPENAI_API_KEY',
    color: 'var(--lang-aramaic)',
    bg: 'var(--lang-aramaic-soft)',
  },
  {
    slot: 'anthropic',
    label: 'Anthropic API Key',
    modelBadge: 'Fable 5.2',
    placeholder: 'sk-ant-...',
    envHint: 'ANTHROPIC_API_KEY',
    color: 'var(--lang-hebrew)',
    bg: 'var(--lang-hebrew-soft)',
  },
  {
    slot: 'gateway',
    label: 'Vercel AI Gateway Key (Optional)',
    modelBadge: 'Gateway Routing',
    placeholder: 'vck_...',
    envHint: 'AI_GATEWAY_API_KEY',
    color: 'var(--accent-gold)',
    bg: 'var(--accent-gold-soft)',
  },
];

export function SettingsModal({ isOpen, onClose, settings, onSave }: SettingsModalProps) {
  const [draft, setDraft] = useState<ApiKeySettings>(settings);
  const [revealed, setRevealed] = useState<Record<string, boolean>>({});
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [uploadNotice, setUploadNotice] = useState<{ kind: 'success' | 'error'; text: string } | null>(
    null
  );
  const [savedNotice, setSavedNotice] = useState(false);
  const [testStates, setTestStates] = useState<
    Record<string, { status: 'idle' | 'testing' | 'ok' | 'error'; text?: string }>
  >({});
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (isOpen) {
      setDraft(settings);
      setUploadNotice(null);
      setSavedNotice(false);
      setTestStates({});
    }
  }, [isOpen, settings]);

  if (!isOpen) return null;

  const updateKey = (slot: keyof ApiKeySettings['keys'], value: string) => {
    setDraft((prev) => ({
      ...prev,
      keys: {
        ...prev.keys,
        [slot]: value,
      },
    }));
    setTestStates((prev) => ({ ...prev, [slot]: { status: 'idle' } }));
  };

  const handleTestKey = async (slot: keyof ApiKeySettings['keys']) => {
    const keyVal = draft.keys[slot].trim();
    if (!keyVal) return;

    setTestStates((prev) => ({ ...prev, [slot]: { status: 'testing' } }));
    try {
      const customModelId =
        slot === 'gateway' ? undefined : draft.customModels[slot].trim() || undefined;
      const res = await fetch('/api/test-key', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-phanerosis-api-key': keyVal,
        },
        body: JSON.stringify({ provider: slot, modelId: customModelId }),
      });
      const data = await res.json();
      if (res.ok && data.ok) {
        setTestStates((prev) => ({
          ...prev,
          [slot]: { status: 'ok', text: `Verified (${data.modelUsed})` },
        }));
      } else {
        setTestStates((prev) => ({
          ...prev,
          [slot]: {
            status: 'error',
            text: data.detail ? `${data.error} ${data.detail}` : data.error || 'Verification failed.',
          },
        }));
      }
    } catch {
      setTestStates((prev) => ({
        ...prev,
        [slot]: { status: 'error', text: 'Network error while testing key.' },
      }));
    }
  };

  const updateCustomModel = (provider: ProviderId, value: string) => {
    setDraft((prev) => ({
      ...prev,
      customModels: {
        ...prev.customModels,
        [provider]: value,
      },
    }));
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const content = await file.text();
      const parsed = parseUploadedKeyFile(file.name, content);
      if (parsed.detectedLabels.length === 0) {
        setUploadNotice({
          kind: 'error',
          text: 'No recognized keys found. Use a .env file (GOOGLE_API_KEY=..., OPENAI_API_KEY=..., ANTHROPIC_API_KEY=...) or a .json file with those keys.',
        });
      } else {
        setDraft((prev) => ({
          ...prev,
          keys: {
            ...prev.keys,
            ...parsed.keys,
          },
        }));
        setUploadNotice({
          kind: 'success',
          text: `Loaded keys for ${parsed.detectedLabels.join(', ')} from ${file.name}. Click Save Settings to apply.`,
        });
      }
    } catch {
      setUploadNotice({
        kind: 'error',
        text: 'Could not read that file. Please select a plain-text .env, .txt, or .json file.',
      });
    } finally {
      e.target.value = '';
    }
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned: ApiKeySettings = {
      ...draft,
      keys: {
        google: draft.keys.google.trim(),
        openai: draft.keys.openai.trim(),
        anthropic: draft.keys.anthropic.trim(),
        gateway: draft.keys.gateway.trim(),
      },
      customModels: {
        google: draft.customModels.google.trim(),
        openai: draft.customModels.openai.trim(),
        anthropic: draft.customModels.anthropic.trim(),
      },
    };
    onSave(cleaned);
    setSavedNotice(true);
    setTimeout(() => {
      setSavedNotice(false);
      onClose();
    }, 650);
  };

  const handleClearAll = () => {
    const cleared = clearApiKeys(draft);
    setDraft(cleared);
    onSave(cleared);
    setUploadNotice({ kind: 'success', text: 'All API keys cleared from this browser.' });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(5, 7, 10, 0.78)', backdropFilter: 'blur(6px)' }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-modal-title"
      onClick={onClose}
    >
      <div
        className="sanctuary-card relative max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl p-6 sm:p-8"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onClose}
          className="absolute right-4 top-4 rounded-full border p-2 transition-opacity hover:opacity-100"
          style={{
            borderColor: 'var(--border-muted)',
            color: 'var(--text-secondary)',
          }}
          aria-label="Close API Keys settings"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="flex items-center gap-2.5">
          <KeyRound className="h-4 w-4" style={{ color: 'var(--accent-gold)' }} />
          <p
            className="text-[11px] font-medium uppercase tracking-[0.24em]"
            style={{ color: 'var(--accent-gold)' }}
          >
            Bring Your Own Keys · Multi-Model Studio
          </p>
        </div>

        <h2
          id="settings-modal-title"
          className="font-display mt-1 text-3xl font-semibold sm:text-4xl"
        >
          API Keys &amp; Models
        </h2>

        {/* Privacy Notice */}
        <div
          className="mt-4 flex items-start gap-2.5 rounded-xl border p-3.5 text-xs leading-relaxed"
          style={{
            backgroundColor: 'var(--accent-gold-soft)',
            borderColor: 'var(--border-strong)',
            color: 'var(--text-secondary)',
          }}
        >
          <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0" style={{ color: 'var(--accent-gold)' }} />
          <span>
            Your keys are stored <strong>only in your browser&apos;s localStorage</strong> and never
            saved, logged, or stored on the server. When you run a Live Unveiling, only the active
            provider&apos;s key travels over HTTPS for that single request.
          </span>
        </div>

        <form onSubmit={handleSave} className="mt-6 space-y-6">
          {/* File Upload Strip */}
          <div
            className="flex flex-col items-start justify-between gap-3 rounded-xl border border-dashed p-4 sm:flex-row sm:items-center"
            style={{
              backgroundColor: 'var(--bg-inset)',
              borderColor: 'var(--border-strong)',
            }}
          >
            <div>
              <p className="text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>
                Upload a Keys File (.env, .txt, or .json)
              </p>
              <p className="mt-0.5 text-[11px]" style={{ color: 'var(--text-muted)' }}>
                Parsed 100% locally inside your browser — auto-fills Google, OpenAI, Anthropic &amp; Gateway keys.
              </p>
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept=".env,.txt,.json,application/json,text/plain"
              onChange={handleFileChange}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-full border px-4 py-2 text-xs font-medium transition-colors"
              style={{
                borderColor: 'var(--border-strong)',
                backgroundColor: 'var(--accent-gold-soft)',
                color: 'var(--accent-gold)',
              }}
            >
              <Upload className="h-3.5 w-3.5" />
              Upload File
            </button>
          </div>

          {uploadNotice && (
            <div
              className="rounded-lg border px-3.5 py-2.5 text-xs"
              style={{
                backgroundColor:
                  uploadNotice.kind === 'success'
                    ? 'var(--lang-aramaic-soft)'
                    : 'rgba(185, 68, 56, 0.12)',
                borderColor:
                  uploadNotice.kind === 'success'
                    ? 'var(--lang-aramaic)'
                    : 'rgba(219, 98, 84, 0.45)',
                color: 'var(--text-primary)',
              }}
            >
              {uploadNotice.text}
            </div>
          )}

          {/* Individual Key Fields */}
          <div className="space-y-4">
            {KEY_FIELDS.map((field) => {
              const value = draft.keys[field.slot];
              const isSet = value.trim().length > 0;
              const isShown = Boolean(revealed[field.slot]);
              return (
                <div
                  key={field.slot}
                  className="rounded-xl border p-4"
                  style={{
                    backgroundColor: 'var(--bg-inset)',
                    borderColor: isSet ? 'var(--border-strong)' : 'var(--border-muted)',
                  }}
                >
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <label
                        htmlFor={`api-key-${field.slot}`}
                        className="text-xs font-semibold"
                        style={{ color: 'var(--text-primary)' }}
                      >
                        {field.label}
                      </label>
                      <span
                        className="rounded-full px-2 py-0.5 text-[10px] font-medium"
                        style={{
                          backgroundColor: field.bg,
                          color: field.color,
                        }}
                      >
                        {field.modelBadge}
                      </span>
                    </div>
                    <span
                      className="text-[10px] font-semibold uppercase tracking-wider"
                      style={{ color: isSet ? 'var(--lang-aramaic)' : 'var(--text-muted)' }}
                    >
                      {isSet ? '● Active' : 'Not set'}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <input
                      id={`api-key-${field.slot}`}
                      type={isShown ? 'text' : 'password'}
                      value={value}
                      autoComplete="off"
                      spellCheck={false}
                      onChange={(e) => updateKey(field.slot, e.target.value)}
                      placeholder={field.placeholder}
                      className="w-full rounded-lg border px-3 py-2 font-mono text-xs outline-none transition-colors"
                      style={{
                        backgroundColor: 'var(--bg-surface)',
                        borderColor: 'var(--border-subtle)',
                        color: 'var(--text-primary)',
                      }}
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setRevealed((prev) => ({ ...prev, [field.slot]: !prev[field.slot] }))
                      }
                      className="rounded-lg border p-2"
                      style={{
                        borderColor: 'var(--border-muted)',
                        color: 'var(--text-secondary)',
                      }}
                      title={isShown ? 'Hide key' : 'Show key'}
                      aria-label={isShown ? `Hide ${field.label}` : `Show ${field.label}`}
                    >
                      {isShown ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleTestKey(field.slot)}
                      disabled={!isSet || testStates[field.slot]?.status === 'testing'}
                      className="inline-flex shrink-0 items-center gap-1 rounded-lg border px-2.5 py-2 text-[11px] font-medium transition-colors disabled:opacity-45"
                      style={{
                        borderColor:
                          testStates[field.slot]?.status === 'ok'
                            ? 'var(--lang-aramaic)'
                            : 'var(--border-subtle)',
                        color:
                          testStates[field.slot]?.status === 'ok'
                            ? 'var(--lang-aramaic)'
                            : 'var(--accent-gold)',
                        backgroundColor: 'var(--bg-surface)',
                      }}
                      title={`Test ${field.label}`}
                    >
                      {testStates[field.slot]?.status === 'testing' ? (
                        <RefreshCw className="h-3 w-3 animate-spin" />
                      ) : testStates[field.slot]?.status === 'ok' ? (
                        <Check className="h-3 w-3" />
                      ) : null}
                      <span>
                        {testStates[field.slot]?.status === 'testing'
                          ? 'Testing'
                          : testStates[field.slot]?.status === 'ok'
                            ? 'OK'
                            : 'Test'}
                      </span>
                    </button>
                    {isSet && (
                      <button
                        type="button"
                        onClick={() => updateKey(field.slot, '')}
                        className="rounded-lg border p-2"
                        style={{
                          borderColor: 'var(--border-muted)',
                          color: 'var(--text-muted)',
                        }}
                        title="Clear key"
                        aria-label={`Clear ${field.label}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                  {testStates[field.slot]?.text && (
                    <p
                      className="mt-1.5 font-mono text-[10px] leading-snug"
                      style={{
                        color:
                          testStates[field.slot]?.status === 'ok'
                            ? 'var(--lang-aramaic)'
                            : '#e07a6f',
                      }}
                    >
                      {testStates[field.slot]?.text}
                    </p>
                  )}
                  <p className="mt-1.5 text-[10px]" style={{ color: 'var(--text-muted)' }}>
                    Matches env var: <code>{field.envHint}</code>
                  </p>
                </div>
              );
            })}
          </div>

          {/* Default Model & Reasoning */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="default-model-select"
                className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.18em]"
                style={{ color: 'var(--text-muted)' }}
              >
                Default Model
              </label>
              <select
                id="default-model-select"
                value={draft.defaultModel}
                onChange={(e) =>
                  setDraft((prev) => ({
                    ...prev,
                    defaultModel: e.target.value as ModelPresetId,
                  }))
                }
                className="w-full rounded-lg border px-3 py-2 text-xs outline-none"
                style={{
                  backgroundColor: 'var(--bg-inset)',
                  borderColor: 'var(--border-subtle)',
                  color: 'var(--text-primary)',
                }}
              >
                {MODEL_PRESET_IDS.map((id) => (
                  <option key={id} value={id}>
                    {MODEL_CATALOG[id].label} ({MODEL_CATALOG[id].providerLabel})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="default-reasoning-select"
                className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.18em]"
                style={{ color: 'var(--text-muted)' }}
              >
                Default Reasoning Effort
              </label>
              <select
                id="default-reasoning-select"
                value={draft.defaultReasoning}
                onChange={(e) =>
                  setDraft((prev) => ({
                    ...prev,
                    defaultReasoning: e.target.value as ReasoningEffort,
                  }))
                }
                className="w-full rounded-lg border px-3 py-2 text-xs outline-none"
                style={{
                  backgroundColor: 'var(--bg-inset)',
                  borderColor: 'var(--border-subtle)',
                  color: 'var(--text-primary)',
                }}
              >
                {REASONING_EFFORTS.map((r) => (
                  <option key={r} value={r}>
                    {r === 'low'
                      ? 'Low (Fastest)'
                      : r === 'medium'
                        ? 'Medium (Balanced)'
                        : r === 'high'
                          ? 'High (Recommended)'
                          : 'XHigh (Maximum Depth)'}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Collapsible Advanced Overrides */}
          <div className="rounded-xl border" style={{ borderColor: 'var(--border-muted)' }}>
            <button
              type="button"
              onClick={() => setShowAdvanced((v) => !v)}
              className="flex w-full items-center justify-between px-4 py-3 text-left text-xs font-medium"
              style={{ color: 'var(--text-secondary)' }}
            >
              <span>Advanced Routing &amp; Custom Model IDs</span>
              {showAdvanced ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
            </button>

            {showAdvanced && (
              <div
                className="space-y-4 border-t p-4"
                style={{ borderColor: 'var(--border-muted)' }}
              >
                <div>
                  <label
                    htmlFor="routing-mode-select"
                    className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.18em]"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    Routing Mode
                  </label>
                  <select
                    id="routing-mode-select"
                    value={draft.routingMode}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        routingMode: e.target.value as RoutingMode,
                      }))
                    }
                    className="w-full rounded-lg border px-3 py-2 text-xs outline-none"
                    style={{
                      backgroundColor: 'var(--bg-inset)',
                      borderColor: 'var(--border-subtle)',
                      color: 'var(--text-primary)',
                    }}
                  >
                    <option value="auto">Auto (Direct provider API when key set, else Vercel AI Gateway)</option>
                    <option value="direct">Direct Provider API only</option>
                    <option value="gateway">Vercel AI Gateway (with optional BYOK forwarding)</option>
                  </select>
                </div>

                <div className="grid gap-3 sm:grid-cols-3">
                  {(['google', 'openai', 'anthropic'] as ProviderId[]).map((provider) => {
                    const fallbackPreset = MODEL_PRESET_IDS.map((id) => MODEL_CATALOG[id]).find(
                      (m) => m.provider === provider
                    )!;
                    return (
                      <div key={provider}>
                        <label
                          htmlFor={`custom-model-${provider}`}
                          className="mb-1 block text-[10px] uppercase tracking-wider"
                          style={{ color: 'var(--text-muted)' }}
                        >
                          {fallbackPreset.providerLabel} Model ID
                        </label>
                        <input
                          id={`custom-model-${provider}`}
                          type="text"
                          value={draft.customModels[provider]}
                          onChange={(e) => updateCustomModel(provider, e.target.value)}
                          placeholder={fallbackPreset.directModelId}
                          className="w-full rounded-lg border px-2.5 py-1.5 font-mono text-[11px] outline-none"
                          style={{
                            backgroundColor: 'var(--bg-inset)',
                            borderColor: 'var(--border-subtle)',
                            color: 'var(--text-primary)',
                          }}
                        />
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <button
              type="button"
              onClick={handleClearAll}
              className="inline-flex items-center gap-1.5 rounded-full border px-4 py-2 text-xs transition-colors"
              style={{
                borderColor: 'var(--border-muted)',
                color: 'var(--text-muted)',
              }}
            >
              <Trash2 className="h-3.5 w-3.5" />
              Clear All Keys
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-full border px-4 py-2 text-xs font-medium"
                style={{
                  borderColor: 'var(--border-muted)',
                  color: 'var(--text-secondary)',
                }}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-full px-6 py-2 text-xs font-semibold uppercase tracking-[0.16em] transition-opacity hover:opacity-92"
                style={{
                  backgroundColor: 'var(--accent-gold)',
                  color: 'var(--bg-canvas)',
                }}
              >
                {savedNotice ? (
                  <>
                    <Check className="h-3.5 w-3.5" />
                    Saved
                  </>
                ) : (
                  'Save Settings'
                )}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}

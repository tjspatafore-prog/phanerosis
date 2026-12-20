'use client';

import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  KeyRound,
  Layers,
  Network,
  RefreshCw,
  Sparkles,
  Tag,
  Wand2,
  X,
} from 'lucide-react';
import {
  BIBLICAL_LANGUAGES,
  CATEGORICAL_THEMES,
  LENS_META,
  MODEL_CATALOG,
  MODEL_PRESET_IDS,
  REASONING_EFFORTS,
  TOPICAL_THEMES,
  TRANSLATIONS,
  type BiblicalLanguage,
  type BibleTranslation,
  type DiscoveryLens,
  type ModelPresetId,
  type ReasoningEffort,
  type Revelation,
} from '@/types/revelation';
import { DISCOVERY_INSPIRATION_SEEDS } from '@/data/revelations';
import { getProviderKey, type ApiKeySettings } from '@/lib/key-store';

interface DiscoveryEngineProps {
  initialLens?: DiscoveryLens;
  initialQuery?: string;
  apiSettings: ApiKeySettings;
  onOpenSettings: () => void;
  onDiscovered: (revelation: Revelation) => void;
}

const CONTEMPLATION_PHRASES = [
  'Scanning the Hebrew, Greek & Aramaic roots…',
  'Tracing Septuagint bridges across the centuries…',
  'Weaving Old & New Testament cross-references…',
  'Looking behind the scenes of the act and word…',
  'Shaping the unveiling in Phanerosis’ voice…',
];

interface LiveProgressState {
  stageMessage: string;
  elapsedSec: number;
  title: string;
  subtitle: string;
  anchorsCount: number;
  lexiconCount: number;
  movementsCount: number;
}

export function DiscoveryEngine({
  initialLens = 'multi-connection',
  initialQuery = '',
  apiSettings,
  onOpenSettings,
  onDiscovered,
}: DiscoveryEngineProps) {
  const [lens, setLens] = useState<DiscoveryLens>(initialLens);
  const [query, setQuery] = useState(initialQuery);
  const [selectedThemes, setSelectedThemes] = useState<string[]>([]);
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [languages, setLanguages] = useState<BiblicalLanguage[]>(['Hebrew', 'Greek', 'Aramaic']);
  const [translation, setTranslation] = useState<BibleTranslation>('KJV');
  const [modelPreset, setModelPreset] = useState<ModelPresetId>(apiSettings.defaultModel);
  const [reasoningEffort, setReasoningEffort] = useState<ReasoningEffort>(
    apiSettings.defaultReasoning
  );

  const [seedIndex, setSeedIndex] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [phraseIdx, setPhraseIdx] = useState(0);
  const [liveProgress, setLiveProgress] = useState<LiveProgressState>({
    stageMessage: '',
    elapsedSec: 0,
    title: '',
    subtitle: '',
    anchorsCount: 0,
    lexiconCount: 0,
    movementsCount: 0,
  });
  const [errorState, setErrorState] = useState<{
    code?: string;
    message: string;
    setupHint?: string;
    detail?: string;
  } | null>(null);

  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    if (initialQuery) setQuery(initialQuery);
  }, [initialQuery]);

  useEffect(() => {
    setLens(initialLens);
  }, [initialLens]);

  useEffect(() => {
    setModelPreset(apiSettings.defaultModel);
  }, [apiSettings.defaultModel]);

  useEffect(() => {
    setReasoningEffort(apiSettings.defaultReasoning);
  }, [apiSettings.defaultReasoning]);

  useEffect(() => {
    if (!isLoading) return;
    const timer = setInterval(() => {
      setPhraseIdx((prev) => (prev + 1) % CONTEMPLATION_PHRASES.length);
    }, 3400);
    return () => clearInterval(timer);
  }, [isLoading]);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  const toggleItem = (
    item: string,
    list: string[],
    setter: (next: string[]) => void
  ) => {
    if (list.includes(item)) {
      setter(list.filter((i) => i !== item));
    } else if (list.length < 4) {
      setter([...list, item]);
    }
  };

  const toggleLanguage = (lang: BiblicalLanguage) => {
    if (languages.includes(lang)) {
      if (languages.length > 1) {
        setLanguages(languages.filter((l) => l !== lang));
      }
    } else {
      setLanguages([...languages, lang]);
    }
  };

  const handleInspire = () => {
    const next = DISCOVERY_INSPIRATION_SEEDS[seedIndex % DISCOVERY_INSPIRATION_SEEDS.length];
    setQuery(next);
    setSeedIndex((i) => i + 1);
  };

  const handleCancel = () => {
    abortRef.current?.abort();
    abortRef.current = null;
    setIsLoading(false);
  };

  const selectedMeta = MODEL_CATALOG[modelPreset];
  const activeProviderKey = getProviderKey(apiSettings, selectedMeta.provider);
  const hasGatewayKey = Boolean(apiSettings.keys.gateway.trim());

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (query.trim().length < 2) {
      setErrorState({
        message: 'Enter a scripture reference, Hebrew/Greek word, theme, or question to unveil.',
      });
      return;
    }

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setErrorState(null);
    setIsLoading(true);
    setPhraseIdx(0);
    setLiveProgress({
      stageMessage: `Connecting to ${selectedMeta.label} (${reasoningEffort})…`,
      elapsedSec: 0,
      title: '',
      subtitle: '',
      anchorsCount: 0,
      lexiconCount: 0,
      movementsCount: 0,
    });

    try {
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
      };
      if (activeProviderKey) {
        headers['x-phanerosis-api-key'] = activeProviderKey;
      }
      if (apiSettings.keys.gateway.trim()) {
        headers['x-phanerosis-gateway-key'] = apiSettings.keys.gateway.trim();
      }

      const res = await fetch('/api/discover', {
        method: 'POST',
        headers,
        signal: controller.signal,
        body: JSON.stringify({
          lens,
          query: query.trim(),
          selectedThemes,
          selectedCategories,
          languages,
          translation,
          modelPreset,
          reasoningEffort,
          customModelId: apiSettings.customModels[selectedMeta.provider] || undefined,
          routingMode: apiSettings.routingMode,
        }),
      });

      const contentType = res.headers.get('content-type') || '';

      if (!res.ok) {
        if (contentType.includes('application/json')) {
          const data = await res.json();
          setErrorState({
            code: data.code,
            message: data.error || 'Could not unveil this revelation right now.',
            setupHint: data.setupHint,
            detail: data.detail,
          });
        } else {
          const text = (await res.text()).trim().slice(0, 220);
          setErrorState({
            message: `Server returned HTTP ${res.status}.`,
            detail: text || 'No additional detail provided.',
          });
        }
        return;
      }

      // Handle NDJSON live stream
      if (res.body && contentType.includes('application/x-ndjson')) {
        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';
        let completed = false;
        let receivedError = false;

        const processLine = (line: string) => {
          const trimmed = line.trim();
          if (!trimmed) return;

          let evt: Record<string, unknown>;
          try {
            evt = JSON.parse(trimmed) as Record<string, unknown>;
          } catch {
            return;
          }

          if (evt.type === 'status') {
            setLiveProgress((prev) => ({
              ...prev,
              stageMessage:
                typeof evt.message === 'string' ? evt.message : prev.stageMessage,
              elapsedSec:
                typeof evt.elapsedSec === 'number' ? evt.elapsedSec : prev.elapsedSec,
            }));
          } else if (evt.type === 'heartbeat') {
            setLiveProgress((prev) => ({
              ...prev,
              elapsedSec:
                typeof evt.elapsedSec === 'number' ? evt.elapsedSec : prev.elapsedSec,
            }));
          } else if (evt.type === 'progress') {
            setLiveProgress((prev) => ({
              ...prev,
              title: typeof evt.title === 'string' ? evt.title : prev.title,
              subtitle: typeof evt.subtitle === 'string' ? evt.subtitle : prev.subtitle,
              anchorsCount:
                typeof evt.anchorsCount === 'number' ? evt.anchorsCount : prev.anchorsCount,
              lexiconCount:
                typeof evt.lexiconCount === 'number' ? evt.lexiconCount : prev.lexiconCount,
              movementsCount:
                typeof evt.movementsCount === 'number'
                  ? evt.movementsCount
                  : prev.movementsCount,
              elapsedSec:
                typeof evt.elapsedSec === 'number' ? evt.elapsedSec : prev.elapsedSec,
            }));
          } else if (evt.type === 'complete' && evt.revelation) {
            completed = true;
            onDiscovered(evt.revelation as Revelation);
          } else if (evt.type === 'error') {
            receivedError = true;
            setErrorState({
              code: typeof evt.code === 'string' ? evt.code : 'DISCOVERY_ERROR',
              message:
                typeof evt.error === 'string'
                  ? evt.error
                  : 'Unable to complete this revelation unveiling.',
              setupHint: typeof evt.setupHint === 'string' ? evt.setupHint : undefined,
              detail: typeof evt.detail === 'string' ? evt.detail : undefined,
            });
          }
        };

        while (true) {
          const { value, done } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split('\n');
          buffer = lines.pop() ?? '';
          for (const line of lines) {
            processLine(line);
          }
        }

        buffer += decoder.decode();
        if (buffer.trim()) {
          processLine(buffer);
        }

        if (!completed && !receivedError && !controller.signal.aborted) {
          setErrorState({
            code: 'TIMEOUT',
            message: 'The stream closed before finishing the revelation.',
            setupHint: 'Try switching Reasoning Effort to Low or Medium and running again.',
          });
        }
        return;
      }

      // Legacy plain JSON fallback
      const data = await res.json();
      if (data.revelation) {
        onDiscovered(data.revelation as Revelation);
      } else {
        setErrorState({ message: 'No revelation payload was returned.' });
      }
    } catch (err) {
      if (controller.signal.aborted) {
        return;
      }
      const msg = err instanceof Error ? err.message : 'Connection closed unexpectedly.';
      setErrorState({
        message: 'Network interruption while reaching the revelation engine. Please try again.',
        detail: msg,
      });
    } finally {
      if (abortRef.current === controller) {
        abortRef.current = null;
      }
      setIsLoading(false);
    }
  };

  const hasEmergingContent =
    Boolean(liveProgress.title) ||
    liveProgress.anchorsCount > 0 ||
    liveProgress.lexiconCount > 0 ||
    liveProgress.movementsCount > 0;

  return (
    <div className="mx-auto max-w-4xl px-4 pb-24 pt-8 sm:px-6 lg:px-8">
      <header className="mb-10 text-center">
        <p
          className="text-[11px] font-medium uppercase tracking-[0.26em]"
          style={{ color: 'var(--accent-gold)' }}
        >
          Live AI Discovery Studio · Bring Your Own Keys
        </p>
        <h1
          className="font-display mt-2 text-4xl font-semibold leading-tight sm:text-5xl"
          style={{ color: 'var(--text-primary)' }}
        >
          Excavate an Unsearched Thread
        </h1>
        <p
          className="font-scripture mx-auto mt-3 max-w-2xl text-sm italic leading-relaxed sm:text-base"
          style={{ color: 'var(--text-secondary)' }}
        >
          Select Gemini Neon High, GPT Astra 6.3, or Fable 5.2 with your own API keys—or route
          through Vercel AI Gateway—to unveil deep truths woven across Scripture alone.
        </p>
      </header>

      <form onSubmit={handleSubmit} className="sanctuary-card space-y-8 rounded-2xl p-6 sm:p-8">
        {/* Step 1: Lens Selection */}
        <div>
          <label
            className="mb-3 block text-[11px] font-semibold uppercase tracking-[0.2em]"
            style={{ color: 'var(--accent-gold)' }}
          >
            1 · Choose Your Discovery Lens
          </label>
          <div className="grid gap-3 sm:grid-cols-3">
            {(['topical', 'categorical', 'multi-connection'] as DiscoveryLens[]).map((item) => {
              const active = lens === item;
              const Icon = item === 'topical' ? Tag : item === 'categorical' ? Layers : Network;
              return (
                <button
                  key={item}
                  type="button"
                  onClick={() => setLens(item)}
                  className="rounded-xl border p-4 text-left transition-all"
                  style={{
                    backgroundColor: active ? 'var(--accent-gold-soft)' : 'var(--bg-inset)',
                    borderColor: active ? 'var(--accent-gold)' : 'var(--border-muted)',
                  }}
                >
                  <div className="flex items-center gap-2">
                    <Icon className="h-4 w-4" style={{ color: 'var(--accent-gold)' }} />
                    <span
                      className="text-xs font-semibold uppercase tracking-wider"
                      style={{ color: active ? 'var(--accent-gold)' : 'var(--text-primary)' }}
                    >
                      {LENS_META[item].shortLabel}
                    </span>
                  </div>
                  <p
                    className="mt-1.5 text-[11px] leading-relaxed"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    {LENS_META[item].description}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Step 2: Query Seed */}
        <div>
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <label
              htmlFor="discovery-query"
              className="text-[11px] font-semibold uppercase tracking-[0.2em]"
              style={{ color: 'var(--accent-gold)' }}
            >
              2 · Plant a Verse, Word, or Hidden Question
            </label>
            <button
              type="button"
              onClick={handleInspire}
              className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-medium transition-colors"
              style={{
                borderColor: 'var(--border-strong)',
                backgroundColor: 'var(--accent-gold-soft)',
                color: 'var(--accent-gold)',
              }}
            >
              <Wand2 className="h-3 w-3" />
              Inspire a Hidden Thread
            </button>
          </div>
          <textarea
            id="discovery-query"
            rows={3}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            maxLength={400}
            placeholder="e.g. Connect the seamless robe of Jesus (John 19:23) with the High Priest’s tunic in Exodus 28..."
            className="font-scripture w-full rounded-xl border p-4 text-sm leading-relaxed outline-none transition-colors sm:text-[15px]"
            style={{
              backgroundColor: 'var(--bg-inset)',
              borderColor: 'var(--border-subtle)',
              color: 'var(--text-primary)',
            }}
          />
          <div className="mt-1 flex justify-end text-[10px]" style={{ color: 'var(--text-muted)' }}>
            {query.length}/400
          </div>
        </div>

        {/* Theme / Category Chips */}
        <div className="space-y-4">
          <div>
            <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.18em]" style={{ color: 'var(--text-muted)' }}>
              Optional Topical Veins (up to 4)
            </p>
            <div className="flex flex-wrap gap-1.5">
              {TOPICAL_THEMES.map((t) => {
                const active = selectedThemes.includes(t);
                return (
                  <button
                    key={t}
                    type="button"
                    onClick={() => toggleItem(t, selectedThemes, setSelectedThemes)}
                    className="rounded-full border px-3 py-1 text-[11px] transition-all"
                    style={{
                      backgroundColor: active ? 'var(--accent-gold-soft)' : 'transparent',
                      borderColor: active ? 'var(--accent-gold)' : 'var(--border-muted)',
                      color: active ? 'var(--accent-gold)' : 'var(--text-secondary)',
                    }}
                  >
                    {t}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.18em]" style={{ color: 'var(--text-muted)' }}>
              Optional Categorical Anchors (up to 4)
            </p>
            <div className="flex flex-wrap gap-1.5">
              {CATEGORICAL_THEMES.map((c) => {
                const active = selectedCategories.includes(c);
                return (
                  <button
                    key={c}
                    type="button"
                    onClick={() => toggleItem(c, selectedCategories, setSelectedCategories)}
                    className="rounded-full border px-3 py-1 text-[11px] transition-all"
                    style={{
                      backgroundColor: active ? 'var(--lang-greek-soft)' : 'transparent',
                      borderColor: active ? 'var(--lang-greek)' : 'var(--border-muted)',
                      color: active ? 'var(--lang-greek)' : 'var(--text-secondary)',
                    }}
                  >
                    {c}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Step 3: Frontier Model Selector */}
        <div className="border-t pt-6" style={{ borderColor: 'var(--border-muted)' }}>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <label
              className="text-[11px] font-semibold uppercase tracking-[0.2em]"
              style={{ color: 'var(--accent-gold)' }}
            >
              3 · Choose Your Revelation Model
            </label>
            <button
              type="button"
              onClick={onOpenSettings}
              className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-medium transition-colors"
              style={{
                borderColor: 'var(--border-strong)',
                backgroundColor: 'var(--bg-inset)',
                color: 'var(--accent-gold)',
              }}
            >
              <KeyRound className="h-3 w-3" />
              Manage / Upload Keys
            </button>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            {MODEL_PRESET_IDS.map((id) => {
              const meta = MODEL_CATALOG[id];
              const active = modelPreset === id;
              const hasDirectKey = Boolean(getProviderKey(apiSettings, meta.provider));
              const accent =
                meta.provider === 'google'
                  ? 'var(--lang-greek)'
                  : meta.provider === 'openai'
                    ? 'var(--lang-aramaic)'
                    : 'var(--lang-hebrew)';
              const softBg =
                meta.provider === 'google'
                  ? 'var(--lang-greek-soft)'
                  : meta.provider === 'openai'
                    ? 'var(--lang-aramaic-soft)'
                    : 'var(--lang-hebrew-soft)';

              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setModelPreset(id)}
                  className="flex flex-col justify-between rounded-xl border p-4 text-left transition-all"
                  style={{
                    backgroundColor: active ? softBg : 'var(--bg-inset)',
                    borderColor: active ? accent : 'var(--border-muted)',
                  }}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className="text-[10px] font-semibold uppercase tracking-[0.14em]"
                        style={{ color: accent }}
                      >
                        {meta.providerLabel}
                      </span>
                      {hasDirectKey ? (
                        <span
                          className="inline-flex items-center gap-1 text-[10px] font-medium"
                          style={{ color: 'var(--lang-aramaic)' }}
                        >
                          <CheckCircle2 className="h-3 w-3" />
                          Key Ready
                        </span>
                      ) : hasGatewayKey ? (
                        <span
                          className="text-[10px] font-medium"
                          style={{ color: 'var(--accent-gold)' }}
                        >
                          Via Gateway
                        </span>
                      ) : (
                        <span className="text-[10px]" style={{ color: 'var(--text-muted)' }}>
                          Add Key
                        </span>
                      )}
                    </div>
                    <p
                      className="font-display mt-1.5 text-xl font-semibold leading-tight"
                      style={{ color: 'var(--text-primary)' }}
                    >
                      {meta.label}
                    </p>
                    <p
                      className="mt-1.5 text-[11px] leading-relaxed"
                      style={{ color: 'var(--text-secondary)' }}
                    >
                      {meta.description}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Fine-Tuning Controls */}
        <div className="grid gap-5 sm:grid-cols-3">
          <div>
            <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.18em]" style={{ color: 'var(--text-muted)' }}>
              Original Languages
            </p>
            <div className="flex flex-wrap gap-1.5">
              {BIBLICAL_LANGUAGES.map((lang) => {
                const active = languages.includes(lang);
                return (
                  <button
                    key={lang}
                    type="button"
                    onClick={() => toggleLanguage(lang)}
                    className="rounded-full border px-2.5 py-1 text-[11px] font-medium transition-all"
                    style={{
                      backgroundColor: active ? 'var(--accent-gold-soft)' : 'transparent',
                      borderColor: active ? 'var(--border-strong)' : 'var(--border-muted)',
                      color: active ? 'var(--accent-gold)' : 'var(--text-muted)',
                    }}
                  >
                    {lang}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.18em]" style={{ color: 'var(--text-muted)' }}>
              Translation
            </p>
            <div className="flex gap-1.5">
              {TRANSLATIONS.map((tr) => {
                const active = translation === tr;
                return (
                  <button
                    key={tr}
                    type="button"
                    onClick={() => setTranslation(tr)}
                    className="rounded-full border px-3 py-1 text-[11px] font-medium transition-all"
                    style={{
                      backgroundColor: active ? 'var(--accent-gold-soft)' : 'transparent',
                      borderColor: active ? 'var(--border-strong)' : 'var(--border-muted)',
                      color: active ? 'var(--accent-gold)' : 'var(--text-muted)',
                    }}
                  >
                    {tr}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.18em]" style={{ color: 'var(--text-muted)' }}>
              Reasoning Effort
            </p>
            <div className="flex flex-wrap gap-1.5">
              {REASONING_EFFORTS.map((effort) => {
                const active = reasoningEffort === effort;
                return (
                  <button
                    key={effort}
                    type="button"
                    onClick={() => setReasoningEffort(effort)}
                    className="rounded-full border px-2.5 py-1 text-[11px] font-medium capitalize transition-all"
                    style={{
                      backgroundColor: active ? 'var(--accent-gold-soft)' : 'transparent',
                      borderColor: active ? 'var(--border-strong)' : 'var(--border-muted)',
                      color: active ? 'var(--accent-gold)' : 'var(--text-muted)',
                    }}
                  >
                    {effort === 'xhigh' ? 'XHigh' : effort}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Error / Key Setup Card */}
        {errorState && (
          <div
            className="rounded-xl border p-4 text-xs leading-relaxed sm:text-sm"
            style={{
              backgroundColor:
                errorState.code === 'KEY_REQUIRED' || errorState.code === 'GATEWAY_UNCONFIGURED'
                  ? 'var(--accent-gold-soft)'
                  : 'rgba(185, 68, 56, 0.12)',
              borderColor:
                errorState.code === 'KEY_REQUIRED' || errorState.code === 'GATEWAY_UNCONFIGURED'
                  ? 'var(--border-strong)'
                  : 'rgba(219, 98, 84, 0.4)',
              color: 'var(--text-primary)',
            }}
          >
            <div className="flex items-start gap-2.5">
              <AlertCircle
                className="mt-0.5 h-4 w-4 shrink-0"
                style={{
                  color:
                    errorState.code === 'KEY_REQUIRED' || errorState.code === 'GATEWAY_UNCONFIGURED'
                      ? 'var(--accent-gold)'
                      : '#e07a6f',
                }}
              />
              <div className="flex-1">
                <p className="font-semibold">{errorState.message}</p>
                {errorState.setupHint && (
                  <p className="mt-1.5 text-xs" style={{ color: 'var(--text-secondary)' }}>
                    {errorState.setupHint}
                  </p>
                )}
                {errorState.detail && (
                  <p
                    className="mt-2 rounded-lg border px-2.5 py-1.5 font-mono text-[11px] leading-snug"
                    style={{
                      backgroundColor: 'var(--bg-inset)',
                      borderColor: 'var(--border-muted)',
                      color: 'var(--text-secondary)',
                    }}
                  >
                    Diagnostic: {errorState.detail}
                  </p>
                )}
                {(errorState.code === 'KEY_REQUIRED' ||
                  errorState.code === 'GATEWAY_UNCONFIGURED' ||
                  errorState.code === 'MODEL_ACCESS') && (
                  <button
                    type="button"
                    onClick={onOpenSettings}
                    className="mt-3 inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-[11px] font-semibold uppercase tracking-wider"
                    style={{
                      backgroundColor: 'var(--accent-gold)',
                      color: 'var(--bg-canvas)',
                    }}
                  >
                    <KeyRound className="h-3 w-3" />
                    Open API Keys Settings
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Submit */}
        <div className="flex flex-col items-center justify-between gap-4 sm:flex-row">
          <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
            Active: <strong style={{ color: 'var(--text-secondary)' }}>{selectedMeta.label}</strong>{' '}
            ({reasoningEffort} reasoning) ·{' '}
            {activeProviderKey
              ? `using your ${selectedMeta.providerLabel} key`
              : hasGatewayKey
                ? 'using your AI Gateway key'
                : 'server gateway / add key'}
          </p>

          <div className="flex items-center gap-2">
            {isLoading && (
              <button
                type="button"
                onClick={handleCancel}
                className="inline-flex items-center gap-1.5 rounded-full border px-4 py-3 text-xs font-medium transition-colors"
                style={{
                  borderColor: 'var(--border-muted)',
                  color: 'var(--text-secondary)',
                }}
              >
                <X className="h-3.5 w-3.5" />
                Cancel
              </button>
            )}
            <button
              type="submit"
              disabled={isLoading}
              className="inline-flex min-w-[205px] items-center justify-center gap-2 rounded-full px-7 py-3 text-xs font-semibold uppercase tracking-[0.18em] transition-all hover:opacity-92 disabled:opacity-70"
              style={{
                backgroundColor: 'var(--accent-gold)',
                color: 'var(--bg-canvas)',
              }}
            >
              {isLoading ? (
                <>
                  <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                  Unveiling ({liveProgress.elapsedSec}s)…
                </>
              ) : (
                <>
                  <Sparkles className="h-3.5 w-3.5" />
                  Unveil the Mystery
                </>
              )}
            </button>
          </div>
        </div>
      </form>

      {/* Live Streaming Unveiling Preview Card */}
      {isLoading && (
        <div className="sanctuary-card mt-6 rounded-2xl p-8 text-center">
          <div
            className="animate-gentle-pulse mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full border"
            style={{
              borderColor: 'var(--accent-gold)',
              backgroundColor: 'var(--accent-gold-soft)',
              color: 'var(--accent-gold)',
            }}
          >
            <Sparkles className="h-5 w-5" />
          </div>

          {hasEmergingContent ? (
            <div className="mx-auto max-w-2xl">
              <p
                className="text-[10px] font-semibold uppercase tracking-[0.24em]"
                style={{ color: 'var(--accent-gold)' }}
              >
                Unveiling Live · {liveProgress.elapsedSec}s elapsed
              </p>
              {liveProgress.title && (
                <h2
                  className="font-display mt-2 text-2xl font-semibold sm:text-3xl"
                  style={{ color: 'var(--text-primary)' }}
                >
                  {liveProgress.title}
                </h2>
              )}
              {liveProgress.subtitle && (
                <p
                  className="font-scripture mt-1.5 text-sm italic"
                  style={{ color: 'var(--accent-gold)' }}
                >
                  {liveProgress.subtitle}
                </p>
              )}
              <div
                className="mt-4 flex flex-wrap items-center justify-center gap-3 text-xs"
                style={{ color: 'var(--text-secondary)' }}
              >
                <span>{liveProgress.anchorsCount} scriptures anchored</span>
                <span style={{ color: 'var(--accent-gold)' }}>·</span>
                <span>{liveProgress.lexiconCount} word pictures</span>
                <span style={{ color: 'var(--accent-gold)' }}>·</span>
                <span>{liveProgress.movementsCount} movements woven</span>
              </div>
            </div>
          ) : (
            <>
              <p
                className="font-display text-xl italic"
                style={{ color: 'var(--text-primary)' }}
              >
                {CONTEMPLATION_PHRASES[phraseIdx]}
              </p>
              <p className="mt-1.5 text-xs" style={{ color: 'var(--text-muted)' }}>
                {liveProgress.stageMessage ||
                  `Contemplating with ${selectedMeta.label} (${reasoningEffort})…`}{' '}
                ({liveProgress.elapsedSec}s)
              </p>
            </>
          )}
        </div>
      )}
    </div>
  );
}

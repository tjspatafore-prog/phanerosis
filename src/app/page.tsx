'use client';

import { useEffect, useMemo, useState } from 'react';
import { CURATED_REVELATIONS } from '@/data/revelations';
import type { DiscoveryLens, Revelation } from '@/types/revelation';
import {
  DEFAULT_API_SETTINGS,
  countConfiguredProviderKeys,
  loadApiSettings,
  saveApiSettings,
  type ApiKeySettings,
} from '@/lib/key-store';
import { Header, type AppView } from '@/components/Header';
import { VaultExplorer } from '@/components/VaultExplorer';
import { DiscoveryEngine } from '@/components/DiscoveryEngine';
import { RevelationDetail } from '@/components/RevelationDetail';
import { PhilosophyModal } from '@/components/PhilosophyModal';
import { SettingsModal } from '@/components/SettingsModal';

const STORAGE_SAVED_KEY = 'phanerosis_saved_revelations_v1';
const STORAGE_THEME_KEY = 'phanerosis_theme_v1';

export default function HomePage() {
  const [view, setView] = useState<AppView>('vault');
  const [previousView, setPreviousView] = useState<'vault' | 'engine' | 'saved'>('vault');
  const [selectedRevelation, setSelectedRevelation] = useState<Revelation | null>(null);
  const [vaultRevelations, setVaultRevelations] = useState<Revelation[]>(CURATED_REVELATIONS);
  const [savedRevelations, setSavedRevelations] = useState<Revelation[]>([]);
  const [theme, setTheme] = useState<'sanctuary' | 'parchment'>('sanctuary');
  const [philosophyOpen, setPhilosophyOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [apiSettings, setApiSettings] = useState<ApiKeySettings>(DEFAULT_API_SETTINGS);

  const [enginePresetLens, setEnginePresetLens] = useState<DiscoveryLens>('multi-connection');
  const [enginePresetQuery, setEnginePresetQuery] = useState('');

  useEffect(() => {
    try {
      const storedTheme = window.localStorage.getItem(STORAGE_THEME_KEY);
      if (storedTheme === 'sanctuary' || storedTheme === 'parchment') {
        setTheme(storedTheme);
        document.documentElement.setAttribute('data-theme', storedTheme);
      }

      const storedSaved = window.localStorage.getItem(STORAGE_SAVED_KEY);
      if (storedSaved) {
        const parsed = JSON.parse(storedSaved) as Revelation[];
        if (Array.isArray(parsed)) {
          setSavedRevelations(parsed);
        }
      }

      setApiSettings(loadApiSettings());
    } catch {
      // Ignore storage access errors
    }

    // Hydrate permanently saved revelations from Vercel Blob into The Vault
    fetch('/api/revelations', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data && Array.isArray(data.revelations) && data.revelations.length > 0) {
          setVaultRevelations(data.revelations as Revelation[]);
        }
      })
      .catch(() => {
        // Keep curated revelations on network failure
      });
  }, []);

  const persistSaved = (next: Revelation[]) => {
    setSavedRevelations(next);
    try {
      window.localStorage.setItem(STORAGE_SAVED_KEY, JSON.stringify(next));
    } catch {
      // Ignore quota errors
    }
  };

  const handleSaveApiSettings = (next: ApiKeySettings) => {
    setApiSettings(next);
    saveApiSettings(next);
  };

  const toggleTheme = () => {
    const next = theme === 'sanctuary' ? 'parchment' : 'sanctuary';
    setTheme(next);
    document.documentElement.setAttribute('data-theme', next);
    try {
      window.localStorage.setItem(STORAGE_THEME_KEY, next);
    } catch {
      // Ignore storage errors
    }
  };

  const savedIds = useMemo(
    () => new Set(savedRevelations.map((r) => r.id)),
    [savedRevelations]
  );

  const configuredKeyCount = useMemo(
    () => countConfiguredProviderKeys(apiSettings),
    [apiSettings]
  );

  const handleToggleSave = (rev: Revelation) => {
    if (savedIds.has(rev.id)) {
      persistSaved(savedRevelations.filter((r) => r.id !== rev.id));
    } else {
      persistSaved([rev, ...savedRevelations]);
    }
  };

  const handleNavigate = (nextView: 'vault' | 'engine' | 'saved') => {
    setPreviousView(nextView);
    setView(nextView);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectRevelation = (rev: Revelation) => {
    if (view !== 'detail') {
      setPreviousView(view);
    }
    setSelectedRevelation(rev);
    setView('detail');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenEngine = (presetLens?: DiscoveryLens) => {
    if (presetLens) setEnginePresetLens(presetLens);
    setEnginePresetQuery('');
    handleNavigate('engine');
  };

  const handleExploreThread = (thread: string) => {
    setEnginePresetLens('multi-connection');
    setEnginePresetQuery(thread);
    handleNavigate('engine');
  };

  const handleDiscovered = (rev: Revelation) => {
    if (!savedIds.has(rev.id)) {
      persistSaved([rev, ...savedRevelations]);
    }
    setVaultRevelations((prev) =>
      prev.some((r) => r.id === rev.id) ? prev : [rev, ...prev]
    );
    setPreviousView('engine');
    setSelectedRevelation(rev);
    setView('detail');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="flex min-h-screen flex-col">
      <Header
        activeView={view}
        onNavigate={handleNavigate}
        savedCount={savedRevelations.length}
        theme={theme}
        onToggleTheme={toggleTheme}
        onOpenPhilosophy={() => setPhilosophyOpen(true)}
        onOpenSettings={() => setSettingsOpen(true)}
        configuredKeyCount={configuredKeyCount}
      />

      <main className="flex-1">
        {view === 'vault' && (
          <VaultExplorer
            revelations={vaultRevelations}
            savedIds={savedIds}
            onSelectRevelation={handleSelectRevelation}
            onOpenEngine={handleOpenEngine}
          />
        )}

        {view === 'saved' && (
          <VaultExplorer
            revelations={savedRevelations}
            savedIds={savedIds}
            onSelectRevelation={handleSelectRevelation}
            onOpenEngine={handleOpenEngine}
            headingOverride={{
              eyebrow: 'Personal Study Sanctuary',
              title: 'My Unveiled Revelations',
              subtitle:
                'Saved vault studies and live AI discoveries stored privately right in your browser.',
            }}
          />
        )}

        {view === 'engine' && (
          <DiscoveryEngine
            initialLens={enginePresetLens}
            initialQuery={enginePresetQuery}
            apiSettings={apiSettings}
            onOpenSettings={() => setSettingsOpen(true)}
            onDiscovered={handleDiscovered}
          />
        )}

        {view === 'detail' && selectedRevelation && (
          <RevelationDetail
            revelation={selectedRevelation}
            isSaved={savedIds.has(selectedRevelation.id)}
            onToggleSave={handleToggleSave}
            onBack={() => handleNavigate(previousView)}
            onExploreThread={handleExploreThread}
          />
        )}
      </main>

      <footer
        className="no-print border-t py-8 text-center"
        style={{
          borderColor: 'var(--border-muted)',
          color: 'var(--text-muted)',
        }}
      >
        <div className="mx-auto max-w-5xl px-4">
          <p
            className="font-scripture text-xs italic sm:text-sm"
            style={{ color: 'var(--text-secondary)' }}
          >
            “It is the glory of God to conceal a thing: but the honour of kings is to search out a matter.”
          </p>
          <p className="mt-1 text-[10px] uppercase tracking-[0.22em]" style={{ color: 'var(--accent-gold)' }}>
            Proverbs 25:2 · PHANEROSIS (φανέρωσις)
          </p>
        </div>
      </footer>

      <PhilosophyModal
        isOpen={philosophyOpen}
        onClose={() => setPhilosophyOpen(false)}
      />

      <SettingsModal
        isOpen={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        settings={apiSettings}
        onSave={handleSaveApiSettings}
      />
    </div>
  );
}

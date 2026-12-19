'use client';

import { Bookmark, BookOpen, Compass, HelpCircle, KeyRound, Moon, Sparkles, Sun } from 'lucide-react';

export type AppView = 'vault' | 'engine' | 'saved' | 'detail';

interface HeaderProps {
  activeView: AppView;
  onNavigate: (view: 'vault' | 'engine' | 'saved') => void;
  savedCount: number;
  theme: 'sanctuary' | 'parchment';
  onToggleTheme: () => void;
  onOpenPhilosophy: () => void;
  onOpenSettings: () => void;
  configuredKeyCount: number;
}

export function Header({
  activeView,
  onNavigate,
  savedCount,
  theme,
  onToggleTheme,
  onOpenPhilosophy,
  onOpenSettings,
  configuredKeyCount,
}: HeaderProps) {
  const navItems: Array<{
    id: 'vault' | 'engine' | 'saved';
    label: string;
    icon: React.ReactNode;
    badge?: number;
  }> = [
    { id: 'vault', label: 'The Vault', icon: <BookOpen className="h-3.5 w-3.5" /> },
    { id: 'engine', label: 'Live Engine', icon: <Sparkles className="h-3.5 w-3.5" /> },
    {
      id: 'saved',
      label: 'My Unveiled',
      icon: <Bookmark className="h-3.5 w-3.5" />,
      badge: savedCount > 0 ? savedCount : undefined,
    },
  ];

  return (
    <header
      className="no-print sticky top-0 z-40 border-b backdrop-blur-md"
      style={{
        backgroundColor: 'color-mix(in srgb, var(--bg-canvas) 86%, transparent)',
        borderColor: 'var(--border-subtle)',
      }}
    >
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
        {/* Brand Emblem */}
        <button
          onClick={() => onNavigate('vault')}
          className="group flex items-center gap-3 text-left transition-opacity hover:opacity-90"
        >
          <span
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border transition-colors"
            style={{
              borderColor: 'var(--border-strong)',
              backgroundColor: 'var(--accent-gold-soft)',
              color: 'var(--accent-gold)',
            }}
            aria-hidden="true"
          >
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.5">
              <circle cx="12" cy="12" r="9" opacity="0.45" />
              <path d="M12 4.5v15M6.5 12h11" strokeLinecap="round" />
              <path d="M6 16.5C8.5 11.5 15.5 11.5 18 16.5" strokeLinecap="round" opacity="0.85" />
              <circle cx="12" cy="9" r="1.4" fill="currentColor" stroke="none" />
            </svg>
          </span>
          <div className="flex flex-col leading-none">
            <span
              className="font-display text-lg font-semibold tracking-[0.22em] sm:text-xl"
              style={{ color: 'var(--text-primary)' }}
            >
              PHANEROSIS
            </span>
            <span
              className="font-scripture mt-0.5 text-[11px] italic tracking-[0.12em]"
              style={{ color: 'var(--accent-gold)' }}
            >
              φανέρωσις · Unveiling Scripture
            </span>
          </div>
        </button>

        {/* Center Navigation */}
        <nav
          aria-label="Primary navigation"
          className="hidden items-center gap-1 rounded-full border p-1 md:flex"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-muted)',
          }}
        >
          {navItems.map((item) => {
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onNavigate(item.id)}
                className="flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-medium tracking-wide transition-all"
                style={{
                  backgroundColor: isActive ? 'var(--accent-gold-soft)' : 'transparent',
                  color: isActive ? 'var(--accent-gold)' : 'var(--text-secondary)',
                  border: isActive ? '1px solid var(--border-strong)' : '1px solid transparent',
                }}
              >
                {item.icon}
                <span>{item.label}</span>
                {item.badge !== undefined && (
                  <span
                    className="rounded-full px-1.5 py-0.5 text-[10px] font-semibold"
                    style={{
                      backgroundColor: 'var(--accent-gold)',
                      color: 'var(--bg-canvas)',
                    }}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Right Controls */}
        <div className="flex items-center gap-2">
          <button
            onClick={onOpenSettings}
            className="flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors"
            style={{
              borderColor: configuredKeyCount > 0 ? 'var(--border-strong)' : 'var(--border-muted)',
              backgroundColor: configuredKeyCount > 0 ? 'var(--accent-gold-soft)' : 'var(--bg-surface)',
              color: configuredKeyCount > 0 ? 'var(--accent-gold)' : 'var(--text-secondary)',
            }}
            title="Manage API Keys & Models"
          >
            <KeyRound className="h-3.5 w-3.5" style={{ color: 'var(--accent-gold)' }} />
            <span className="hidden sm:inline">
              {configuredKeyCount > 0 ? `Keys (${configuredKeyCount})` : 'API Keys'}
            </span>
            {configuredKeyCount > 0 && (
              <span
                className="h-1.5 w-1.5 rounded-full sm:hidden"
                style={{ backgroundColor: 'var(--lang-aramaic)' }}
              />
            )}
          </button>

          <button
            onClick={onOpenPhilosophy}
            className="flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs transition-colors hover:opacity-100"
            style={{
              borderColor: 'var(--border-muted)',
              backgroundColor: 'var(--bg-surface)',
              color: 'var(--text-secondary)',
            }}
            title="About Phanerosis"
          >
            <HelpCircle className="h-3.5 w-3.5" style={{ color: 'var(--accent-gold)' }} />
            <span className="hidden sm:inline">About</span>
          </button>

          <button
            onClick={onToggleTheme}
            className="flex h-8 w-8 items-center justify-center rounded-full border transition-colors"
            style={{
              borderColor: 'var(--border-muted)',
              backgroundColor: 'var(--bg-surface)',
              color: 'var(--accent-gold)',
            }}
            title={theme === 'sanctuary' ? 'Switch to Vellum Parchment' : 'Switch to Sanctuary Night'}
            aria-label={theme === 'sanctuary' ? 'Switch to light parchment theme' : 'Switch to dark sanctuary theme'}
          >
            {theme === 'sanctuary' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Strip */}
      <div
        className="flex items-center justify-center gap-2 border-t px-3 py-2 md:hidden"
        style={{ borderColor: 'var(--border-muted)' }}
      >
        {navItems.map((item) => {
          const isActive = activeView === item.id;
          return (
            <button
              key={item.id}
              onClick={() => onNavigate(item.id)}
              className="flex flex-1 items-center justify-center gap-1.5 rounded-full px-2 py-1.5 text-[11px] font-medium transition-all"
              style={{
                backgroundColor: isActive ? 'var(--accent-gold-soft)' : 'transparent',
                color: isActive ? 'var(--accent-gold)' : 'var(--text-secondary)',
                border: isActive ? '1px solid var(--border-strong)' : '1px solid var(--border-muted)',
              }}
            >
              {item.icon}
              <span>{item.label}</span>
              {item.badge !== undefined && (
                <span
                  className="rounded-full px-1.5 text-[9px] font-semibold"
                  style={{
                    backgroundColor: 'var(--accent-gold)',
                    color: 'var(--bg-canvas)',
                  }}
                >
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
        <button
          onClick={() => onNavigate('engine')}
          className="sr-only"
          aria-hidden="true"
        >
          <Compass className="h-3 w-3" />
        </button>
      </div>
    </header>
  );
}

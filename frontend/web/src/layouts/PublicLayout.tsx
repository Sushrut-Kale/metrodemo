import React, { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { Menu, Moon, Phone, Sun, X } from 'lucide-react';
import { NirbhayaWordmark } from '@/components/brand/NirbhayaBrand';
import { Button } from '@/components/ui/Primitives';
import { LOCALE_LABELS } from '@/lib/i18n';
import { useAuth } from '@/stores/authStore';
import type { SupportedLocale } from '@/types/api';

declare const __NIRBHAYA_COMMIT__: string;

const PUBLIC_LINKS = [
  { to: '/about', label: 'Our story' },
  { to: '/features', label: 'Features' },
  { to: '/community', label: 'Community' },
  { to: '/institutions', label: 'Institutions' },
  { to: '/resources', label: 'Resources' },
  { to: '/demo', label: 'Sandbox' },
];

export function PublicLayout({ children }: { children: React.ReactNode }) {
  const { firebaseUser, darkMode, toggleDarkMode, locale, setLocale } = useAuth();
  const [mobileMenu, setMobileMenu] = useState(false);

  return (
    <div className="min-h-dvh flex flex-col bg-[var(--bg)] text-[var(--text)]">
      <a href="#main-content" className="skip-link">
        Skip to content
      </a>

      <header className="sticky top-0 z-40 border-b border-[var(--border)] bg-[var(--bg)]/88 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3.5 md:px-8">
          <Link to="/" className="shrink-0 no-underline" aria-label="Nirbhaya home">
            <NirbhayaWordmark />
          </Link>

          <nav aria-label="Main navigation" className="hidden lg:flex items-center gap-6 text-sm font-medium">
            {PUBLIC_LINKS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `transition hover:text-[var(--primary)] ${
                    isActive ? 'text-[var(--primary)] font-semibold' : 'text-[var(--text-secondary)]'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="hidden lg:flex items-center gap-2.5">
            <select
              aria-label="Language"
              value={locale}
              onChange={(e) => setLocale(e.target.value as SupportedLocale)}
              className="rounded-full border border-[var(--border-strong)] bg-[var(--surface)] px-3 py-1.5 text-xs font-semibold text-[var(--text)]"
            >
              {(Object.keys(LOCALE_LABELS) as SupportedLocale[]).map((code) => (
                <option key={code} value={code}>
                  {LOCALE_LABELS[code]}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={toggleDarkMode}
              aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
              className="rounded-full border border-[var(--border-strong)] p-2 text-[var(--text)] hover:bg-[var(--surface-elevated)] cursor-pointer"
            >
              {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            {firebaseUser ? (
              <Link to="/dashboard">
                <Button variant="plum" size="sm">
                  Open dashboard
                </Button>
              </Link>
            ) : (
              <>
                <Link to="/login">
                  <Button variant="outline" size="sm">
                    Sign in
                  </Button>
                </Link>
                <Link to="/register">
                  <Button variant="primary" size="sm">
                    Join us
                  </Button>
                </Link>
              </>
            )}
          </div>

          <div className="flex items-center gap-2 lg:hidden">
            <button
              type="button"
              onClick={toggleDarkMode}
              aria-label="Toggle theme"
              className="rounded-full border border-[var(--border-strong)] p-2 text-[var(--text)]"
            >
              {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={() => setMobileMenu((v) => !v)}
              aria-expanded={mobileMenu}
              aria-label="Toggle menu"
              className="rounded-full border border-[var(--border-strong)] p-2 text-[var(--text)]"
            >
              {mobileMenu ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {mobileMenu && (
          <div className="border-t border-[var(--border)] bg-[var(--surface)] px-4 py-4 lg:hidden">
            <nav className="flex flex-col gap-3 text-sm font-medium">
              {PUBLIC_LINKS.map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={() => setMobileMenu(false)}
                  className="py-1 text-[var(--text)]"
                >
                  {item.label}
                </Link>
              ))}
              <div className="flex flex-wrap gap-2 pt-2 border-t border-[var(--border)]">
                <Link to="/login" onClick={() => setMobileMenu(false)}>
                  <Button variant="outline" size="sm">
                    Sign in
                  </Button>
                </Link>
                <Link to="/register" onClick={() => setMobileMenu(false)}>
                  <Button variant="primary" size="sm">
                    Join us
                  </Button>
                </Link>
                <Link to="/dashboard" onClick={() => setMobileMenu(false)}>
                  <Button variant="plum" size="sm">
                    Dashboard
                  </Button>
                </Link>
              </div>
            </nav>
          </div>
        )}
      </header>

      <main id="main-content" className="flex-1">
        {children}
      </main>

      <footer className="border-t border-[var(--border)] bg-[var(--surface-soft)]">
        <div className="mx-auto max-w-7xl px-4 py-12 md:px-8">
          <div className="grid gap-8 md:grid-cols-4">
            <div className="space-y-3">
              <NirbhayaWordmark />
              <p className="text-xs leading-relaxed text-[var(--text-muted)]">
                Women Backing Women. Community-led mobility, consent-based circles, and accountable civic follow-through.
              </p>
              <p className="text-[11px] text-[var(--text-muted)]">
                Build ref: <code>{typeof __NIRBHAYA_COMMIT__ !== 'undefined' ? __NIRBHAYA_COMMIT__ : 'dev'}</code>
              </p>
            </div>
            <div>
              <h3 className="font-display text-sm font-bold">Platform</h3>
              <ul className="mt-3 space-y-2 text-xs text-[var(--text-secondary)]">
                <li><Link to="/features">Features</Link></li>
                <li><Link to="/community">Community showcase</Link></li>
                <li><Link to="/dashboard">Consumer dashboard</Link></li>
                <li><Link to="/institution/dashboard">Institutional portal</Link></li>
              </ul>
            </div>
            <div>
              <h3 className="font-display text-sm font-bold">Transparency</h3>
              <ul className="mt-3 space-y-2 text-xs text-[var(--text-secondary)]">
                <li><Link to="/demo">Interactive sandbox (/demo)</Link></li>
                <li><Link to="/evaluation">Evaluation &amp; SafetyBench</Link></li>
                <li><Link to="/roadmap">Product roadmap</Link></li>
                <li><Link to="/resources">Ethics &amp; privacy invariants</Link></li>
              </ul>
            </div>
            <div>
              <h3 className="font-display text-sm font-bold text-[var(--emergency)]">Emergency Resources (India)</h3>
              <div className="mt-3 space-y-2 text-xs">
                <a href="tel:112" className="flex items-center gap-2 font-semibold text-[var(--text)] hover:text-[var(--emergency)]">
                  <Phone className="h-3.5 w-3.5 text-[var(--emergency)]" /> National Emergency 112
                </a>
                <a href="tel:181" className="flex items-center gap-2 font-semibold text-[var(--text)] hover:text-[var(--primary)]">
                  <Phone className="h-3.5 w-3.5 text-[var(--primary)]" /> Women Helpline 181 (Sakhi)
                </a>
                <p className="pt-1 text-[11px] text-[var(--text-muted)]">
                  Automated test environments never dispatch real emergency alerts.
                </p>
              </div>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}

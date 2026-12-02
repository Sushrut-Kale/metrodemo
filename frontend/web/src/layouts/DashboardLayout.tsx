import React, { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import {
  Activity,
  AlertTriangle,
  Award,
  Building2,
  Calendar,
  Compass,
  FileText,
  FlaskConical,
  HelpCircle,
  Home,
  Lock,
  LogOut,
  MapPin,
  Menu,
  MessageSquare,
  Mic,
  PanelLeftClose,
  PanelLeftOpen,
  QrCode,
  Route,
  Settings,
  Shield,
  Users,
} from 'lucide-react';
import { NirbhayaEmblem } from '@/components/brand/NirbhayaBrand';
import { EmergencyControls } from '@/components/emergency/EmergencyControls';
import { Badge, Button, Card, StatusNotice } from '@/components/ui/Primitives';
import { DEMO_USERS, isFirebaseEmulatorMode } from '@/lib/firebase';
import { ThemeSwitch } from '@/components/ui/InteractionControls';
import { LOCALE_LABELS } from '@/lib/i18n';
import { isBackendConfigured } from '@/services/api';
import { useAuth } from '@/stores/authStore';
import type { SupportedLocale } from '@/types/api';

declare const __NIRBHAYA_COMMIT__: string;

const NAV_GROUPS = [
  {
    label: 'Everyday',
    items: [
      { to: '/dashboard', label: 'Overview', icon: Home, end: true },
      { to: '/dashboard/explore', label: 'Explore Map', icon: MapPin },
      { to: '/dashboard/journeys', label: 'Journeys', icon: Route },
      { to: '/dashboard/commute-pods', label: 'Commute Pods', icon: Compass },
    ],
  },
  {
    label: 'Community & Trust',
    items: [
      { to: '/dashboard/community', label: 'Community Feed', icon: Users },
      { to: '/dashboard/messages', label: 'Messages', icon: MessageSquare },
      { to: '/dashboard/events', label: 'Events', icon: Calendar },
      { to: '/dashboard/trust', label: 'Trust & Vouches', icon: Shield },
      { to: '/dashboard/referrals', label: 'Referrals & QR', icon: QrCode },
      { to: '/dashboard/contributions', label: 'Contributions', icon: Award },
    ],
  },
  {
    label: 'Personal Protection',
    items: [
      { to: '/dashboard/safety-circles', label: 'Safety Circles', icon: Users },
      { to: '/dashboard/emergency', label: 'Emergency SOS', icon: AlertTriangle },
      { to: '/dashboard/device-continuity', label: 'Device Continuity', icon: Activity },
      { to: '/dashboard/voice', label: 'Voice & Gemini AI', icon: Mic },
    ],
  },
  {
    label: 'Civic & Privacy',
    items: [
      { to: '/dashboard/reports', label: 'Civic Reports', icon: FileText },
      { to: '/dashboard/vault', label: 'Private Vault', icon: Lock },
      { to: '/dashboard/help', label: 'Help & 112/181', icon: HelpCircle },
      { to: '/dashboard/settings', label: 'Settings', icon: Settings },
    ],
  },
];

export function DashboardLayout({ children }: { children: React.ReactNode }) {
  const {
    firebaseUser,
    profile,
    loading,
    sessionNotice,
    clearSessionNotice,
    signInDemoAccount,
    logout,
    darkMode,
    toggleDarkMode,
    locale,
    setLocale,
  } = useAuth();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [demoBusy, setDemoBusy] = useState(false);
  const [demoErr, setDemoErr] = useState<string | null>(null);

  const handleQuickDemoLogin = async () => {
    setDemoBusy(true);
    setDemoErr(null);
    try {
      await signInDemoAccount('commuter');
    } catch (err) {
      setDemoErr(err instanceof Error ? err.message : 'Unable to connect to local Firebase Auth Emulator.');
    } finally {
      setDemoBusy(false);
    }
  };

  return (
    <div className="min-h-dvh flex bg-[var(--bg)] text-[var(--text)]">
      <a href="#dashboard-main" className="skip-link">
        Skip to workspace
      </a>

      {/* Desktop Collapsible Sidebar */}
      <aside
        aria-label="Consumer workspace sidebar"
        className={`hidden md:flex flex-col border-r border-[var(--border)] bg-[var(--surface)] transition-all duration-200 ${
          collapsed ? 'w-20' : 'w-68'
        }`}
      >
        <div className="flex items-center justify-between gap-2 border-b border-[var(--border)] px-4 py-4">
          <Link to="/" className="flex items-center gap-2.5 no-underline overflow-hidden">
            <NirbhayaEmblem size={28} />
            {!collapsed && <span className="font-display text-lg font-bold text-[var(--text)]">nirbhaya.</span>}
          </Link>
          <button
            type="button"
            onClick={() => setCollapsed((v) => !v)}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="rounded-full p-1.5 text-[var(--text-muted)] hover:bg-[var(--surface-elevated)] cursor-pointer"
          >
            {collapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
          {NAV_GROUPS.map((group) => (
            <div key={group.label}>
              {!collapsed && (
                <p className="px-3 pb-1.5 text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                  {group.label}
                </p>
              )}
              <div className="space-y-1">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      end={item.end}
                      title={collapsed ? item.label : undefined}
                      className={({ isActive }) =>
                        `flex items-center gap-3 rounded-2xl px-3 py-2 text-sm font-medium transition ${
                          isActive
                            ? 'bg-[var(--surface-elevated)] text-[var(--primary)] font-semibold'
                            : 'text-[var(--text-secondary)] hover:bg-[var(--surface-soft)]'
                        }`
                      }
                    >
                      <Icon className="h-4 w-4 shrink-0" />
                      {!collapsed && <span className="truncate">{item.label}</span>}
                    </NavLink>
                  );
                })}
              </div>
            </div>
          ))}

          <div className="border-t border-[var(--border)] pt-3 space-y-1">
            <Link
              to="/institution/dashboard"
              className="flex items-center gap-3 rounded-2xl px-3 py-2 text-sm font-medium text-[var(--text-secondary)] hover:bg-[var(--surface-soft)]"
            >
              <Building2 className="h-4 w-4 shrink-0" />
              {!collapsed && <span>Institutional Portal</span>}
            </Link>
            <Link
              to="/demo"
              className="flex items-center gap-3 rounded-2xl px-3 py-2 text-sm font-medium text-[var(--text-secondary)] hover:bg-[var(--surface-soft)]"
            >
              <FlaskConical className="h-4 w-4 shrink-0" />
              {!collapsed && <span>Isolated Sandbox</span>}
            </Link>
          </div>
        </nav>

        {!collapsed && (
          <div className="border-t border-[var(--border)] p-4 text-xs text-[var(--text-muted)] space-y-2">
            <div className="flex items-center justify-between">
              <span>Build</span>
              <code>{typeof __NIRBHAYA_COMMIT__ !== 'undefined' ? __NIRBHAYA_COMMIT__ : 'dev'}</code>
            </div>
            {firebaseUser && (
              <button
                type="button"
                onClick={logout}
                className="flex w-full items-center gap-2 rounded-xl px-2.5 py-1.5 text-left font-semibold text-[var(--text-secondary)] hover:bg-[var(--surface-elevated)] cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5" /> Sign out
              </button>
            )}
          </div>
        )}
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 pb-20 md:pb-0">
        <header className="sticky top-0 z-30 flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] bg-[var(--bg)]/90 px-4 py-3 backdrop-blur-md md:px-6">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setMobileNavOpen((v) => !v)}
              aria-label="Open navigation menu"
              className="rounded-full border border-[var(--border-strong)] p-2 md:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>
            <Link to="/" className="flex items-center gap-2 md:hidden">
              <NirbhayaEmblem size={24} />
              <span className="font-display font-bold">nirbhaya.</span>
            </Link>
            <div className="hidden sm:flex items-center gap-2">
              <Badge tone="sage">Pune Commuter Space</Badge>
              {profile && (
                <span className="text-xs font-semibold text-[var(--text-secondary)]">
                  {profile.fullName} · {profile.karmaPoints} karma
                </span>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <EmergencyControls compact />
            <select
              aria-label="Workspace language"
              value={locale}
              onChange={(e) => setLocale(e.target.value as SupportedLocale)}
              className="rounded-full border border-[var(--border-strong)] bg-[var(--surface)] px-2.5 py-1.5 text-xs font-semibold"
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
              aria-label="Toggle theme"
              className="rounded-full border border-[var(--border-strong)] p-2 hover:bg-[var(--surface-elevated)] cursor-pointer"
            >
              {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
          </div>
        </header>

        {mobileNavOpen && (
          <div className="border-b border-[var(--border)] bg-[var(--surface)] p-4 md:hidden">
            <div className="grid grid-cols-2 gap-2">
              {NAV_GROUPS.flatMap((g) => g.items).map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  onClick={() => setMobileNavOpen(false)}
                  className="rounded-xl border border-[var(--border)] px-3 py-2 text-xs font-semibold text-[var(--text-secondary)]"
                >
                  {item.label}
                </NavLink>
              ))}
              <Link
                to="/institution/dashboard"
                onClick={() => setMobileNavOpen(false)}
                className="rounded-xl border border-[var(--border)] px-3 py-2 text-xs font-semibold text-[var(--primary)]"
              >
                Institutional Portal
              </Link>
              <Link
                to="/demo"
                onClick={() => setMobileNavOpen(false)}
                className="rounded-xl border border-[var(--border)] px-3 py-2 text-xs font-semibold text-[var(--primary)]"
              >
                Sandbox (/demo)
              </Link>
            </div>
          </div>
        )}

        <main id="dashboard-main" className="flex-1 p-4 md:p-6 lg:p-8 max-w-7xl w-full mx-auto space-y-6">
          {!isBackendConfigured && (
            <StatusNotice tone="amber">
              <strong>Standalone Frontend Mode:</strong> No NIRBHAYA backend API URL (<code>VITE_API_BASE_URL</code>) is configured. Interactive maps, charts, helplines (112 / 181), and client previews work locally, while live authentication profiles, journeys, SOS dispatch, and civic persistence require a running backend.
            </StatusNotice>
          )}

          {sessionNotice && (
            <div className="flex items-center justify-between gap-4 rounded-2xl border border-[#A93749]/40 bg-[#A93749]/10 px-4 py-3 text-sm">
              <span>{sessionNotice}</span>
              <Button variant="outline" size="sm" onClick={clearSessionNotice}>
                Dismiss
              </Button>
            </div>
          )}

          {!loading && !firebaseUser && (
            <Card tone="elevated" className="border-[var(--primary)]/30">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <Badge tone="magenta">Authentication Required for Personal Persistence</Badge>
                  <h2 className="mt-2 font-display text-lg font-bold">
                    Sign in to save journeys, circles, community votes, and private vault notes
                  </h2>
                  <p className="mt-1 text-sm text-[var(--text-secondary)]">
                    Protected endpoints enforce Firebase Auth tokens and Firestore Security Rules.
                    {isFirebaseEmulatorMode && ` Local demo user: ${DEMO_USERS.commuter.label}.`}
                  </p>
                  {demoErr && <p className="mt-2 text-xs font-semibold text-[var(--emergency)]">{demoErr}</p>}
                </div>
                <div className="flex flex-wrap gap-2">
                  {isFirebaseEmulatorMode && (
                    <Button variant="primary" size="sm" disabled={demoBusy} onClick={handleQuickDemoLogin}>
                      {demoBusy ? 'Signing in…' : 'Sign in as Demo Commuter'}
                    </Button>
                  )}
                  <Link to="/login">
                    <Button variant="outline" size="sm">
                      Go to Login
                    </Button>
                  </Link>
                  <Link to="/demo">
                    <Button variant="plum" size="sm">
                      Open Isolated Sandbox
                    </Button>
                  </Link>
                </div>
              </div>
            </Card>
          )}

          {children}
        </main>
      </div>

      {/* Smartphone Bottom Navigation */}
      <nav
        aria-label="Mobile bottom navigation"
        className="fixed bottom-0 inset-x-0 z-40 flex items-center justify-around border-t border-[var(--border)] bg-[var(--surface)]/95 px-2 py-2 backdrop-blur-md md:hidden"
      >
        <NavLink
          to="/dashboard"
          end
          className={({ isActive }) =>
            `flex flex-col items-center gap-0.5 text-[11px] font-semibold ${
              isActive ? 'text-[var(--primary)]' : 'text-[var(--text-muted)]'
            }`
          }
        >
          <Home className="h-5 w-5" />
          <span>Home</span>
        </NavLink>
        <NavLink
          to="/dashboard/explore"
          className={({ isActive }) =>
            `flex flex-col items-center gap-0.5 text-[11px] font-semibold ${
              isActive ? 'text-[var(--primary)]' : 'text-[var(--text-muted)]'
            }`
          }
        >
          <MapPin className="h-5 w-5" />
          <span>Map</span>
        </NavLink>
        <NavLink
          to="/dashboard/community"
          className={({ isActive }) =>
            `flex flex-col items-center gap-0.5 text-[11px] font-semibold ${
              isActive ? 'text-[var(--primary)]' : 'text-[var(--text-muted)]'
            }`
          }
        >
          <Users className="h-5 w-5" />
          <span>Feed</span>
        </NavLink>
        <NavLink
          to="/dashboard/emergency"
          className={({ isActive }) =>
            `flex flex-col items-center gap-0.5 text-[11px] font-semibold ${
              isActive ? 'text-[var(--emergency)]' : 'text-[var(--text-muted)]'
            }`
          }
        >
          <AlertTriangle className="h-5 w-5" />
          <span>SOS</span>
        </NavLink>
        <NavLink
          to="/dashboard/reports"
          className={({ isActive }) =>
            `flex flex-col items-center gap-0.5 text-[11px] font-semibold ${
              isActive ? 'text-[var(--primary)]' : 'text-[var(--text-muted)]'
            }`
          }
        >
          <FileText className="h-5 w-5" />
          <span>Reports</span>
        </NavLink>
      </nav>
    </div>
  );
}

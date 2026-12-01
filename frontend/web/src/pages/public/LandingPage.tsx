import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { QRCodeSVG } from 'qrcode.react';
import {
  Activity,
  ArrowRight,
  Building2,
  CheckCircle2,
  Compass,
  HeartHandshake,
  Lock,
  Mic,
  Phone,
  ShieldAlert,
  Sparkles,
  Users,
} from 'lucide-react';
import { PublicLayout } from '@/layouts/PublicLayout';
import {
  HeroCommunityIllustration,
  NirbhayaEmblem,
  TrustedCircleIllustration,
} from '@/components/brand/NirbhayaBrand';
import { BlurReveal, PlacardCard, SplitHeadline } from '@/components/motion/StoryPrimitives';
import { CaseLifecycleFunnel, CivicActivityAreaChart, RouteComparisonRadar } from '@/components/charts/NirbhayaCharts';
import { PuneSafetyMap } from '@/components/maps/PuneSafetyMap';
import { Badge, Button, Card } from '@/components/ui/Primitives';
import { UI_COPY } from '@/lib/i18n';
import { useAuth } from '@/stores/authStore';

gsap.registerPlugin(ScrollTrigger);

const STICKY_FEATURES = [
  {
    id: 'community',
    eyebrow: '01 · Collective Presence',
    title: 'Reddit-style neighbourhood community & commute pods',
    summary:
      'Share transit observations anonymously or under a trusted handle, join campus and metro commute pods, and vote on what helps riders tonight.',
    points: ['Anonymous alias masking in public threads', 'Peer vouching & contribution karma tiers', 'Scheduled Pune Metro walks & events'],
  },
  {
    id: 'circles',
    eyebrow: '02 · Friends-First Consent',
    title: 'Trusted circles you tune per outing',
    summary:
      'Switch between Friends First, Private Outing, Party Mode, and Family Emergency Only. Only authorised active participants ever see your shared pulse.',
    points: ['Yellow Ping alerts trusted friends discreetly', 'Red SOS adds primary emergency family if opted in', 'Immediate token revocation when a journey ends'],
  },
  {
    id: 'continuity',
    eyebrow: '03 · Device Continuity',
    title: 'Heartbeats, expected offline windows & server check-ins',
    summary:
      'Log expected low-battery or metro-tunnel offline windows in advance. If a check-in passes without an expected shutdown, server escalation notifies your circle.',
    points: ['Honest web runtime limits disclosed upfront', 'Last-known timestamp preserved without false claims', 'Never claims a destroyed phone transmits GPS'],
  },
  {
    id: 'civic',
    eyebrow: '04 · Verified Closure',
    title: 'From streetlamp report to independent audit',
    summary:
      'Describe broken footpaths or unlit stretches in Marathi, Hindi, or English. Independent reviewers verify municipal closure before route conditions update.',
    points: ['Gemini structures drafts; humans review every field', 'Strict separation between ward cases & personal notes', 'Missing or stale coverage shown explicitly as Unknown'],
  },
];

const ROADMAP_PHASES = [
  {
    phase: 'Phase A · Verified Core',
    status: 'Implemented',
    tone: 'sage' as const,
    items: [
      'Multilingual civic intake (EN / MR / HI) & Gemini structured drafts',
      'Deterministic role transitions & independent closure review',
      'Firestore & Storage Security Rules verified on Emulator Suite',
    ],
  },
  {
    phase: 'Phase B · Pune Pilot & Community',
    status: 'Active Local + Emulator',
    tone: 'magenta' as const,
    items: [
      'OpenStreetMap + OSRM corridor explorer & route condition radar',
      'Community feed, commute pods, events, vouching & referral QR',
      'Consumer dashboard + isolated municipal institutional console',
    ],
  },
  {
    phase: 'Phase C · External Gateways',
    status: 'Approval Required / Simulated',
    tone: 'amber' as const,
    items: [
      'Live ElevenLabs voice synthesis (currently browser TTS + scripted mock)',
      'Aadhaar / institutional SSO verification (requires formal compliance)',
      'Real carrier SMS / 112 dispatch bridge (never fired in sandbox or tests)',
    ],
  },
];

export function LandingPage() {
  const { locale } = useAuth();
  const copy = UI_COPY[locale];
  const heroRef = useRef<HTMLDivElement>(null);
  const parallaxRef = useRef<HTMLDivElement>(null);
  const [cursor, setCursor] = useState({ x: 50, y: 40 });
  const [activeTab, setActiveTab] = useState(0);
  const [geminiLocale, setGeminiLocale] = useState<'en' | 'mr' | 'hi'>('mr');
  const [heartbeatStep, setHeartbeatStep] = useState(0);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setHeartbeatStep((prev) => (prev + 1) % 3);
    }, 2400);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!heroRef.current || !parallaxRef.current) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const ctx = gsap.context(() => {
      gsap.to(parallaxRef.current, {
        y: -28,
        ease: 'none',
        scrollTrigger: {
          trigger: heroRef.current,
          start: 'top top',
          end: 'bottom top',
          scrub: true,
        },
      });
    }, heroRef);
    return () => ctx.revert();
  }, []);

  const geminiPreview = {
    en: {
      input: 'Two streetlights near Shivajinagar Metro gate 2 are dark and pavement slab is cracked.',
      category: 'broken_streetlight',
      unknowns: 'Exact lamp pole ID, pedestrian detour width',
    },
    mr: {
      input: 'शिवाजीनगर मेट्रो गेट २ जवळ दोन पथदिवे बंद आहेत आणि पदपथाची फरशी तुटलेली आहे.',
      category: 'broken_streetlight',
      unknowns: 'खांब क्रमांक, पर्यायी मार्गाची रुंदी',
    },
    hi: {
      input: 'शिवाजीनगर मेट्रो गेट 2 के पास दो स्ट्रीटलाइट बंद हैं और फुटपाथ की पटिया टूटी है।',
      category: 'broken_streetlight',
      unknowns: 'खंभा नंबर, वैकल्पिक रास्ते की चौड़ाई',
    },
  }[geminiLocale];

  const continuityStates = [
    { label: '01 · Heartbeat streaming', detail: '74% battery · Foreground GPS updated 12s ago', tone: 'sage' as const },
    { label: '02 · Expected metro offline', detail: '15 min underground window logged — no false panic', tone: 'lavender' as const },
    { label: '03 · Missed check-in escalation', detail: 'Server sends discreet Yellow Ping to Hostel Friends', tone: 'amber' as const },
  ];

  const shareOrigin = typeof window !== 'undefined' ? window.location.origin : 'http://localhost:5173';

  return (
    <PublicLayout>
      {/* 1. Full-Screen Editorial Hero with cursor aura + parallax illustration */}
      <section
        ref={heroRef}
        onMouseMove={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          setCursor({
            x: Math.round(((e.clientX - rect.left) / rect.width) * 100),
            y: Math.round(((e.clientY - rect.top) / rect.height) * 100),
          });
        }}
        style={{
          backgroundImage: `radial-gradient(620px circle at ${cursor.x}% ${cursor.y}%, rgba(233, 184, 196, 0.36), transparent 65%)`,
        }}
        className="relative overflow-hidden border-b border-[var(--border)] px-4 pt-12 pb-16 md:px-8 md:pt-20 md:pb-24"
      >
        <div className="mx-auto grid max-w-7xl items-center gap-10 lg:grid-cols-12">
          <div className="lg:col-span-6 space-y-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#B94E77]/30 bg-[var(--surface)] px-4 py-1.5 text-xs font-bold tracking-[0.14em] text-[var(--primary)]">
              <NirbhayaEmblem size={16} />
              <span>{copy.brandTagline}</span>
            </div>

            <h1 className="font-display text-4xl font-extrabold leading-[1.06] tracking-tight text-[var(--text)] sm:text-5xl lg:text-6xl">
              <SplitHeadline text={copy.heroLine1} />
              <span className="mt-2 block font-cursive text-5xl font-bold text-[#B94E77] sm:text-6xl lg:text-[4.25rem]">
                {copy.heroLine2}
              </span>
            </h1>

            <p className="max-w-xl text-base leading-relaxed text-[var(--text-secondary)] md:text-lg">
              {copy.heroSubtitle}
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link to="/dashboard">
                <Button variant="plum" size="lg">
                  <span>{copy.discoverCta}</span>
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link to="/register">
                <Button variant="primary" size="lg">
                  {copy.joinCta}
                </Button>
              </Link>
              <Link to="/demo">
                <Button variant="outline" size="lg">
                  Try Civic Sandbox
                </Button>
              </Link>
            </div>

            <div className="grid grid-cols-3 gap-4 border-t border-[var(--border)] pt-6 text-xs">
              <div>
                <p className="font-display text-lg font-bold">Friends-First</p>
                <p className="text-[var(--text-muted)]">Consent-scoped circle sharing</p>
              </div>
              <div>
                <p className="font-display text-lg font-bold">EN · MR · HI</p>
                <p className="text-[var(--text-muted)]">Structured Gemini intake</p>
              </div>
              <div>
                <p className="font-display text-lg font-bold">112 &amp; 181</p>
                <p className="text-[var(--text-muted)]">Always AI-independent</p>
              </div>
            </div>
          </div>

          <div ref={parallaxRef} className="lg:col-span-6">
            <div className="relative rounded-[2rem] bg-[var(--surface)] p-3 shadow-sm border border-[var(--border)]">
              <HeroCommunityIllustration />
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 px-2 pb-1 text-xs text-[var(--text-muted)]">
                <span>Original editorial artwork · Pune Metro &amp; Deccan corridors</span>
                <Badge tone="sage">Zero danger stigma rankings</Badge>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Manifesto Strip */}
      <div className="border-b border-[var(--border)] bg-[#241B37] py-4 text-[#F8F3EF]">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 text-xs font-bold tracking-[0.22em] md:px-8">
          <span>FREEDOM</span>
          <span className="text-[#E9B8C4]">✳</span>
          <span>COMMUNITY</span>
          <span className="text-[#E9B8C4]">✳</span>
          <span>MOBILITY</span>
          <span className="text-[#E9B8C4]">✳</span>
          <span>SOLIDARITY</span>
          <span className="hidden sm:inline text-[#DBC3DF] font-normal tracking-normal">
            Designed around your independence — never surveillance.
          </span>
        </div>
      </div>

      {/* 3. Sticky Scroll-Based Feature Tabs */}
      <section className="mx-auto max-w-7xl px-4 py-16 md:px-8 md:py-24">
        <BlurReveal>
          <div className="max-w-2xl">
            <Badge tone="magenta">Core Architecture</Badge>
            <h2 className="mt-3 font-display text-3xl font-bold tracking-tight md:text-4xl">
              Every journey backed by peers, verified infrastructure, and explicit consent.
            </h2>
          </div>
        </BlurReveal>

        <div className="mt-10 grid gap-8 lg:grid-cols-12 items-start">
          <div className="lg:col-span-5 space-y-3 lg:sticky lg:top-24">
            {STICKY_FEATURES.map((feat, idx) => (
              <button
                key={feat.id}
                type="button"
                onClick={() => setActiveTab(idx)}
                className={`w-full rounded-3xl border p-5 text-left transition cursor-pointer ${
                  activeTab === idx
                    ? 'border-[#B94E77] bg-[var(--surface)] shadow-sm'
                    : 'border-[var(--border)] bg-[var(--surface-soft)] hover:bg-[var(--surface)]'
                }`}
              >
                <p className="text-xs font-bold text-[#B94E77]">{feat.eyebrow}</p>
                <h3 className="mt-1 font-display text-lg font-bold">{feat.title}</h3>
                <p className="mt-1.5 text-sm text-[var(--text-muted)]">{feat.summary}</p>
              </button>
            ))}
          </div>

          <div className="lg:col-span-7 space-y-6">
            <Card className="p-6 md:p-8">
              <Badge tone="lavender">{STICKY_FEATURES[activeTab].eyebrow}</Badge>
              <h3 className="mt-3 font-display text-2xl font-bold">{STICKY_FEATURES[activeTab].title}</h3>
              <p className="mt-2 text-base text-[var(--text-secondary)]">{STICKY_FEATURES[activeTab].summary}</p>
              <ul className="mt-5 space-y-3">
                {STICKY_FEATURES[activeTab].points.map((pt) => (
                  <li key={pt} className="flex items-start gap-2.5 text-sm">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#528573]" />
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>
              <div className="mt-6 flex flex-wrap gap-3">
                <Link to="/dashboard">
                  <Button variant="primary" size="sm">
                    Open Workspace
                  </Button>
                </Link>
                <Link to="/features">
                  <Button variant="outline" size="sm">
                    All Platform Capabilities
                  </Button>
                </Link>
              </div>
            </Card>

            {/* Community & Friendship Placards */}
            <div className="grid gap-4 sm:grid-cols-2">
              <PlacardCard
                title="Find your people"
                subtitle="Campus & neighbourhood commute pods along Pune Metro lines."
                badge="Community"
                icon={<Users className="h-5 w-5" />}
                defaultOpen
              >
                Join morning &amp; evening Aqua/Purple Line walking pods, vouch for peers you commute with, and coordinate meetups without exposing phone numbers publicly.
              </PlacardCard>
              <PlacardCard
                title="Build your circle"
                subtitle="Graduated Yellow Ping & Red SOS escalation."
                badge="Consent"
                icon={<HeartHandshake className="h-5 w-5" />}
                defaultOpen
              >
                Friends see check-ins first. Family emergency notifications fire only when you opt in or escalate to Red SOS.
              </PlacardCard>
            </div>
          </div>
        </div>
      </section>

      {/* 4. Interactive Geographic Preview + Route Radar */}
      <section className="border-y border-[var(--border)] bg-[var(--surface-soft)] px-4 py-16 md:px-8 md:py-20">
        <div className="mx-auto max-w-7xl space-y-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <Badge tone="sage">OpenStreetMap + Condition Radar</Badge>
              <h2 className="mt-2 font-display text-3xl font-bold">Explore conditions, never fear-mongering scores</h2>
              <p className="mt-1 max-w-2xl text-sm text-[var(--text-secondary)]">
                {copy.disclaimers}
              </p>
            </div>
            <Link to="/dashboard/explore">
              <Button variant="plum" size="md">
                Open Full Explorer
              </Button>
            </Link>
          </div>

          <div className="grid gap-6 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <PuneSafetyMap heightClass="h-[380px]" />
            </div>
            <div className="lg:col-span-5 space-y-6">
              <RouteComparisonRadar />
            </div>
          </div>
        </div>
      </section>

      {/* 5. Trusted Circle, Emergency Independence & Device Continuity */}
      <section className="mx-auto max-w-7xl px-4 py-16 md:px-8 md:py-20 space-y-12">
        <div className="grid gap-8 lg:grid-cols-12 items-center">
          <div className="lg:col-span-6">
            <TrustedCircleIllustration />
          </div>
          <div className="lg:col-span-6 space-y-5">
            <Badge tone="emergency">Deterministic Emergency Architecture</Badge>
            <h2 className="font-display text-3xl font-bold">
              Two clear actions: discreet Yellow Ping and urgent Red SOS.
            </h2>
            <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
              Emergency escalation uses deterministic server rules and explicit consent—never Gemini AI. Direct <strong>112</strong> and <strong>181</strong> dialing remains accessible even when offline.
            </p>
            <div className="grid gap-3 sm:grid-cols-2">
              <Card tone="soft" className="p-4 border-[#C47F2B]/35">
                <p className="font-display font-bold text-[#8E5713] dark:text-[#F1BC78]">Yellow Ping</p>
                <p className="mt-1 text-xs text-[var(--text-muted)]">
                  Discreet nudge to trusted friends when a lane feels off or a check-in slips.
                </p>
              </Card>
              <Card tone="soft" className="p-4 border-[#A93749]/35">
                <p className="font-display font-bold text-[#A93749] dark:text-[#F29BA8]">Red SOS</p>
                <p className="mt-1 text-xs text-[var(--text-muted)]">
                  Urgent circle escalation plus one-tap access to 112 Police &amp; 181 Mahila Helpline.
                </p>
              </Card>
            </div>
          </div>
        </div>

        {/* Device Continuity Animation + Gemini/ElevenLabs Demo */}
        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Activity className="h-5 w-5 text-[#528573]" />
                <h3 className="font-display text-xl font-bold">Device Continuity Pulse</h3>
              </div>
              <Badge tone="sage">Honest runtime</Badge>
            </div>
            <p className="mt-2 text-sm text-[var(--text-muted)]">
              Handles planned battery shutdowns and metro tunnels gracefully without claiming impossible hardware tracking if a phone is destroyed.
            </p>
            <div className="mt-5 space-y-3">
              {continuityStates.map((st, idx) => (
                <div
                  key={st.label}
                  className={`rounded-2xl border p-3.5 transition ${
                    heartbeatStep === idx
                      ? 'border-[var(--primary)] bg-[var(--surface-elevated)]'
                      : 'border-[var(--border)] bg-[var(--surface-soft)] opacity-75'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold">{st.label}</span>
                    <Badge tone={st.tone}>{heartbeatStep === idx ? 'Active step' : 'Standby'}</Badge>
                  </div>
                  <p className="mt-1 text-xs text-[var(--text-muted)]">{st.detail}</p>
                </div>
              ))}
            </div>
          </Card>

          <Card>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-[var(--primary)]" />
                <h3 className="font-display text-xl font-bold">Multilingual Gemini &amp; Voice</h3>
              </div>
              <div className="flex gap-1.5">
                {(['en', 'mr', 'hi'] as const).map((lang) => (
                  <Button
                    key={lang}
                    size="sm"
                    variant={geminiLocale === lang ? 'primary' : 'outline'}
                    onClick={() => setGeminiLocale(lang)}
                  >
                    {lang.toUpperCase()}
                  </Button>
                ))}
              </div>
            </div>
            <p className="mt-2 text-sm text-[var(--text-muted)]">
              Drafts structured civic reports from Marathi, Hindi, or English notes while explicitly preserving uncertainty.
            </p>
            <div className="mt-4 rounded-2xl border border-[var(--border)] bg-[var(--surface-soft)] p-4 space-y-2.5 text-xs">
              <p className="font-semibold text-[var(--text-muted)]">Commuter Input ({geminiLocale.toUpperCase()}):</p>
              <p className="text-sm font-medium text-[var(--text)]">{geminiPreview.input}</p>
              <div className="border-t border-[var(--border)] pt-2.5 grid grid-cols-2 gap-2">
                <div>
                  <span className="text-[var(--text-muted)]">Validated category:</span>
                  <div className="font-mono font-bold text-[var(--primary)]">{geminiPreview.category}</div>
                </div>
                <div>
                  <span className="text-[var(--text-muted)]">Preserved unknowns:</span>
                  <div className="font-medium">{geminiPreview.unknowns}</div>
                </div>
              </div>
            </div>
            <div className="mt-3 flex items-center gap-2 rounded-xl bg-[var(--surface-elevated)] px-3 py-2 text-xs text-[var(--text-secondary)]">
              <Mic className="h-4 w-4 text-[var(--primary)] shrink-0" />
              <span>
                <strong>Voice honesty note:</strong> Browser speech recognition works locally; ElevenLabs synthesis remains clearly labelled simulated/planned until live credentials are provisioned.
              </span>
            </div>
          </Card>
        </div>
      </section>

      {/* 6. Civic Accountability, Impact Charts & Institutional SaaS */}
      <section className="border-y border-[var(--border)] bg-[var(--surface-soft)] px-4 py-16 md:px-8 md:py-20">
        <div className="mx-auto max-w-7xl space-y-10">
          <div className="grid gap-6 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <CaseLifecycleFunnel />
            </div>
            <div className="lg:col-span-7">
              <CivicActivityAreaChart />
            </div>
          </div>

          <Card tone="plum" className="p-8">
            <div className="grid gap-8 md:grid-cols-12 items-center">
              <div className="md:col-span-8 space-y-3">
                <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-[#E9B8C4]">
                  <Building2 className="h-3.5 w-3.5" />
                  <span>Institutional Civic Portal</span>
                </div>
                <h2 className="font-display text-2xl font-bold md:text-3xl text-[#F8F3EF]">
                  Built for municipal engineering teams &amp; campus stewards—without compromising rider privacy.
                </h2>
                <p className="text-sm text-[#DBC3DF]">
                  Ward officers receive aggregated hotspot counts, SLA case funnels, and independent closure evidence. Personal journeys, contacts, and private vault notes remain permanently inaccessible.
                </p>
              </div>
              <div className="md:col-span-4 flex flex-wrap md:justify-end gap-3">
                <Link to="/institution/dashboard">
                  <Button variant="primary" size="lg">
                    Open Institutional Portal
                  </Button>
                </Link>
              </div>
            </div>
          </Card>
        </div>
      </section>

      {/* 7. Interactive Development Roadmap & Mobile Install QR */}
      <section className="mx-auto max-w-7xl px-4 py-16 md:px-8 md:py-20 space-y-12">
        <div>
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <Badge tone="lavender">Transparent Roadmap</Badge>
              <h2 className="mt-2 font-display text-3xl font-bold">Implemented, active pilot &amp; approval-gated scope</h2>
            </div>
            <Link to="/roadmap">
              <Button variant="outline" size="sm">
                Full Roadmap View
              </Button>
            </Link>
          </div>
          <div className="mt-6 grid gap-5 md:grid-cols-3">
            {ROADMAP_PHASES.map((phase) => (
              <Card key={phase.phase}>
                <Badge tone={phase.tone}>{phase.status}</Badge>
                <h3 className="mt-3 font-display text-lg font-bold">{phase.phase}</h3>
                <ul className="mt-3 space-y-2 text-sm text-[var(--text-secondary)]">
                  {phase.items.map((item) => (
                    <li key={item} className="flex items-start gap-2">
                      <Compass className="mt-1 h-3.5 w-3.5 shrink-0 text-[var(--primary)]" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </Card>
            ))}
          </div>
        </div>

        {/* Mobile App Preview + Install QR */}
        <Card className="p-6 md:p-8">
          <div className="grid gap-8 md:grid-cols-12 items-center">
            <div className="md:col-span-8 space-y-3">
              <Badge tone="magenta">Responsive Web &amp; Mobile Workspace</Badge>
              <h3 className="font-display text-2xl font-bold">Take Nirbhaya onto the Pune Metro</h3>
              <p className="text-sm text-[var(--text-secondary)]">
                Bottom thumb-bar navigation, persistent Yellow Ping &amp; Red SOS controls, and offline-honest status banners adapt seamlessly down to 320px viewports.
              </p>
              <div className="flex flex-wrap gap-3 pt-2">
                <Link to="/dashboard">
                  <Button variant="plum" size="md">
                    Launch Consumer App
                  </Button>
                </Link>
                <Link to="/evaluation">
                  <Button variant="outline" size="md">
                    Inspect Test Evidence
                  </Button>
                </Link>
              </div>
            </div>
            <div className="md:col-span-4 flex flex-col items-center justify-center rounded-3xl border border-[var(--border)] bg-[var(--surface-soft)] p-5 text-center">
              <div className="rounded-2xl bg-white p-3 shadow-xs">
                <QRCodeSVG value={shareOrigin} size={120} fgColor="#241B37" bgColor="#FFFFFF" />
              </div>
              <p className="mt-3 text-xs font-semibold text-[var(--text)]">Scan to open on phone</p>
              <p className="text-[11px] text-[var(--text-muted)] break-all">{shareOrigin}</p>
            </div>
          </div>
        </Card>
      </section>
    </PublicLayout>
  );
}

import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, RefreshCw, ShieldAlert } from 'lucide-react';
import { PublicLayout } from '@/layouts/PublicLayout';
import { Badge, Button, Card, Input, Select, StatusNotice, Textarea } from '@/components/ui/Primitives';
import { nirbhayaApi } from '@/services/api';

export function DemoSandboxPage() {
  const qc = useQueryClient();
  const [description, setDescription] = useState('A cracked footpath slab is uneven near Shivajinagar station.');
  const [locale, setLocale] = useState<'en' | 'mr' | 'hi'>('en');
  const [segment, setSegment] = useState<'station_approach' | 'market_lane' | 'riverside_link'>('station_approach');
  const [noteText, setNoteText] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);

  const { data: state, isLoading } = useQuery({
    queryKey: ['prototype-state'],
    queryFn: () => nirbhayaApi.prototypeState(),
  });

  const handleActorChange = async (actor: string) => {
    await nirbhayaApi.prototypeActor(actor);
    qc.invalidateQueries({ queryKey: ['prototype-state'] });
    setFeedback(`Switched synthetic account to ${actor}.`);
  };

  return (
    <PublicLayout>
      <div className="mx-auto max-w-6xl px-4 py-12 md:px-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6">
          <div>
            <Badge tone="magenta">Dedicated Sandbox Environment (/demo)</Badge>
            <h1 className="mt-2 font-display text-3xl font-extrabold">Pune Mobility Civic Sandbox</h1>
            <p className="mt-1 text-sm text-[var(--text-muted)]">
              Synthetic accounts &amp; reset workspace controls live cleanly here—isolated from the consumer and institutional products.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Select
              aria-label="Synthetic account"
              value={state?.actor ?? 'resident'}
              onChange={(e) => handleActorChange(e.target.value)}
              className="w-60"
            >
              {Object.entries(state?.actors ?? { resident: 'Aarohi · commuter' }).map(([key, label]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
            </Select>
            <Button
              variant="outline"
              size="sm"
              onClick={async () => {
                await nirbhayaApi.prototypeReset();
                qc.invalidateQueries({ queryKey: ['prototype-state'] });
                setFeedback('Sandbox workspace reset to clean resident state.');
              }}
            >
              <RefreshCw className="h-3.5 w-3.5" /> Reset workspace
            </Button>
            <a href="/prototype" className="text-xs font-semibold text-[var(--primary)] underline">
              Classic HTML view (/prototype)
            </a>
          </div>
        </div>

        {feedback && <StatusNotice tone="sage">{feedback}</StatusNotice>}

        {isLoading ? (
          <Card><p className="text-sm text-[var(--text-muted)]">Opening isolated sandbox workspace…</p></Card>
        ) : (
          <div className="grid gap-6 lg:grid-cols-12">
            <Card className="lg:col-span-5 space-y-4">
              <h2 className="font-display text-lg font-bold">Submit Synthetic Civic Report</h2>
              <div className="grid grid-cols-2 gap-2">
                <Select value={locale} onChange={(e) => setLocale(e.target.value as typeof locale)}>
                  <option value="en">English</option>
                  <option value="mr">मराठी</option>
                  <option value="hi">हिन्दी</option>
                </Select>
                <Select value={segment} onChange={(e) => setSegment(e.target.value as typeof segment)}>
                  <option value="station_approach">Station approach</option>
                  <option value="market_lane">Market lane</option>
                  <option value="riverside_link">Riverside link</option>
                </Select>
              </div>
              <Textarea rows={3} value={description} onChange={(e) => setDescription(e.target.value)} />
              <Button
                disabled={state?.actor !== 'resident'}
                onClick={async () => {
                  try {
                    await nirbhayaApi.prototypeSubmitReport({
                      requestId: crypto.randomUUID(),
                      locale,
                      segment,
                      category: 'broken_footpath',
                      summary: description.trim(),
                      observation: 'Uneven slab observed in sandbox.',
                      unknowns: [],
                      retentionHours: 1,
                    });
                    qc.invalidateQueries({ queryKey: ['prototype-state'] });
                    setFeedback('Report submitted. Switch synthetic account to West ward reviewer to approve.');
                  } catch (err) {
                    setFeedback(err instanceof Error ? err.message : 'Switch to resident account to submit.');
                  }
                }}
              >
                Submit to Sandbox Queue
              </Button>

              <div className="border-t border-[var(--border)] pt-4 space-y-2">
                <h3 className="font-display text-sm font-bold">Simulated Journey Consent</h3>
                <div className="flex flex-wrap gap-2">
                  <Button
                    size="sm"
                    variant="plum"
                    onClick={async () => {
                      await nirbhayaApi.prototypeStartJourney({ shareWithFriend: true, shareRedWithParent: true });
                      qc.invalidateQueries({ queryKey: ['prototype-state'] });
                      setFeedback('Simulated sandbox journey started.');
                    }}
                  >
                    Start Journey
                  </Button>
                  <Button
                    size="sm"
                    variant="amber"
                    onClick={async () => {
                      await nirbhayaApi.prototypeJourneyAction('yellow', crypto.randomUUID());
                      qc.invalidateQueries({ queryKey: ['prototype-state'] });
                      setFeedback('Simulated Yellow Ping recorded.');
                    }}
                  >
                    Yellow Ping
                  </Button>
                  <Button
                    size="sm"
                    variant="emergency"
                    onClick={async () => {
                      await nirbhayaApi.prototypeJourneyAction('red', crypto.randomUUID());
                      qc.invalidateQueries({ queryKey: ['prototype-state'] });
                      setFeedback('Simulated Red SOS recorded.');
                    }}
                  >
                    <ShieldAlert className="h-3.5 w-3.5" /> Red SOS
                  </Button>
                </div>
                {state?.journey && (
                  <p className="text-xs text-[var(--text-muted)]">
                    Journey: <strong>{state.journey.status}</strong> · Alerts: {state.journey.alerts.length}
                  </p>
                )}
              </div>
            </Card>

            <Card className="lg:col-span-7 space-y-4">
              <h2 className="font-display text-lg font-bold">Sandbox Reports ({state?.reports.length ?? 0})</h2>
              {(state?.reports ?? []).length === 0 ? (
                <p className="text-sm text-[var(--text-muted)]">No sandbox reports yet. Submit one on the left.</p>
              ) : (
                state?.reports.map((rep) => (
                  <div key={rep.id} className="rounded-2xl border border-[var(--border)] p-4 space-y-2">
                    <div className="flex justify-between">
                      <Badge tone="lavender">{rep.status}</Badge>
                      <span className="text-xs text-[var(--text-muted)]">{rep.segment}</span>
                    </div>
                    <p className="font-semibold text-sm">{rep.summary}</p>
                    <div className="flex flex-wrap gap-2">
                      {rep.actions.map((act) => (
                        <Button
                          key={act.action}
                          size="sm"
                          variant="outline"
                          onClick={async () => {
                            await nirbhayaApi.prototypeReportAction(rep.id, {
                              action: act.action,
                              ...(act.noteRequired ? { note: noteText || 'Verified inspection completed in sandbox.' } : {}),
                            });
                            qc.invalidateQueries({ queryKey: ['prototype-state'] });
                          }}
                        >
                          {act.action.replace(/_/g, ' ')}
                        </Button>
                      ))}
                    </div>
                  </div>
                ))
              )}
              <Input
                value={noteText}
                onChange={(e) => setNoteText(e.target.value)}
                placeholder="Optional officer/reviewer evidence note (min 8 chars)"
              />
            </Card>
          </div>
        )}
      </div>
    </PublicLayout>
  );
}

export function EvaluationPortalPage() {
  const { data: sys } = useQuery({
    queryKey: ['system-status'],
    queryFn: () => nirbhayaApi.getSystemStatus(),
  });
  const { data: featuresData } = useQuery({
    queryKey: ['features-json'],
    queryFn: () => nirbhayaApi.getPrototypeFeatures(),
  });
  const { data: evalData } = useQuery({
    queryKey: ['eval-json'],
    queryFn: () => nirbhayaApi.getPrototypeEvaluation(),
  });

  return (
    <PublicLayout>
      <div className="mx-auto max-w-6xl px-4 py-12 md:px-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <Badge tone="sage">Verification &amp; System Diagnostics</Badge>
            <h1 className="mt-1 font-display text-3xl font-extrabold">Evaluation, Features &amp; Live Connectivity</h1>
          </div>
          <a href="/evaluation" className="text-xs font-semibold text-[var(--primary)] underline">
            OpenAPI &amp; static evaluation assets
          </a>
        </div>

        <Card>
          <h2 className="font-display text-lg font-bold">Live Runtime Connectivity</h2>
          <div className="mt-3 grid gap-3 sm:grid-cols-4 text-sm">
            <div className="rounded-2xl bg-[var(--surface-soft)] p-3 border border-[var(--border)]">
              <p className="text-xs text-[var(--text-muted)]">Express API</p>
              <p className="font-bold">{sys?.api ?? 'checking…'}</p>
            </div>
            <div className="rounded-2xl bg-[var(--surface-soft)] p-3 border border-[var(--border)]">
              <p className="text-xs text-[var(--text-muted)]">Database ({sys?.databaseMode ?? '—'})</p>
              <p className="font-bold">{sys?.database ?? 'checking…'}</p>
            </div>
            <div className="rounded-2xl bg-[var(--surface-soft)] p-3 border border-[var(--border)]">
              <p className="text-xs text-[var(--text-muted)]">Gemini Provider</p>
              <p className="font-bold">{sys?.geminiConfigured ? 'Configured' : 'Fallback / Unconfigured'}</p>
            </div>
            <div className="rounded-2xl bg-[var(--surface-soft)] p-3 border border-[var(--border)]">
              <p className="text-xs text-[var(--text-muted)]">Build Commit</p>
              <p className="font-mono font-bold">{sys?.buildCommit ?? '—'}</p>
            </div>
          </div>
        </Card>

        <Card>
          <h2 className="font-display text-lg font-bold">
            Canonical Feature Register ({featuresData?.features?.length ?? 0} capabilities)
          </h2>
          <div className="mt-4 grid gap-3 md:grid-cols-2">
            {(featuresData?.features ?? []).slice(0, 12).map((f) => (
              <div key={String(f.id)} className="rounded-2xl border border-[var(--border)] p-3.5 text-xs space-y-1">
                <div className="flex justify-between">
                  <strong className="font-mono">{String(f.id)}</strong>
                  <Badge tone={f.status === 'verified' ? 'sage' : 'lavender'}>{String(f.status)}</Badge>
                </div>
                <p className="font-semibold text-sm">{String(f.name)}</p>
                <p className="text-[var(--text-muted)]">{String(f.limitations)}</p>
              </div>
            ))}
          </div>
        </Card>

        <Card>
          <h2 className="font-display text-lg font-bold">Recorded Evidence Snapshot</h2>
          <pre className="mt-3 overflow-x-auto rounded-2xl bg-[var(--surface-soft)] p-4 text-xs">
            {JSON.stringify(evalData ?? {}, null, 2)}
          </pre>
        </Card>
      </div>
    </PublicLayout>
  );
}

export function RoadmapPage() {
  const milestones = [
    { q: 'Stage 1 · Verified Foundation', state: 'Done', items: ['Standalone prototype isolation', 'Firestore & Storage Security Rules', 'Playwright + Axe WCAG AA'] },
    { q: 'Stage 2 · Full Product Frontend', state: 'Active', items: ['React 19 + Vite SPA at /', 'Consumer & Institutional portals', 'Recharts + OpenStreetMap + OSRM'] },
    { q: 'Stage 3 · Governed Pilot Integrations', state: 'Approval Gated', items: ['Live ElevenLabs voice API', 'Approved municipal ward sync', 'Verified Aadhaar / institutional ID'] },
  ];
  return (
    <PublicLayout>
      <div className="mx-auto max-w-5xl px-4 py-14 md:px-8 space-y-6">
        <Badge tone="lavender">Product Roadmap</Badge>
        <h1 className="font-display text-4xl font-extrabold">Implementation &amp; Pilot Milestones</h1>
        <div className="space-y-4">
          {milestones.map((m) => (
            <Card key={m.q} className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-xl font-bold">{m.q}</h2>
                <Badge tone={m.state === 'Done' ? 'sage' : m.state === 'Active' ? 'magenta' : 'amber'}>{m.state}</Badge>
              </div>
              <ul className="space-y-1.5 text-sm text-[var(--text-secondary)]">
                {m.items.map((item) => (
                  <li key={item} className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-[#528573]" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </Card>
          ))}
        </div>
      </div>
    </PublicLayout>
  );
}

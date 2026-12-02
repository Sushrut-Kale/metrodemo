import { useQuery } from '@tanstack/react-query';
import { Activity, CheckCircle2 } from 'lucide-react';
import { InlineAction } from '@/components/ui/InteractionControls';
import { PublicLayout } from '@/layouts/PublicLayout';
import { Badge, Card, StatusNotice } from '@/components/ui/Primitives';
import { nirbhayaApi, resolveBackendUrl } from '@/services/api';

export function EvaluationPortalPage() {
  const { data: sys, isError: sysError, error: sysErr, refetch } = useQuery({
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
  const backendEvalUrl = resolveBackendUrl('/evaluation');

  return (
    <PublicLayout>
      <div className="mx-auto max-w-6xl px-4 py-12 md:px-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <Badge tone="sage">Verification &amp; System Diagnostics</Badge>
            <h1 className="mt-1 font-display text-3xl font-extrabold">Evaluation, Features &amp; Live Connectivity</h1>
          </div>
          {backendEvalUrl && (
            <a href={backendEvalUrl} target="_blank" rel="noreferrer" className="text-xs font-semibold text-[var(--primary)] underline">
              Backend evaluation page &amp; static artifacts
            </a>
          )}
        </div>

        {sysError && (
          <StatusNotice tone="amber">
            <strong>Backend Diagnostics Unavailable:</strong>{' '}
            {sysErr instanceof Error ? sysErr.message : 'Connect VITE_API_BASE_URL to fetch live backend connectivity and evidence artifacts.'}
          </StatusNotice>
        )}

        <InlineAction label="Live runtime connectivity" icon={<Activity size={18} aria-hidden="true" />} actionText="Run check" onAction={async () => {
          const { data } = await refetch({ throwOnError: true });
          return `API ${data?.api ?? 'unavailable'} · Database ${data?.database ?? 'unavailable'}`;
        }} />
        <Card>
          <h2 className="font-display text-lg font-bold">Runtime details</h2>
          <div className="mt-3 grid gap-3 sm:grid-cols-4 text-sm">
            <div className="rounded-2xl bg-[var(--surface-soft)] p-3 border border-[var(--border)]">
              <p className="text-xs text-[var(--text-muted)]">Express API</p>
              <p className="font-bold">{sys?.api ?? (sysError ? 'unavailable' : 'checking…')}</p>
            </div>
            <div className="rounded-2xl bg-[var(--surface-soft)] p-3 border border-[var(--border)]">
              <p className="text-xs text-[var(--text-muted)]">Database ({sys?.databaseMode ?? '—'})</p>
              <p className="font-bold">{sys?.database ?? (sysError ? 'unavailable' : 'checking…')}</p>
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
            {(featuresData?.features ?? []).map((f) => (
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

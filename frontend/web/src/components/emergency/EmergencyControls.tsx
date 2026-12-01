import React, { useState } from 'react';
import { AlertTriangle, Phone, ShieldAlert } from 'lucide-react';
import { Button, Modal, StatusNotice } from '@/components/ui/Primitives';
import { useAuth } from '@/stores/authStore';
import { isBackendConfigured, nirbhayaApi } from '@/services/api';

export function EmergencyControls({
  compact = false,
  sessionId,
  sandboxMode = false,
  onDispatched,
}: {
  compact?: boolean;
  sessionId?: string;
  sandboxMode?: boolean;
  onDispatched?: (msg: string) => void;
}) {
  const { firebaseUser } = useAuth();
  const [confirmKind, setConfirmKind] = useState<'yellow' | 'red' | null>(null);
  const [notes, setNotes] = useState('');
  const [busy, setBusy] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ tone: 'sage' | 'amber' | 'emergency'; text: string } | null>(null);

  const handleDispatch = async (severity: 'amber' | 'red') => {
    setBusy(true);
    setModalError(null);
    setFeedback(null);
    if (!isBackendConfigured) {
      const msg =
        'Backend emergency API is unavailable (VITE_API_BASE_URL is not configured). No signal was sent or persisted. Use Dial 112 or Dial 181 for immediate real-world assistance.';
      setModalError(msg);
      setFeedback({ tone: 'emergency', text: msg });
      setBusy(false);
      return;
    }
    try {
      if (sandboxMode || !firebaseUser) {
        // Explicit sandbox simulation path via /api/prototype/journey
        await nirbhayaApi.prototypeState();
        const result = await nirbhayaApi.prototypeJourneyAction(
          severity === 'amber' ? 'yellow' : 'red',
          crypto.randomUUID()
        ).catch(async () => {
          await nirbhayaApi.prototypeStartJourney({ shareWithFriend: true, shareRedWithParent: true });
          return nirbhayaApi.prototypeJourneyAction(severity === 'amber' ? 'yellow' : 'red', crypto.randomUUID());
        });
        const msg =
          severity === 'amber'
            ? `Sandbox Yellow Ping recorded (${result.journey?.alerts.length ?? 1} simulated alert). No external SMS or police dispatch occurred.`
            : `Sandbox Red SOS recorded (${result.journey?.alerts.length ?? 1} simulated alert). For real emergencies dial 112 or 181.`;
        setFeedback({ tone: severity === 'amber' ? 'amber' : 'emergency', text: msg });
        onDispatched?.(msg);
      } else {
        const alert = await nirbhayaApi.triggerSos({
          severity,
          triggerSource: 'manual_button',
          idempotencyKey: crypto.randomUUID(),
          ...(sessionId ? { sessionId } : {}),
          location: {
            latitude: 18.5246,
            longitude: 73.8415,
            accuracyMeters: 14,
            connectivity: navigator.onLine ? 'cellular' : 'offline',
          },
          ...(notes.trim() ? { notes: notes.trim() } : {}),
        });
        const msg =
          severity === 'amber'
            ? `Yellow Ping (${alert.id.slice(0, 8)}) logged for trusted friends via deterministic emergency service.`
            : `Red SOS (${alert.id.slice(0, 8)}) logged for verified emergency contacts. Direct call 112 / 181 available below.`;
        setFeedback({ tone: severity === 'amber' ? 'amber' : 'emergency', text: msg });
        onDispatched?.(msg);
      }
      setConfirmKind(null);
      setModalError(null);
      setNotes('');
    } catch (err) {
      const errMsg = err instanceof Error ? err.message : 'Unable to record emergency signal. Call 112 or 181 directly.';
      setModalError(errMsg);
      setFeedback({
        tone: 'emergency',
        text: errMsg,
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <div className={compact ? 'flex items-center gap-2' : 'flex flex-wrap items-center gap-2.5'}>
        <Button
          variant="amber"
          size={compact ? 'sm' : 'md'}
          onClick={() => setConfirmKind('yellow')}
          aria-label="Yellow Ping discreet trusted-contact alert"
        >
          <AlertTriangle className="h-4 w-4" />
          <span>Yellow Ping</span>
        </Button>
        <Button
          variant="emergency"
          size={compact ? 'sm' : 'md'}
          onClick={() => setConfirmKind('red')}
          aria-label="Red SOS urgent emergency assistance"
        >
          <ShieldAlert className="h-4 w-4" />
          <span>Red SOS</span>
        </Button>
        {!compact && (
          <>
            <a
              href="tel:112"
              className="inline-flex h-11 items-center gap-1.5 rounded-full border border-[var(--border-strong)] px-4 text-sm font-semibold text-[var(--text)] hover:bg-[var(--surface-elevated)]"
            >
              <Phone className="h-3.5 w-3.5 text-[var(--emergency)]" />
              112
            </a>
            <a
              href="tel:181"
              className="inline-flex h-11 items-center gap-1.5 rounded-full border border-[var(--border-strong)] px-4 text-sm font-semibold text-[var(--text)] hover:bg-[var(--surface-elevated)]"
            >
              <Phone className="h-3.5 w-3.5 text-[var(--primary)]" />
              181
            </a>
          </>
        )}
      </div>

      {feedback && (
        <div className="mt-3">
          <StatusNotice tone={feedback.tone}>{feedback.text}</StatusNotice>
        </div>
      )}

      <Modal
        open={confirmKind !== null}
        onOpenChange={(open) => {
          if (!open) {
            setConfirmKind(null);
            setModalError(null);
          }
        }}
        title={confirmKind === 'yellow' ? 'Confirm Yellow Ping' : 'Confirm Red SOS'}
        description={
          confirmKind === 'yellow'
            ? 'Sends a discreet check-in request to your selected trusted friends only. Never depends on Gemini AI.'
            : 'Triggers urgent assistance escalation to your verified emergency contacts in the configured backend or local sandbox.'
        }
      >
        <div className="space-y-4">
          {!isBackendConfigured && (
            <StatusNotice tone="emergency">
              <strong>Backend Disconnected:</strong> No backend API (<code>VITE_API_BASE_URL</code>) is connected to this frontend deployment. Emergency dispatch cannot be persisted; use <strong>Dial 112</strong> or <strong>Dial 181</strong> directly.
            </StatusNotice>
          )}
          {modalError && <StatusNotice tone="emergency">{modalError}</StatusNotice>}
          <StatusNotice tone={confirmKind === 'yellow' ? 'amber' : 'emergency'}>
            <strong>{firebaseUser && !sandboxMode ? 'Backend Emulator / Auth Session:' : 'Sandbox Simulation Mode:'}</strong>{' '}
            {firebaseUser && !sandboxMode
              ? 'Recorded deterministically via /api/v1/sos. Carrier/SMS gateways remain in mock mode unless approved.'
              : 'Recorded inside your isolated /api/prototype workspace. No real SMS or police dispatch is sent.'}
          </StatusNotice>
          <div>
            <label htmlFor="sos-notes" className="block text-xs font-semibold text-[var(--text-secondary)]">
              Optional context note for recipients
            </label>
            <textarea
              id="sos-notes"
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g., Walking toward Shivajinagar Metro gate 2"
              className="mt-1.5 w-full rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] px-3.5 py-2.5 text-sm text-[var(--text)]"
            />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border)] pt-4">
            <div className="flex gap-2">
              <a
                href="tel:112"
                className="inline-flex items-center gap-1.5 rounded-full border border-[#A93749]/40 px-3.5 py-2 text-xs font-semibold text-[#A93749] dark:text-[#F29BA8]"
              >
                <Phone className="h-3.5 w-3.5" /> Dial 112
              </a>
              <a
                href="tel:181"
                className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-strong)] px-3.5 py-2 text-xs font-semibold text-[var(--text)]"
              >
                <Phone className="h-3.5 w-3.5" /> Dial 181
              </a>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={() => setConfirmKind(null)}>
                Cancel
              </Button>
              <Button
                variant={confirmKind === 'yellow' ? 'amber' : 'emergency'}
                size="sm"
                disabled={busy}
                onClick={() => handleDispatch(confirmKind === 'yellow' ? 'amber' : 'red')}
              >
                {busy ? 'Sending…' : confirmKind === 'yellow' ? 'Send Yellow Ping' : 'Confirm Red SOS'}
              </Button>
            </div>
          </div>
        </div>
      </Modal>
    </>
  );
}

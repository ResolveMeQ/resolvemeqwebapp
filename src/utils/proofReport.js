/**
 * Split a proof report into outcomes that add up to `received`, so they can
 * be drawn as one bar. Mirrors tickets/proof_metrics.py on the backend:
 * ai_closed = stayed_closed + reopened, and confirmed + silence ≤ stayed_closed.
 */
const n = (value) => {
  const num = Number(value);
  return Number.isFinite(num) && num > 0 ? num : 0;
};

export function proofBreakdown(report) {
  const received = n(report?.received);
  const confirmed = n(report?.ai_closed_and_confirmed);
  const silence = n(report?.ai_closed_auto_confirmed_by_silence);
  const stayed = Math.max(n(report?.ai_closed_stayed_closed), confirmed + silence);
  const reopened = n(report?.ai_closed_then_reopened);
  const aiClosed = Math.max(n(report?.ai_closed), stayed + reopened);
  const total = Math.max(received, aiClosed);

  const segments = [
    { id: 'confirmed', label: 'Confirmed by the requester', count: confirmed, tone: 'bg-emerald-500' },
    { id: 'silence', label: 'Closed after no reply', count: silence, tone: 'bg-amber-500' },
    { id: 'awaiting', label: 'Closed, waiting for a reply', count: stayed - confirmed - silence, tone: 'bg-cobalt/50' },
    { id: 'reopened', label: 'Reopened after the AI closed it', count: reopened, tone: 'bg-red-500' },
    { id: 'not_ai', label: 'Not closed by the AI', count: total - aiClosed, tone: 'bg-ink/15' },
  ].map((s) => ({ ...s, percent: total ? (100 * s.count) / total : 0 }));

  return { total, aiClosed, stayed, segments };
}

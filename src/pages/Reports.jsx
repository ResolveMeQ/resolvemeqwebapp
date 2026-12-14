import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { AlertTriangle, Download, RefreshCw, ShieldCheck } from 'lucide-react';
import Button from '../components/ui/Button';
import { api } from '../services/api';
import { createWorkspaceGate, isAbortError } from '../utils/workspaceRequest';
import { proofBreakdown } from '../utils/proofReport';
import { cn } from '../utils/cn';

const SOURCE_OPTIONS = [
  { value: '', label: 'All sources' },
  { value: 'web', label: 'Web' },
  { value: 'slack', label: 'Slack' },
  { value: 'teams', label: 'Teams' },
  { value: 'email', label: 'Email' },
  { value: 'api', label: 'API' },
  { value: 'chat', label: 'Chat' },
  { value: 'other', label: 'Other' },
];

function defaultDateFrom() {
  const d = new Date();
  d.setDate(d.getDate() - 30);
  return d.toISOString().slice(0, 10);
}

function defaultDateTo() {
  return new Date().toISOString().slice(0, 10);
}

function formatSeconds(seconds) {
  if (seconds == null || Number.isNaN(Number(seconds))) return 'N/A';
  const s = Number(seconds);
  if (s < 60) return `${Math.round(s)}s`;
  if (s < 3600) return `${(s / 60).toFixed(1)} min`;
  if (s < 86400) return `${(s / 3600).toFixed(1)} h`;
  return `${(s / 86400).toFixed(1)} d`;
}

const Reports = ({ activeTeamId }) => {
  const gateRef = useRef(null);
  if (!gateRef.current) gateRef.current = createWorkspaceGate();
  const [from, setFrom] = useState(defaultDateFrom);
  const [to, setTo] = useState(defaultDateTo);
  const [source, setSource] = useState('');
  const [category, setCategory] = useState('');
  const [categories, setCategories] = useState([]);
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState(null);
  const [clients, setClients] = useState([]);
  const [reportTeamId, setReportTeamId] = useState('');
  const [trackedWorkspace, setTrackedWorkspace] = useState(activeTeamId);
  if (trackedWorkspace !== activeTeamId) {
    setTrackedWorkspace(activeTeamId);
    setReportTeamId('');
  }

  useEffect(() => {
    api.tickets
      .getCategories()
      .then((data) => {
        const list = Array.isArray(data) ? data : data?.categories || data?.results || [];
        setCategories(
          list
            .map((c) => (typeof c === 'string' ? { value: c, label: c } : { value: c.value, label: c.label || c.value }))
            .filter((c) => c.value)
        );
      })
      .catch(() => setCategories([]));
  }, []);

  const teamForReport = reportTeamId || activeTeamId || undefined;

  const filters = {
    from: from || undefined,
    to: to || undefined,
    source: source || undefined,
    category: category || undefined,
    team_id: teamForReport,
  };

  const loadReport = async () => {
    const req = gateRef.current.begin(teamForReport || null);
    setLoading(true);
    setError(null);
    if (req.teamChanged) setReport(null);
    try {
      const data = await api.analytics.getProofReport(filters, { signal: req.signal });
      if (!req.isCurrent()) return;
      setReport(data);
    } catch (err) {
      if (isAbortError(err) || !req.isCurrent()) return;
      console.error('Error loading proof report:', err);
      setError(err?.message || 'Failed to load proof report');
      setReport(null);
    } finally {
      if (req.isCurrent()) setLoading(false);
    }
  };

  useEffect(() => {
    loadReport();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- refetch when workspace or filters change
  }, [activeTeamId, reportTeamId, from, to, source, category]);

  useEffect(() => {
    let cancelled = false;
    if (!activeTeamId) {
      setClients([]);
      return undefined;
    }
    (async () => {
      try {
        const status = await api.msp.status();
        if (cancelled) return;
        if (!status?.enabled || String(status?.hub?.id) !== String(activeTeamId)) {
          setClients([]);
          return;
        }
        const dash = await api.msp.dashboard(activeTeamId);
        if (cancelled) return;
        setClients(Array.isArray(dash?.clients) ? dash.clients : []);
      } catch {
        if (!cancelled) setClients([]);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [activeTeamId]);

  const handleExport = async () => {
    setExporting(true);
    try {
      await api.analytics.exportProofReport(filters);
    } catch (err) {
      setError(err?.message || 'CSV export failed');
    } finally {
      setExporting(false);
    }
  };

  const strictRate = report?.strict_ai_closed_and_stayed_closed_rate_percent;
  const ledgerStart = report?.ledger_start_at
    ? new Date(report.ledger_start_at).toLocaleString()
    : null;

  const breakdown = proofBreakdown(report);
  const fieldClass = 'input-enterprise !min-h-0 h-9 py-0 text-[13px]';
  const labelClass = 'block text-[12px] font-medium text-muted';

  return (
    <div className="space-y-6">
      <section className="panel flex flex-wrap items-end gap-3 p-4">
        {clients.length > 0 && (
          <label className={labelClass}>
            Report for
            <select value={reportTeamId} onChange={(e) => setReportTeamId(e.target.value)} className={cn(fieldClass, 'mt-1.5 min-w-[10rem]')}>
              <option value="">This workspace</option>
              {clients.map((client) => (
                <option key={client.id} value={client.id}>{client.name}</option>
              ))}
            </select>
          </label>
        )}
        <label className={labelClass}>
          From
          <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className={cn(fieldClass, 'mt-1.5')} />
        </label>
        <label className={labelClass}>
          To
          <input type="date" value={to} onChange={(e) => setTo(e.target.value)} className={cn(fieldClass, 'mt-1.5')} />
        </label>
        <label className={labelClass}>
          Source
          <select value={source} onChange={(e) => setSource(e.target.value)} className={cn(fieldClass, 'mt-1.5 min-w-[8rem]')}>
            {SOURCE_OPTIONS.map((o) => (
              <option key={o.value || 'all'} value={o.value}>{o.label}</option>
            ))}
          </select>
        </label>
        <label className={labelClass}>
          Category
          <select value={category} onChange={(e) => setCategory(e.target.value)} className={cn(fieldClass, 'mt-1.5 min-w-[8rem]')}>
            <option value="">All categories</option>
            {categories.map((c) => (
              <option key={c.value} value={c.value}>{c.label}</option>
            ))}
          </select>
        </label>
        <div className="ml-auto flex items-center gap-2">
          <Button variant="ghost" size="sm" className="gap-1.5" onClick={loadReport} loading={loading}>
            <RefreshCw className="h-4 w-4" />
            Refresh
          </Button>
          <Button variant="secondary" size="sm" className="gap-1.5" onClick={handleExport} loading={exporting} disabled={loading}>
            <Download className="h-4 w-4" />
            Export CSV
          </Button>
        </div>
      </section>

      {error && (
        <div className="flex flex-wrap items-center gap-3 rounded-xl border border-red-500/25 bg-red-500/[0.06] px-4 py-3" role="alert">
          <AlertTriangle className="h-4 w-4 shrink-0 text-red-600" />
          <p className="flex-1 text-sm text-ink">{error}</p>
          <Button variant="secondary" size="sm" onClick={loadReport}>Retry</Button>
        </div>
      )}

      {loading && !report ? (
        <div className="space-y-4">
          <div className="panel h-56 animate-pulse" />
          <div className="panel h-28 animate-pulse" />
        </div>
      ) : report ? (
        <>
          <motion.section
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className="panel grid overflow-hidden lg:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)]"
          >
            <div className="flex flex-col justify-between gap-6 border-b border-line p-6 lg:border-b-0 lg:border-r">
              <div>
                <p className="type-eyebrow flex items-center gap-2">
                  <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                  AI closed and stayed closed
                </p>
                <p className="type-metric mt-4 text-[3.5rem] leading-none">
                  {strictRate != null ? `${Number(strictRate).toFixed(1)}%` : '—'}
                </p>
                <p className="mt-3 text-sm text-muted">
                  <span className="font-medium text-ink">{report.ai_closed_stayed_closed ?? 0}</span> of{' '}
                  <span className="font-medium text-ink">{report.received ?? 0}</span> requests received in this period.
                </p>
              </div>
              <p className="font-mono text-[11px] text-muted">
                {ledgerStart ? `Ledger since ${ledgerStart}` : 'No ledger events yet'}
              </p>
            </div>

            <div className="p-6">
              <p className="type-eyebrow">Where every request ended up</p>
              <div
                className="mt-4 flex h-3 overflow-hidden rounded-full bg-ink/[0.06]"
                role="img"
                aria-label={breakdown.segments.map((seg) => `${seg.label}: ${seg.count}`).join(', ')}
              >
                {breakdown.segments.map((seg) =>
                  seg.count > 0 ? (
                    <span key={seg.id} className={cn('h-full', seg.tone)} style={{ width: `${seg.percent}%` }} />
                  ) : null
                )}
              </div>
              <ul className="mt-5 divide-y divide-line">
                {breakdown.segments.map((seg) => (
                  <li key={seg.id} className="flex items-center gap-3 py-2 text-sm">
                    <span aria-hidden className={cn('dot', seg.tone)} />
                    <span className="flex-1 text-ink">{seg.label}</span>
                    <span className="w-12 text-right font-mono text-[12px] tabular-nums text-ink">{seg.count}</span>
                    <span className="w-14 text-right font-mono text-[11px] tabular-nums text-muted">
                      {breakdown.total ? `${seg.percent.toFixed(1)}%` : '—'}
                    </span>
                  </li>
                ))}
              </ul>
              <p className="mt-4 text-[13px] text-muted">
                Silence closes a request after the verification window. It is counted on its own, never as a confirmation.
              </p>
            </div>
          </motion.section>

          <section className="panel grid grid-cols-2 overflow-hidden lg:grid-cols-4">
            {[
              {
                label: 'Received',
                value: report.received ?? 0,
                note: `${report.escalated ?? 0} escalated · ${report.human_closed ?? 0} closed by a person`,
              },
              {
                label: 'Closed by the AI',
                value: report.ai_closed ?? 0,
                note: `${report.ai_closed_then_reopened ?? 0} reopened afterwards`,
              },
              { label: 'Median time to first AI reply', value: formatSeconds(report.median_seconds_to_first_ai), note: 'From request to first AI action' },
              { label: 'Median time to first close', value: formatSeconds(report.median_seconds_to_resolution), note: 'By the AI or a person' },
            ].map((m, i) => (
              <div
                key={m.label}
                className={cn(
                  'px-5 py-4',
                  i % 2 === 1 && 'border-l border-line',
                  i > 1 && 'border-t border-line lg:border-t-0',
                  i === 2 && 'lg:border-l'
                )}
              >
                <p className="text-[13px] text-muted">{m.label}</p>
                <p className="type-metric mt-2 text-[1.75rem] leading-none">{m.value}</p>
                <p className="mt-2 font-mono text-[11px] text-muted">{m.note}</p>
              </div>
            ))}
          </section>

          {!ledgerStart && (
            <p className="text-[13px] text-muted">
              Metrics fill in as requests are closed, escalated or reopened. Requests closed before the ledger existed have no history.
            </p>
          )}
          <p className="text-[12px] text-muted/80">
            {report.no_ledger_data ?? 0} requests in this period have no ledger events. Legacy deflection lives under Analytics and is not a proof metric.
          </p>
        </>
      ) : null}
    </div>
  );
};

export default Reports;

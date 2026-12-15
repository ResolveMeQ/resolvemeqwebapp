import React, { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { Activity, AlertTriangle, BarChart3, Clock, Download, RefreshCw } from 'lucide-react';
import Button from '../components/ui/Button';
import ResolutionAnalytics from '../components/ResolutionAnalytics';
import { api } from '../services/api';
import { createWorkspaceGate, isAbortError } from '../utils/workspaceRequest';
import { AnalyticsPageSkeleton } from '../components/ui/Skeleton';
import { cn } from '../utils/cn';

/**
 * Analytics page with clean data visualization
 */
const Analytics = ({ activeTeamId }) => {
  const gateRef = useRef(null);
  if (!gateRef.current) gateRef.current = createWorkspaceGate();
  const [loading, setLoading] = useState(true);
  const [refreshLoading, setRefreshLoading] = useState(false);
  const [error, setError] = useState(null);
  const [analytics, setAnalytics] = useState({
    open_tickets: 0,
    closed_tickets: 0,
    avg_resolution_time_seconds: 0,
    tickets_per_week: []
  });
  const [resolutionAnalytics, setResolutionAnalytics] = useState(null);
  const [advancedAnalytics, setAdvancedAnalytics] = useState(null);

  const loadAnalytics = async (isRefresh = false) => {
    const req = gateRef.current.begin(activeTeamId || null);
    const opts = { signal: req.signal };
    if (isRefresh && !req.teamChanged) setRefreshLoading(true);
    else {
      setLoading(true);
      setAnalytics({ open_tickets: 0, closed_tickets: 0, avg_resolution_time_seconds: 0, tickets_per_week: [] });
      setResolutionAnalytics(null);
      setAdvancedAnalytics(null);
    }
    setError(null);
    try {
      const [ticketData, resolutionData, advancedData] = await Promise.all([
        api.analytics.getTicketAnalytics(activeTeamId, opts),
        api.analytics.getResolutionAnalytics(activeTeamId, opts).catch((err) => {
          if (isAbortError(err)) throw err;
          return null;
        }),
        api.analytics.getAdvancedAnalytics(activeTeamId, opts).catch((err) => {
          if (isAbortError(err)) throw err;
          return null;
        }),
      ]);
      if (!req.isCurrent()) return;
      const raw = ticketData || {};
      setAnalytics({
        open_tickets: Number(raw.open_tickets ?? raw.open ?? 0),
        closed_tickets: Number(raw.closed_tickets ?? raw.closed ?? 0),
        avg_resolution_time_seconds: Number(raw.avg_resolution_time_seconds ?? raw.avg_resolution_time ?? 0),
        tickets_per_week: Array.isArray(raw.tickets_per_week) ? raw.tickets_per_week : []
      });
      setResolutionAnalytics(resolutionData || null);
      setAdvancedAnalytics(advancedData || null);
    } catch (err) {
      if (isAbortError(err) || !req.isCurrent()) return;
      console.error('Error loading analytics:', err);
      setError(err?.message || 'Failed to load analytics');
    } finally {
      if (req.isCurrent()) {
        setLoading(false);
        setRefreshLoading(false);
      }
    }
  };

  useEffect(() => {
    loadAnalytics();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- refetch when workspace (active team) changes
  }, [activeTeamId]);

  const formatResolutionTime = (seconds) => {
    if (seconds == null || seconds === 0) return 'N/A';
    const hours = Math.floor(Number(seconds) / 3600);
    if (hours >= 24) return `${(hours / 24).toFixed(1)} days`;
    return `${hours.toFixed(1)} h`;
  };

  const totalTickets = (analytics.open_tickets || 0) + (analytics.closed_tickets || 0);
  const resolutionRate = totalTickets > 0
    ? ((analytics.closed_tickets / totalTickets) * 100).toFixed(1)
    : '0';
  const satisfactionScore = resolutionAnalytics?.average_satisfaction_score != null
    ? Number(resolutionAnalytics.average_satisfaction_score).toFixed(1)
    : null;

  const handleExport = () => {
    const rows = [
      ['Metric', 'Value'],
      ['Total tickets', totalTickets],
      ['Open tickets', analytics.open_tickets],
      ['Closed tickets', analytics.closed_tickets],
      ['Resolution rate (%)', resolutionRate],
      ['Avg resolution time', formatResolutionTime(analytics.avg_resolution_time_seconds)],
      ['Avg satisfaction (from feedback)', satisfactionScore ?? 'N/A'],
    ];
    if (advancedAnalytics?.deflection_by_category?.length) {
      rows.push(['', '']);
      rows.push(['Category', 'Deflection rate (%)']);
      advancedAnalytics.deflection_by_category.forEach((row) => {
        rows.push([row.category, row.deflection_rate_percent ?? 'N/A']);
      });
    }
    const csv = rows.map(r => r.map(c => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `analytics-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const weeks = analytics.tickets_per_week
    .map((w) => ({ week: w.week, count: Number(w.count) || 0 }))
    .filter((w) => w.week);
  const weekMax = Math.max(1, ...weeks.map((w) => w.count));
  const weekTotal = weeks.reduce((sum, w) => sum + w.count, 0);
  const weekLabel = (iso) => new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });

  const metrics = [
    { label: 'Requests', value: totalTickets.toLocaleString(), note: `${analytics.open_tickets} open · ${analytics.closed_tickets} closed` },
    { label: 'Resolution rate', value: `${resolutionRate}%`, note: `${analytics.closed_tickets} resolved` },
    { label: 'Average time to resolve', value: formatResolutionTime(analytics.avg_resolution_time_seconds), note: 'Created to resolved' },
    { label: 'Satisfaction', value: satisfactionScore != null ? `${satisfactionScore}/5` : '-', note: satisfactionScore != null ? 'From requester feedback' : 'No feedback yet' },
  ];

  const panelHead = (Icon, title, note) => (
    <div className="border-b border-line px-5 py-3.5">
      <h3 className="flex items-center gap-2 text-[15px] font-semibold text-ink">
        <Icon className="h-4 w-4 text-muted" />
        {title}
      </h3>
      {note && <p className="mt-0.5 text-[13px] text-muted">{note}</p>}
    </div>
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-end gap-2">
        <Button variant="ghost" size="sm" className="gap-1.5" onClick={() => loadAnalytics(true)} loading={refreshLoading}>
          <RefreshCw className="h-4 w-4" />
          Refresh
        </Button>
        <Button variant="secondary" size="sm" className="gap-1.5" onClick={handleExport} disabled={loading}>
          <Download className="h-4 w-4" />
          Export CSV
        </Button>
      </div>

      {error && (
        <div className="flex flex-wrap items-center gap-3 rounded-xl border border-red-500/25 bg-red-500/[0.06] px-4 py-3" role="alert">
          <AlertTriangle className="h-4 w-4 shrink-0 text-red-600" />
          <p className="flex-1 text-sm text-ink">{error}</p>
          <Button variant="secondary" size="sm" onClick={() => loadAnalytics()}>Retry</Button>
        </div>
      )}

      {loading ? (
        <AnalyticsPageSkeleton />
      ) : (
        <>
          <motion.section
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className="panel grid grid-cols-2 overflow-hidden lg:grid-cols-4"
          >
            {metrics.map((m, i) => (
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
          </motion.section>

          <section className="panel overflow-hidden">
            <div className="flex flex-wrap items-end justify-between gap-2 border-b border-line px-5 py-3.5">
              <div>
                <h3 className="text-[15px] font-semibold text-ink">Requests per week</h3>
                <p className="mt-0.5 text-[13px] text-muted">Last 8 weeks, by the week a request arrived.</p>
              </div>
              <p className="font-mono text-[12px] text-muted">{weekTotal} total</p>
            </div>
            {weeks.length === 0 ? (
              <p className="px-5 py-10 text-center text-sm text-muted">No requests in the last 8 weeks.</p>
            ) : (
              <div className="px-5 pb-4 pt-6">
                <div className="flex h-40 items-end gap-2 sm:gap-3" role="img" aria-label={weeks.map((w) => `${weekLabel(w.week)}: ${w.count}`).join(', ')}>
                  {weeks.map((w) => (
                    <div key={w.week} className="group flex h-full flex-1 flex-col items-center justify-end gap-1.5">
                      <span className="font-mono text-[11px] tabular-nums text-muted opacity-0 transition-opacity group-hover:opacity-100">
                        {w.count}
                      </span>
                      <div
                        className="w-full max-w-[48px] rounded-t-md bg-cobalt/80 transition-colors group-hover:bg-cobalt"
                        style={{ height: `${Math.max(2, (w.count / weekMax) * 100)}%` }}
                      />
                    </div>
                  ))}
                </div>
                <div className="mt-2 flex gap-2 border-t border-line pt-2 sm:gap-3">
                  {weeks.map((w) => (
                    <span key={w.week} className="flex-1 text-center font-mono text-[10px] text-muted">
                      {weekLabel(w.week)}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </section>

          <ResolutionAnalytics />

          {advancedAnalytics && (
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
              <section className="panel overflow-hidden">
                {panelHead(BarChart3, 'Deflection by category', 'Share the AI handled without a person, then how many it processed.')}
                {advancedAnalytics.deflection_by_category?.length ? (
                  <ul className="space-y-3 px-5 py-4">
                    {advancedAnalytics.deflection_by_category.slice(0, 8).map((row) => (
                      <li key={row.category}>
                        <div className="flex items-baseline justify-between gap-2 text-sm">
                          <span className="capitalize text-ink">{row.category}</span>
                          <span className="font-mono text-[12px] tabular-nums text-ink">
                            {row.deflection_rate_percent != null ? `${row.deflection_rate_percent}%` : '-'}
                            <span className="ml-1 text-muted">· {row.agent_processed_count}</span>
                          </span>
                        </div>
                        <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-ink/[0.06]">
                          <div className="h-full rounded-full bg-cobalt" style={{ width: `${Math.min(100, Number(row.deflection_rate_percent) || 0)}%` }} />
                        </div>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="px-5 py-8 text-center text-[13px] text-muted">No AI-processed requests yet.</p>
                )}
              </section>

              <section className="panel overflow-hidden">
                {panelHead(Activity, 'Confidence calibration', 'Resolved without escalation, by AI confidence. The number after the dot is the sample size.')}
                {advancedAnalytics.confidence_calibration?.length ? (
                  <ul className="space-y-3 px-5 py-4">
                    {advancedAnalytics.confidence_calibration.map((row) => (
                      <li key={row.confidence_bucket}>
                        <div className="flex items-baseline justify-between gap-2 text-sm">
                          <span className="font-mono text-[12px] text-ink">{row.confidence_bucket}</span>
                          <span className="font-mono text-[12px] tabular-nums text-ink">
                            {row.resolved_without_escalation_rate_percent != null ? `${row.resolved_without_escalation_rate_percent}%` : '-'}
                            <span className="ml-1 text-muted">· {row.samples}</span>
                          </span>
                        </div>
                        <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-ink/[0.06]">
                          <div
                            className="h-full rounded-full bg-emerald-500"
                            style={{ width: `${Math.min(100, Number(row.resolved_without_escalation_rate_percent) || 0)}%` }}
                          />
                        </div>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="px-5 py-8 text-center text-[13px] text-muted">No confidence logs yet.</p>
                )}
              </section>

              <section className="panel overflow-hidden">
                {panelHead(Clock, 'Workflow bottlenecks', 'Steps where playbooks wait longest.')}
                {advancedAnalytics.workflow_bottlenecks?.length ? (
                  <ul className="divide-y divide-line">
                    {advancedAnalytics.workflow_bottlenecks.slice(0, 6).map((row) => (
                      <li key={row.step_title} className="flex items-start gap-3 px-5 py-3">
                        <span aria-hidden className={cn('dot mt-1.5', row.overdue_now > 0 ? 'bg-red-500' : 'bg-cobalt')} />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm text-ink">{row.step_title}</p>
                          {row.median_hours_from_workflow_start != null && (
                            <p className="font-mono text-[11px] text-muted">median {row.median_hours_from_workflow_start}h from start</p>
                          )}
                        </div>
                        <span className={cn('shrink-0 font-mono text-[11px]', row.overdue_now > 0 ? 'text-red-600 dark:text-red-400' : 'text-muted')}>
                          {row.overdue_now > 0 ? `${row.overdue_now} overdue` : `${row.active_now} active`}
                        </span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="px-5 py-8 text-center text-[13px] text-muted">No playbook steps yet.</p>
                )}
              </section>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default Analytics;

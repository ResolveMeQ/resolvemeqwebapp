import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowUpRight, CheckCircle2, ChevronRight, ListTodo, Plus, Search } from 'lucide-react';
import Button from '../components/ui/Button';
import Badge from '../components/ui/Badge';
import EmptyState from '../components/ui/EmptyState';
import WorkspaceRequiredBanner from '../components/WorkspaceRequiredBanner';
import SetupChecklist from '../components/SetupChecklist';
import { api, TokenService, userCanAccessEscalationQueue, getApiErrorMessage } from '../services/api';
import { createWorkspaceGate, isAbortError } from '../utils/workspaceRequest';
import { ledgerCounts, proofWindow } from '../utils/autonomyCopy';
import { countByRequestView, countsFromStatusMap, matchesRequestView } from '../utils/requestViews';
import { eyebrowDate, firstName, greeting, ledgerShare, summaryLine } from '../utils/homeSummary';
import { OPEN_COMMAND_PALETTE_EVENT } from '../utils/navigation';
import { cn } from '../utils/cn';

const STATUS_DOT = {
  escalated: 'bg-red-500',
  pending_clarification: 'bg-amber-500',
  pending_verification: 'bg-amber-500',
  new: 'bg-cobalt',
  open: 'bg-cobalt',
  assigned: 'bg-cobalt',
  in_progress: 'bg-cobalt',
  'in-progress': 'bg-cobalt',
  resolved: 'bg-emerald-500',
};
import { DashboardPageSkeleton } from '../components/ui/Skeleton';

const Dashboard = ({ activeTeamId, activeTeamName }) => {
  const navigate = useNavigate();
  const showEscalationQueue = userCanAccessEscalationQueue(TokenService.getUser());
  const gateRef = useRef(null);
  if (!gateRef.current) gateRef.current = createWorkspaceGate();
  const [proof, setProof] = useState(null);
  const [recentTickets, setRecentTickets] = useState([]);
  const [workspaceTickets, setWorkspaceTickets] = useState([]);
  const [statusCounts, setStatusCounts] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [proofError, setProofError] = useState(null);
  const [escalatedTickets, setEscalatedTickets] = useState([]);

  useEffect(() => {
    loadDashboardData();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- refetch when workspace changes
  }, [activeTeamId]);

  useEffect(() => {
    const interval = setInterval(() => loadDashboardData(true), 15000);
    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- silent refresh uses the latest workspace gate
  }, [activeTeamId]);

  const loadDashboardData = async (silent = false) => {
    const req = gateRef.current.begin(activeTeamId || null);
    const opts = { signal: req.signal };
    if (!silent || req.teamChanged) {
      setLoading(true);
      setProof(null);
      setRecentTickets([]);
      setWorkspaceTickets([]);
      setStatusCounts(null);
      setEscalatedTickets([]);
      setError(null);
      setProofError(null);
    }
    const range = proofWindow();
    try {
      const [ticketsData, proofData, escData, countsData] = await Promise.all([
        api.tickets.list({ limit: 100, team_id: activeTeamId || undefined }, opts),
        api.analytics.getProofReport(
          { team_id: activeTeamId || undefined, from: range.from, to: range.to },
          opts,
        ).catch((err) => {
          if (isAbortError(err) || !req.isCurrent()) throw err;
          if (!silent) setProofError('The ledger counts could not be loaded.');
          return null;
        }),
        showEscalationQueue
          ? api.tickets.getEscalationQueue({ limit: 5 }).catch((err) => {
              if (isAbortError(err) || !req.isCurrent()) throw err;
              return { tickets: [] };
            })
          : Promise.resolve({ tickets: [] }),
        // Exact per-status totals; older backends without the endpoint fall back to counting loaded rows.
        api.tickets.counts({ team_id: activeTeamId || undefined }, opts).catch((err) => {
          if (isAbortError(err) || !req.isCurrent()) throw err;
          return null;
        }),
      ]);
      if (!req.isCurrent()) return;
      if (proofData || !silent) setProof(proofData);
      const list = Array.isArray(ticketsData) ? ticketsData : [];
      setWorkspaceTickets(list);
      setStatusCounts(countsData?.by_status || null);
      setRecentTickets(list.slice(0, 5));
      setEscalatedTickets(Array.isArray(escData?.tickets) ? escData.tickets : []);
      setError(null);
    } catch (err) {
      if (isAbortError(err) || !req.isCurrent()) return;
      if (!silent) {
        setError(err.message);
        setRecentTickets([]);
      }
    } finally {
      if (req.isCurrent() && !silent) setLoading(false);
    }
  };

  const formatTicketTime = (timestamp) => {
    if (!timestamp) return 'Unknown';
    const date = new Date(timestamp);
    const now = new Date();
    const diff = now - date;
    const hours = Math.floor(diff / (1000 * 60 * 60));
    if (hours < 1) return 'Just now';
    if (hours < 24) return `${hours} hours ago`;
    const days = Math.floor(hours / 24);
    if (days === 1) return '1 day ago';
    return `${days} days ago`;
  };

  if (loading) {
    return <DashboardPageSkeleton />;
  }

  const counts = ledgerCounts(proof);
  const viewCounts = countsFromStatusMap(statusCounts) || countByRequestView(workspaceTickets);
  const needsPerson = workspaceTickets.filter((t) => matchesRequestView(t.status, 'needs-you')).slice(0, 5);

  const getStatusBadge = (status) => {
    const s = (status || '').toLowerCase();
    if (s === 'open' || s === 'new') return <Badge variant="warning">Open</Badge>;
    if (s === 'in-progress' || s === 'in_progress') return <Badge variant="info">In progress</Badge>;
    if (s === 'resolved') return <Badge variant="success">Resolved</Badge>;
    if (s === 'escalated') return <Badge variant="error">Needs a person</Badge>;
    if (s === 'pending_clarification') return <Badge variant="warning">Needs info</Badge>;
    if (s === 'pending_verification') return <Badge variant="warning">Awaiting confirmation</Badge>;
    if (s === 'pending') return <Badge variant="warning">Pending</Badge>;
    const friendly = (status || '—')
      .replace(/_/g, ' ')
      .replace(/\b\w/g, (c) => c.toUpperCase());
    return <Badge variant="default">{friendly}</Badge>;
  };

  const me = TokenService.getUser();
  const name = firstName(me);
  const share = ledgerShare(counts);
  const metrics = [
    { id: 'needs-you', label: 'Needs a person', value: viewCounts['needs-you'], dot: 'bg-red-500', caption: 'Escalated or waiting on info', href: '/tickets?view=needs-you' },
    { id: 'awaiting', label: 'Awaiting confirmation', value: viewCounts.awaiting, dot: 'bg-amber-500', caption: 'Fix applied, no reply yet', href: '/tickets?view=awaiting' },
    { id: 'in-progress', label: 'In progress', value: viewCounts['in-progress'], dot: 'bg-cobalt', caption: 'Open and being worked', href: '/tickets?view=in-progress' },
    { id: 'confirmed', label: 'Confirmed, 30 days', value: counts ? counts.confirmed : '—', dot: 'bg-emerald-500', caption: 'Requester said it worked', href: '/proof' },
  ];

  const renderRow = (ticket) => (
    <li key={ticket.ticket_id ?? ticket.id}>
      <button
        type="button"
        onClick={() => navigate('/tickets', { state: { openTicketId: ticket.ticket_id ?? ticket.id } })}
        className="group flex w-full items-center gap-3 px-5 py-3 text-left transition-colors hover:bg-ink/[0.025]"
      >
        <span aria-hidden className={cn('dot', STATUS_DOT[(ticket.status || '').toLowerCase()] || 'bg-gray-400')} />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-medium text-ink">
            {ticket.description || ticket.issue_type || 'No title'}
          </span>
          <span className="mt-0.5 block truncate text-xs text-muted">
            {ticket.category || 'Uncategorized'}
          </span>
        </span>
        <span className="hidden sm:block">{getStatusBadge(ticket.status)}</span>
        <span className="w-20 shrink-0 text-right font-mono text-[11px] text-muted">{formatTicketTime(ticket.created_at)}</span>
        <ChevronRight className="h-4 w-4 shrink-0 text-muted/60 transition-transform group-hover:translate-x-0.5 group-hover:text-ink" />
      </button>
    </li>
  );

  return (
    <div className="space-y-8">
      {!activeTeamId && (
        <WorkspaceRequiredBanner title="Set up your workspace to get started" />
      )}

      <header className="flex flex-wrap items-end justify-between gap-6">
        <div className="min-w-0">
          <p className="type-eyebrow">
            {eyebrowDate()} · {activeTeamName || 'This workspace'}
          </p>
          <h1 className="type-title mt-3">
            {greeting()}{name ? `, ${name}` : ''}.
          </h1>
          <p className="mt-2 text-[15px] text-muted">
            {summaryLine(viewCounts['needs-you'], viewCounts.awaiting)}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="secondary"
            onClick={() => window.dispatchEvent(new CustomEvent(OPEN_COMMAND_PALETTE_EVENT))}
            className="gap-2"
          >
            <Search className="h-4 w-4" />
            Jump to
            <kbd className="kbd ml-1">⌘K</kbd>
          </Button>
          <Button onClick={() => navigate('/tickets', { state: { openCreateForm: true } })} className="gap-1.5">
            <Plus className="h-4 w-4" />
            New request
          </Button>
        </div>
      </header>

      <SetupChecklist activeTeamId={activeTeamId} activeTeamName={activeTeamName} />

      {error && (
        <div className="flex items-center gap-2 rounded-xl border border-red-600/20 bg-red-600/[0.05] px-4 py-3 text-sm text-red-700 dark:text-red-300">
          <AlertCircle className="h-4 w-4 shrink-0" />
          {getApiErrorMessage({ message: error }, 'Some requests could not be loaded.')}
        </div>
      )}

      <section aria-label="Workspace at a glance" className="panel grid grid-cols-2 overflow-hidden lg:grid-cols-4">
        {metrics.map((m, i) => (
          <button
            key={m.id}
            type="button"
            onClick={() => navigate(m.href)}
            className={cn(
              'group relative p-5 text-left transition-colors hover:bg-ink/[0.02] sm:p-6',
              i % 2 === 1 && 'border-l border-line',
              i >= 2 && 'border-t border-line lg:border-t-0',
              i === 2 && 'lg:border-l'
            )}
          >
            <span className="flex items-center gap-2 text-[13px] font-medium text-muted">
              <span aria-hidden className={cn('dot', m.dot)} />
              {m.label}
            </span>
            <span className="type-metric mt-4 block text-[2.5rem]">{m.value}</span>
            <span className="mt-2 flex items-center justify-between text-xs text-muted">
              {m.caption}
              <ArrowUpRight className="h-3.5 w-3.5 opacity-0 transition-opacity group-hover:opacity-100" />
            </span>
          </button>
        ))}
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="min-w-0 space-y-6 lg:col-span-2">
          <section className="panel overflow-hidden">
            <div className="flex items-center justify-between border-b border-line px-5 py-3.5">
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-semibold text-ink">Waiting on a person</h2>
                <span className="rounded-full bg-ink/[0.05] px-2 py-0.5 font-mono text-[11px] text-muted">{viewCounts['needs-you']}</span>
              </div>
              <Button variant="ghost" size="sm" onClick={() => navigate('/tickets?view=needs-you')}>
                View all
              </Button>
            </div>
            {needsPerson.length === 0 ? (
              <div className="flex items-center gap-3 px-5 py-6 text-sm text-muted">
                <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                Nobody is waiting. The AI is handling everything it is allowed to.
              </div>
            ) : (
              <ul className="divide-y divide-line">
                {needsPerson.map(renderRow)}
              </ul>
            )}
          </section>

          <section className="panel overflow-hidden">
            <div className="flex items-center justify-between border-b border-line px-5 py-3.5">
              <h2 className="text-sm font-semibold text-ink">Latest requests</h2>
              <Button variant="ghost" size="sm" onClick={() => navigate('/tickets')}>
                View all
              </Button>
            </div>
            {recentTickets.length === 0 ? (
              <EmptyState
                icon={ListTodo}
                title="No requests yet"
                description="Connect a channel, then send a request from that channel. It will show up here."
              />
            ) : (
              <ul className="divide-y divide-line">
                {recentTickets.map(renderRow)}
              </ul>
            )}
          </section>
        </div>

        <aside className="min-w-0 space-y-6">
          <section className="panel p-5">
            <p className="type-eyebrow">Resolution ledger · 30 days</p>
            {counts ? (
              <>
                <p className="mt-4 flex items-baseline gap-2">
                  <span className="type-metric text-[2.25rem]">{share.total}</span>
                  <span className="text-sm text-muted">closed by the AI</span>
                </p>
                <div className="mt-4 flex h-2 overflow-hidden rounded-full bg-ink/[0.06]" role="img" aria-label={`${share.confirmedPct}% confirmed by the requester, ${share.silencePct}% closed after no reply`}>
                  <span className="bg-emerald-500 transition-[width] duration-700" style={{ width: `${share.confirmedPct}%` }} />
                  <span className="bg-amber-400/80 transition-[width] duration-700" style={{ width: `${share.silencePct}%` }} />
                </div>
                <dl className="mt-4 space-y-2.5 text-sm">
                  <div className="flex items-center justify-between">
                    <dt className="flex items-center gap-2 text-muted"><span aria-hidden className="dot bg-emerald-500" />Confirmed by the requester</dt>
                    <dd className="font-mono text-ink">{counts.confirmed}</dd>
                  </div>
                  <div className="flex items-center justify-between">
                    <dt className="flex items-center gap-2 text-muted"><span aria-hidden className="dot bg-amber-400" />Closed after no reply</dt>
                    <dd className="font-mono text-ink">{counts.silence}</dd>
                  </div>
                </dl>
                <p className="mt-4 text-xs leading-relaxed text-muted">
                  Silence is counted on its own, never as a confirmation.
                </p>
              </>
            ) : (
              <p className="mt-4 text-sm text-muted">{proofError || 'These numbers appear once the report loads.'}</p>
            )}
            <Button variant="secondary" size="sm" className="mt-5 w-full" onClick={() => navigate('/proof')}>
              Open the proof report
            </Button>
          </section>

          <section className="panel hidden p-5 lg:block">
            <p className="type-eyebrow">Keyboard</p>
            <ul className="mt-3 space-y-2 text-sm text-muted">
              <li className="flex items-center justify-between">Search or jump <span className="flex gap-1"><kbd className="kbd">⌘</kbd><kbd className="kbd">K</kbd></span></li>
              <li className="flex items-center justify-between">Requests <span className="flex gap-1"><kbd className="kbd">G</kbd><kbd className="kbd">R</kbd></span></li>
              <li className="flex items-center justify-between">Automation <span className="flex gap-1"><kbd className="kbd">G</kbd><kbd className="kbd">A</kbd></span></li>
              <li className="flex items-center justify-between">Connect <span className="flex gap-1"><kbd className="kbd">G</kbd><kbd className="kbd">C</kbd></span></li>
            </ul>
          </section>
        </aside>
      </div>

      {showEscalationQueue && escalatedTickets.length > 0 && (
        <section className="panel overflow-hidden">
          <div className="border-b border-line px-5 py-3.5">
            <h2 className="text-sm font-semibold text-ink">Support queue</h2>
            <p className="mt-0.5 text-xs text-muted">Escalations across every workspace you support.</p>
          </div>
          <ul className="divide-y divide-line">
            {escalatedTickets.map(renderRow)}
          </ul>
        </section>
      )}
    </div>
  );
};

export default Dashboard;

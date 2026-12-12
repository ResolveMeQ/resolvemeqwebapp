import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertCircle, ChevronRight, ListTodo, UserRound, Hourglass } from 'lucide-react';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import Badge from '../components/ui/Badge';
import EmptyState from '../components/ui/EmptyState';
import WorkspaceRequiredBanner from '../components/WorkspaceRequiredBanner';
import SetupChecklist from '../components/SetupChecklist';
import { api, TokenService, userCanAccessEscalationQueue, getApiErrorMessage } from '../services/api';
import { createWorkspaceGate, isAbortError } from '../utils/workspaceRequest';
import { ledgerCounts, proofWindow } from '../utils/autonomyCopy';
import { countByRequestView, countsFromStatusMap, matchesRequestView } from '../utils/requestViews';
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
  const tasks = [
    {
      id: 'needs-you',
      icon: UserRound,
      count: viewCounts['needs-you'],
      title: 'Needs a person',
      body: 'Escalated by the AI or waiting on more information.',
    },
    {
      id: 'awaiting',
      icon: Hourglass,
      count: viewCounts.awaiting,
      title: 'Awaiting confirmation',
      body: 'The AI applied a fix. The requester has not replied yet.',
    },
  ];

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

  return (
    <div className="space-y-6">
      <SetupChecklist activeTeamId={activeTeamId} activeTeamName={activeTeamName} />
      {!activeTeamId && (
        <WorkspaceRequiredBanner title="Set up your workspace to get started" />
      )}

      <div>
        <p className="text-sm text-gray-500 dark:text-gray-400">{activeTeamName || 'This workspace'}</p>
        <h1 className="mt-1 text-2xl md:text-3xl font-semibold text-gray-900 dark:text-white tracking-tight">
          What needs you
        </h1>
      </div>

      {error && (
        <Card className="p-4 border border-red-200 dark:border-red-900/60 bg-red-50/70 dark:bg-red-950/20">
          <div className="flex items-center gap-2 text-red-700 dark:text-red-300">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <p className="text-sm">{getApiErrorMessage({ message: error }, 'Some requests could not be loaded.')}</p>
          </div>
        </Card>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        {tasks.map((task) => {
          const Icon = task.icon;
          return (
            <button
              key={task.id}
              type="button"
              onClick={() => navigate(`/tickets?view=${task.id}`)}
              className="group rounded-xl border border-gray-200 bg-white p-5 text-left transition-colors hover:border-primary-300 dark:border-gray-800 dark:bg-gray-900 dark:hover:border-primary-700"
            >
              <div className="flex items-center justify-between">
                <Icon className="h-5 w-5 text-primary-600 dark:text-primary-400" />
                <ChevronRight className="h-4 w-4 text-gray-400 group-hover:text-primary-500" />
              </div>
              <p className="mt-3 text-3xl font-semibold tabular-nums text-gray-900 dark:text-white">{task.count}</p>
              <p className="mt-1 text-sm font-medium text-gray-900 dark:text-white">{task.title}</p>
              <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">{task.body}</p>
            </button>
          );
        })}
      </div>

      {needsPerson.length > 0 && (
        <Card className="p-6 rounded-xl">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-semibold text-gray-900 dark:text-white">Waiting on a person</h2>
            <Button variant="ghost" size="sm" onClick={() => navigate('/tickets?view=needs-you')}>
              View all
            </Button>
          </div>
          <div className="space-y-2">
            {needsPerson.map((ticket) => (
              <button
                key={ticket.ticket_id ?? ticket.id}
                type="button"
                onClick={() => navigate('/tickets', { state: { openTicketId: ticket.ticket_id ?? ticket.id } })}
                className="group flex w-full items-center justify-between gap-4 rounded-xl p-3 text-left hover:bg-gray-50 dark:hover:bg-gray-900/50"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-gray-900 dark:text-white">
                    {ticket.description || ticket.issue_type || 'No title'}
                  </p>
                  <p className="mt-1 text-xs text-gray-500">{formatTicketTime(ticket.created_at)}</p>
                </div>
                {getStatusBadge(ticket.status)}
              </button>
            ))}
          </div>
        </Card>
      )}

      <Card className="p-6 rounded-xl">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-gray-900 dark:text-white">Resolved by the AI, last 30 days</h2>
            <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">
              Only fixes the requester confirmed count as confirmed. Closed after no reply is shown on its own.
            </p>
          </div>
          <Button variant="outline" size="sm" onClick={() => navigate('/proof')}>
            Open the proof report
          </Button>
        </div>
        {counts ? (
          <div className="mt-5 grid grid-cols-2 gap-6">
            <div>
              <p className="text-2xl font-semibold tabular-nums text-gray-900 dark:text-white">{counts.confirmed}</p>
              <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">Confirmed by the requester</p>
            </div>
            <div>
              <p className="text-2xl font-semibold tabular-nums text-gray-900 dark:text-white">{counts.silence}</p>
              <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">Closed after no reply</p>
            </div>
          </div>
        ) : (
          <p className="mt-4 text-sm text-gray-500 dark:text-gray-400">
            {proofError || 'These numbers appear once the report loads.'}
          </p>
        )}
      </Card>

      <Card className="p-6 rounded-xl">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-base font-semibold text-gray-900 dark:text-white">Latest requests</h2>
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
          <div className="space-y-2">
            {recentTickets.map((ticket) => (
              <button
                key={ticket.ticket_id}
                type="button"
                onClick={() => navigate('/tickets', { state: { openTicketId: ticket.ticket_id ?? ticket.id } })}
                className="group flex w-full items-center justify-between gap-4 rounded-xl border border-transparent p-3.5 text-left transition-colors hover:border-gray-200 hover:bg-gray-50 dark:hover:border-gray-800 dark:hover:bg-gray-900/50"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-gray-900 group-hover:text-primary-600 dark:text-white dark:group-hover:text-primary-400">
                    {ticket.description || ticket.issue_type || 'No title'}
                  </p>
                  <p className="mt-1 text-xs text-gray-500 dark:text-gray-500">
                    {ticket.category || 'Uncategorized'} · {formatTicketTime(ticket.created_at)}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  {getStatusBadge(ticket.status)}
                  <ChevronRight className="h-4 w-4 text-gray-400 group-hover:text-primary-500 dark:group-hover:text-primary-400" />
                </div>
              </button>
            ))}
          </div>
        )}
      </Card>

      {showEscalationQueue && escalatedTickets.length > 0 && (
        <Card className="p-6 rounded-xl">
          <h2 className="text-base font-semibold text-gray-900 dark:text-white">Support queue</h2>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Escalations across every workspace you support.
          </p>
          <div className="mt-4 space-y-2">
            {escalatedTickets.map((ticket) => (
              <button
                key={ticket.ticket_id ?? ticket.id}
                type="button"
                onClick={() => navigate('/tickets', { state: { openTicketId: ticket.ticket_id ?? ticket.id } })}
                className="group flex w-full items-center justify-between gap-4 rounded-xl p-3 text-left hover:bg-gray-50 dark:hover:bg-gray-900/50"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-gray-900 dark:text-white">
                    {ticket.issue_type || ticket.description || 'No title'}
                  </p>
                  <p className="mt-1 text-xs text-gray-500">{formatTicketTime(ticket.created_at)}</p>
                </div>
                <ChevronRight className="h-4 w-4 shrink-0 text-gray-400" />
              </button>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
};

export default Dashboard;

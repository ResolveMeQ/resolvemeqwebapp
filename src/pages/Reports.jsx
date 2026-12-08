import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  AlertTriangle,
  CheckCircle,
  Clock,
  Download,
  FileBarChart,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
} from 'lucide-react';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import { api } from '../services/api';
import { createWorkspaceGate, isAbortError } from '../utils/workspaceRequest';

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

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900 dark:text-white tracking-tight">
            Reports
          </h1>
          <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
            Proof metrics from the resolution ledger (AI closed and stayed closed)
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="sm" onClick={loadReport} loading={loading}>
            <RefreshCw className="w-4 h-4 mr-2" />
            Refresh
          </Button>
          <Button variant="outline" size="sm" onClick={handleExport} loading={exporting} disabled={loading}>
            <Download className="w-4 h-4 mr-2" />
            Export CSV
          </Button>
        </div>
      </div>

      <div className="rounded-lg border border-sky-200 dark:border-sky-800 bg-sky-50 dark:bg-sky-900/20 px-4 py-3 text-sm text-sky-900 dark:text-sky-100">
        {ledgerStart
          ? `Ledger events since ${ledgerStart}. Tickets closed before the ledger shipped have no historical events.`
          : 'No ledger events yet for this workspace. Metrics will populate as tickets are closed, escalated, or reopened.'}
        {' '}Silence closes the ticket after the verification window. It is not an explicit confirmation, and it is counted on its own.
      </div>

      <div className="flex flex-wrap items-end gap-3">
        {clients.length > 0 && (
          <label className="text-sm text-gray-600 dark:text-gray-400">
            Proof report for
            <select
              value={reportTeamId}
              onChange={(e) => setReportTeamId(e.target.value)}
              className="mt-1 block rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 px-3 py-2 text-sm min-w-[10rem]"
            >
              <option value="">This workspace</option>
              {clients.map((client) => (
                <option key={client.id} value={client.id}>{client.name}</option>
              ))}
            </select>
          </label>
        )}
        <label className="text-sm text-gray-600 dark:text-gray-400">
          From
          <input
            type="date"
            value={from}
            onChange={(e) => setFrom(e.target.value)}
            className="mt-1 block rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 px-3 py-2 text-sm"
          />
        </label>
        <label className="text-sm text-gray-600 dark:text-gray-400">
          To
          <input
            type="date"
            value={to}
            onChange={(e) => setTo(e.target.value)}
            className="mt-1 block rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 px-3 py-2 text-sm"
          />
        </label>
        <label className="text-sm text-gray-600 dark:text-gray-400">
          Source
          <select
            value={source}
            onChange={(e) => setSource(e.target.value)}
            className="mt-1 block rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 px-3 py-2 text-sm min-w-[8rem]"
          >
            {SOURCE_OPTIONS.map((o) => (
              <option key={o.value || 'all'} value={o.value}>{o.label}</option>
            ))}
          </select>
        </label>
        <label className="text-sm text-gray-600 dark:text-gray-400">
          Category
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="mt-1 block rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 px-3 py-2 text-sm min-w-[8rem]"
          >
            <option value="">All categories</option>
            {categories.map((c) => (
              <option key={c.value} value={c.value}>{c.label}</option>
            ))}
          </select>
        </label>
      </div>

      {error && (
        <div className="rounded-lg bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 p-4 flex items-center gap-3">
          <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0" />
          <p className="text-amber-800 dark:text-amber-200 text-sm">{error}</p>
          <Button variant="outline" size="sm" onClick={loadReport}>Retry</Button>
        </div>
      )}

      {loading && !report ? (
        <div className="text-sm text-gray-500 dark:text-gray-400">Loading proof report…</div>
      ) : report ? (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
              <Card>
                <div className="p-6">
                  <FileBarChart className="w-5 h-5 text-gray-400 mb-3" />
                  <div className="text-2xl font-semibold text-gray-900 dark:text-white">
                    {report.received ?? 0}
                  </div>
                  <div className="text-sm text-gray-600 dark:text-gray-400 mt-1">Received</div>
                  <div className="text-xs text-gray-500 mt-2">
                    {report.no_ledger_data ?? 0} with no ledger data
                  </div>
                </div>
              </Card>
            </motion.div>

            <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}>
              <Card>
                <div className="p-6">
                  <ShieldCheck className="w-5 h-5 text-gray-400 mb-3" />
                  <div className="text-2xl font-semibold text-gray-900 dark:text-white">
                    {strictRate != null ? `${Number(strictRate).toFixed(1)}%` : 'N/A'}
                  </div>
                  <div className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                    AI closed & stayed closed
                  </div>
                  <div className="text-xs text-gray-500 mt-2">
                    {report.ai_closed_stayed_closed ?? 0} / {report.received ?? 0} received
                  </div>
                </div>
              </Card>
            </motion.div>

            <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
              <Card>
                <div className="p-6">
                  <CheckCircle className="w-5 h-5 text-gray-400 mb-3" />
                  <div className="text-2xl font-semibold text-gray-900 dark:text-white">
                    {report.ai_closed ?? 0}
                  </div>
                  <div className="text-sm text-gray-600 dark:text-gray-400 mt-1">AI closed</div>
                  <div className="text-xs text-gray-500 mt-2">
                    Explicit confirm: {report.ai_closed_and_confirmed ?? 0}
                    {' · '}
                    Silence close: {report.ai_closed_auto_confirmed_by_silence ?? 0}
                  </div>
                </div>
              </Card>
            </motion.div>

            <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}>
              <Card>
                <div className="p-6">
                  <RotateCcw className="w-5 h-5 text-gray-400 mb-3" />
                  <div className="text-2xl font-semibold text-gray-900 dark:text-white">
                    {report.ai_closed_then_reopened ?? 0}
                  </div>
                  <div className="text-sm text-gray-600 dark:text-gray-400 mt-1">AI closed then reopened</div>
                  <div className="text-xs text-gray-500 mt-2">
                    Escalated: {report.escalated ?? 0} · Human closed: {report.human_closed ?? 0}
                  </div>
                </div>
              </Card>
            </motion.div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Card>
              <div className="p-6 flex items-start gap-3">
                <Clock className="w-5 h-5 text-gray-400 mt-0.5" />
                <div>
                  <div className="text-sm text-gray-600 dark:text-gray-400">Median time to first AI</div>
                  <div className="text-xl font-semibold text-gray-900 dark:text-white mt-1">
                    {formatSeconds(report.median_seconds_to_first_ai)}
                  </div>
                </div>
              </div>
            </Card>
            <Card>
              <div className="p-6 flex items-start gap-3">
                <Clock className="w-5 h-5 text-gray-400 mt-0.5" />
                <div>
                  <div className="text-sm text-gray-600 dark:text-gray-400">Median time to first close</div>
                  <div className="text-xl font-semibold text-gray-900 dark:text-white mt-1">
                    {formatSeconds(report.median_seconds_to_resolution)}
                  </div>
                </div>
              </div>
            </Card>
          </div>

          <p className="text-xs text-gray-500 dark:text-gray-500">
            Legacy deflection lives on Analytics / outcome-metrics and is not a proof metric.
          </p>
        </>
      ) : null}
    </div>
  );
};

export default Reports;

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, X, AlertTriangle, Zap, Play, ChevronRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { createPortal } from 'react-dom';
import { cn } from '../utils/cn';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import Badge from '../components/ui/Badge';
import WorkflowChecklist from '../components/WorkflowChecklist';
import { api } from '../services/api';

const STATUS_DOT = {
  in_progress: 'bg-cobalt',
  completed: 'bg-emerald-500',
  cancelled: 'bg-gray-400',
};

const Workflows = ({ activeTeamId }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const [workflows, setWorkflows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [expandedId, setExpandedId] = useState(null);
  const [showOverdueOnly, setShowOverdueOnly] = useState(false);
  const [showStartModal, setShowStartModal] = useState(false);
  const [templates, setTemplates] = useState([]);
  const [selectedTemplateId, setSelectedTemplateId] = useState('');
  const [linkTicketId, setLinkTicketId] = useState('');
  const [ticketQuery, setTicketQuery] = useState('');
  const [pickerTickets, setPickerTickets] = useState([]);
  const [showTicketDropdown, setShowTicketDropdown] = useState(false);
  const [starting, setStarting] = useState(false);
  const [startError, setStartError] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    setWorkflows([]);
    try {
      const data = await api.workflows.list({ overdue: showOverdueOnly || undefined, teamId: activeTeamId });
      setWorkflows(data?.workflows || []);
    } catch (e) {
      setError(e?.message || 'Could not load workflows.');
    } finally {
      setLoading(false);
    }
  }, [showOverdueOnly, activeTeamId]);

  useEffect(() => {
    load();
  }, [load]);

  const openStartModal = async (preferredTemplateId) => {
    setShowStartModal(true);
    setStartError(null);
    try {
      const data = await api.workflows.listTemplatesManage(activeTeamId).catch(() => api.workflows.templates(activeTeamId));
      const list = data?.templates || [];
      setTemplates(list);
      if (preferredTemplateId != null) {
        setSelectedTemplateId(String(preferredTemplateId));
      } else if (list[0]) {
        setSelectedTemplateId(String(list[0].id));
      }
    } catch (e) {
      setStartError(e?.message || 'Could not load templates.');
    }
    try {
      const tickets = await api.tickets.list({ limit: 100, team_id: activeTeamId || undefined });
      setPickerTickets(Array.isArray(tickets) ? tickets : []);
    } catch {
      setPickerTickets([]);
    }
  };

  useEffect(() => {
    const tid = location.state?.startTemplateId;
    if (tid == null) return;
    navigate(location.pathname, { replace: true, state: {} });
    openStartModal(tid);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- one-shot deep link from templates page
  }, [location.state?.startTemplateId]);

  const ticketMatches = ticketQuery.trim()
    ? pickerTickets
        .filter((t) => {
          const id = String(t.ticket_id ?? t.id);
          const q = ticketQuery.trim().toLowerCase();
          return id === q || id.includes(q) || (t.issue_type || '').toLowerCase().includes(q);
        })
        .slice(0, 8)
    : pickerTickets.slice(0, 8); // empty query: show recent tickets to pick from immediately

  const handleTicketQueryChange = (value) => {
    setTicketQuery(value);
    setLinkTicketId(''); // typing again means the previous selection (if any) no longer applies
    setShowTicketDropdown(true);
  };

  const handlePickTicket = (t) => {
    const id = t.ticket_id ?? t.id;
    setLinkTicketId(String(id));
    setTicketQuery(`#${id} · ${t.issue_type || ''}`);
    setShowTicketDropdown(false);
  };

  const handleStart = async () => {
    if (!selectedTemplateId) return;
    setStarting(true);
    setStartError(null);
    try {
      // Prefer an explicit picker selection; otherwise treat the typed text as a raw ticket
      // number (keeps this usable if the team has more than 100 tickets or the list hasn't loaded).
      const ticketId = linkTicketId.trim() || ticketQuery.trim();
      await api.workflows.create({
        templateId: selectedTemplateId,
        ticketId: ticketId || undefined,
      });
      setShowStartModal(false);
      setLinkTicketId('');
      setTicketQuery('');
      load();
    } catch (e) {
      setStartError(e?.message || 'Could not start this workflow.');
    } finally {
      setStarting(false);
    }
  };

  const selectedTemplate = useMemo(
    () => templates.find((t) => String(t.id) === String(selectedTemplateId)),
    [templates, selectedTemplateId]
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div role="tablist" aria-label="Filter workflows" className="inline-flex rounded-lg border border-line bg-paper p-0.5">
          {[
            { id: false, label: 'All' },
            { id: true, label: 'Overdue' },
          ].map((f) => (
            <button
              key={String(f.id)}
              type="button"
              role="tab"
              aria-selected={showOverdueOnly === f.id}
              onClick={() => setShowOverdueOnly(f.id)}
              className={cn(
                'inline-flex h-7 items-center gap-1.5 rounded-md px-3 text-[13px] font-medium transition-colors',
                showOverdueOnly === f.id ? 'bg-surface text-ink shadow-panel ring-1 ring-line' : 'text-muted hover:text-ink'
              )}
            >
              {f.id && <AlertTriangle className="h-3.5 w-3.5" />}
              {f.label}
            </button>
          ))}
        </div>
        <Button variant="primary" size="sm" className="gap-1.5" onClick={() => openStartModal()}>
          <Plus className="h-4 w-4" />
          Start workflow
        </Button>
      </div>

      {error && (
        <div className="rounded-xl border border-red-500/25 bg-red-500/[0.06] px-4 py-3 text-sm text-ink" role="alert">
          {error}
        </div>
      )}

      <section className="panel overflow-hidden">
        {loading ? (
          <div className="space-y-3 p-5">
            {[0, 1].map((i) => (
              <div key={i} className="h-12 animate-pulse rounded-lg bg-ink/[0.05]" />
            ))}
          </div>
        ) : workflows.length === 0 ? (
          <div className="flex flex-col items-center px-6 py-14 text-center">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-cobalt/10 text-cobalt dark:text-cobalt-soft">
              <Play className="h-5 w-5" />
            </span>
            <p className="mt-4 text-[15px] font-semibold text-ink">
              {showOverdueOnly ? 'Nothing is overdue' : 'No workflows running'}
            </p>
            <p className="mt-1 max-w-sm text-sm text-muted">
              Start one from a playbook, or it starts by itself when a request arrives in a category a playbook watches.
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-line">
            <AnimatePresence initial={false}>
              {workflows.map((wf) => {
                const isExpanded = expandedId === wf.id;
                const total = wf.steps_total || 0;
                const done = wf.steps_done || 0;
                const pct = total ? Math.round((done / total) * 100) : 0;
                return (
                  <motion.li key={wf.id} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                    <div className="flex items-center gap-3 px-5 py-3.5 transition-colors hover:bg-ink/[0.025]">
                      <button
                        type="button"
                        aria-expanded={isExpanded}
                        aria-label={isExpanded ? 'Hide steps' : 'Show steps'}
                        onClick={() => setExpandedId(isExpanded ? null : wf.id)}
                        className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-muted hover:bg-ink/[0.05] hover:text-ink"
                      >
                        <ChevronRight className={cn('h-4 w-4 transition-transform', isExpanded && 'rotate-90')} />
                      </button>
                      <span aria-hidden className={cn('dot', wf.has_overdue ? 'bg-red-500' : STATUS_DOT[wf.status] || 'bg-gray-400')} />
                      <div className="min-w-0 flex-1">
                        <button
                          type="button"
                          onClick={() => setExpandedId(isExpanded ? null : wf.id)}
                          className="block max-w-full truncate text-left text-sm font-medium text-ink"
                        >
                          {wf.template_name || 'Workflow'}
                        </button>
                        <p className="mt-0.5 flex flex-wrap items-center gap-x-2 font-mono text-[11px] text-muted">
                          <span>{(wf.status || '').replace('_', ' ')}</span>
                          {wf.due_at && wf.status === 'in_progress' && (
                            <span>· due {new Date(wf.due_at).toLocaleString(undefined, { month: 'short', day: 'numeric' })}</span>
                          )}
                          {wf.ticket_id && (
                            <button
                              type="button"
                              onClick={() => navigate(`/tickets/${wf.ticket_id}`)}
                              className="truncate text-cobalt hover:underline dark:text-cobalt-soft"
                            >
                              · #{wf.ticket_id} {wf.ticket_issue_type}
                            </button>
                          )}
                        </p>
                      </div>
                      {wf.has_overdue && (
                        <Badge variant="error" className="hidden sm:inline-flex">
                          {wf.workflow_sla_breached ? 'SLA breached' : 'Overdue'}
                        </Badge>
                      )}
                      <div className="hidden w-32 shrink-0 sm:block">
                        <div className="h-1.5 overflow-hidden rounded-full bg-ink/[0.07]">
                          <div
                            className={cn('h-full rounded-full', wf.status === 'completed' ? 'bg-emerald-500' : 'bg-cobalt')}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                      <span className="w-12 shrink-0 text-right font-mono text-[11px] tabular-nums text-muted">
                        {done}/{total}
                      </span>
                    </div>

                    {isExpanded && (
                      <div className="border-t border-line bg-paper/50 px-5 py-4">
                        <WorkflowChecklist workflow={wf} onUpdate={load} variant="embedded" />
                      </div>
                    )}
                  </motion.li>
                );
              })}
            </AnimatePresence>
          </ul>
        )}
      </section>

      {showStartModal && createPortal(
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/30 p-4 backdrop-blur-[2px] dark:bg-black/60">
          <motion.div
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            className="w-full max-w-lg"
          >
            <Card className="overflow-hidden p-6 shadow-float">
              <div className="flex items-center justify-between mb-1">
                <h2 className="text-lg font-semibold tracking-tight text-ink">Start a workflow</h2>
                <button
                  type="button"
                  onClick={() => setShowStartModal(false)}
                  aria-label="Close"
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-muted hover:bg-ink/[0.05] hover:text-ink"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <p className="mb-5 text-sm text-muted">
                Pick a playbook and, if you like, link the request it belongs to.
              </p>

              {startError && <p className="text-sm text-red-600 dark:text-red-400 mb-3">{startError}</p>}

              <label className="mb-1.5 block text-[13px] font-medium text-ink">
                Playbook
              </label>
              <select
                value={selectedTemplateId}
                onChange={(e) => setSelectedTemplateId(e.target.value)}
                className="input-enterprise mb-3 text-sm"
              >
                {templates.length === 0 && <option value="">No templates available</option>}
                {templates.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name} ({t.step_count ?? t.steps?.length ?? 0} steps)
                  </option>
                ))}
              </select>

              {selectedTemplate && (
                <div className="rounded-lg border border-line bg-paper p-3 mb-4">
                  <div className="flex flex-wrap items-center gap-2 mb-2">
                    {selectedTemplate.trigger_category ? (
                      <Badge variant="primary" className="gap-1 text-[10px]">
                        <Zap className="w-3 h-3" />
                        Auto on {selectedTemplate.trigger_category.replace(/_/g, ' ')}
                      </Badge>
                    ) : (
                      <Badge variant="secondary" className="text-[10px]">Manual start</Badge>
                    )}
                    <span className="text-[10px] text-muted">
                      {selectedTemplate.step_count ?? selectedTemplate.steps?.length ?? 0} steps
                    </span>
                  </div>
                  {(selectedTemplate.steps || []).slice(0, 4).map((step, i) => (
                    <div key={i} className="flex items-center gap-2 text-xs text-muted py-0.5">
                      <span className="w-5 h-5 rounded-full bg-surface border border-line flex items-center justify-center text-[10px] font-medium shrink-0">
                        {i + 1}
                      </span>
                      <span className="truncate">{step.title}</span>
                      <ChevronRight className="w-3 h-3 text-muted/50 shrink-0 ml-auto" aria-hidden />
                    </div>
                  ))}
                  {(selectedTemplate.steps?.length || 0) > 4 && (
                    <p className="text-[10px] text-muted mt-1 pl-7">
                      +{selectedTemplate.steps.length - 4} more
                    </p>
                  )}
                </div>
              )}

              <label className="mb-1.5 block text-[13px] font-medium text-ink">
                Link a request (optional)
              </label>
              <div className="relative mb-5">
                <input
                  type="text"
                  value={ticketQuery}
                  onChange={(e) => handleTicketQueryChange(e.target.value)}
                  onFocus={() => setShowTicketDropdown(true)}
                  onBlur={() => setTimeout(() => setShowTicketDropdown(false), 150)}
                  placeholder="Search by request # or title…"
                  className="input-enterprise text-sm"
                />
                {showTicketDropdown && ticketMatches.length > 0 && (
                  <div
                    role="listbox"
                    className="absolute z-10 mt-1 w-full max-h-48 overflow-y-auto rounded-lg border border-line bg-surface shadow-float"
                  >
                    {ticketMatches.map((t) => (
                      <button
                        type="button"
                        key={t.ticket_id ?? t.id}
                        role="option"
                        onClick={() => handlePickTicket(t)}
                        className="w-full text-left px-3 py-2 text-sm hover:bg-ink/[0.04] text-ink"
                      >
                        #{t.ticket_id ?? t.id} · {t.issue_type || 'Untitled'}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex justify-between items-center gap-2">
                <Link
                  to="/automation/playbooks"
                  className="text-xs text-cobalt dark:text-cobalt-soft hover:underline"
                  onClick={() => setShowStartModal(false)}
                >
                  Manage playbooks
                </Link>
                <div className="flex gap-2">
                  <Button variant="ghost" size="sm" onClick={() => setShowStartModal(false)}>
                    Cancel
                  </Button>
                  <Button variant="primary" size="sm" loading={starting} disabled={!selectedTemplateId} onClick={handleStart}>
                    Start workflow
                  </Button>
                </div>
              </div>
            </Card>
          </motion.div>
        </div>,
        document.body
      )}
    </div>
  );
};

export default Workflows;

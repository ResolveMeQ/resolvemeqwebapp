import React, { useEffect, useRef, useState } from 'react';
import { AlertTriangle, Check, Minus, RefreshCw, Shield } from 'lucide-react';
import Button from '../components/ui/Button';
import { cn } from '../utils/cn';
import { api } from '../services/api';
import { createWorkspaceGate, isAbortError } from '../utils/workspaceRequest';
import { AUTONOMY_REVIEWED_KEY } from '../components/SetupChecklist';
import {
  MODE_LABELS,
  MODE_SENTENCES,
  actionLabel,
  autonomousConfirmCopy,
  killSwitchCopy,
} from '../utils/autonomyCopy';

const MODE_DOT = { off: 'bg-gray-400', supervised: 'bg-amber-500', autonomous: 'bg-emerald-500' };

const AutonomyPolicies = ({ activeTeamId }) => {
  const gateRef = useRef(null);
  if (!gateRef.current) gateRef.current = createWorkspaceGate();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [policies, setPolicies] = useState([]);
  const [performance, setPerformance] = useState(null);
  const [settings, setSettings] = useState(null);
  const [capabilities, setCapabilities] = useState(null);
  const [savingId, setSavingId] = useState(null);
  const [confirmPolicy, setConfirmPolicy] = useState(null);

  const load = async () => {
    const req = gateRef.current.begin(activeTeamId || null);
    const opts = { signal: req.signal };
    setLoading(true);
    setError(null);
    if (req.teamChanged) {
      setPolicies([]);
      setPerformance(null);
      setSettings(null);
    }
    try {
      const [list, caps, set] = await Promise.all([
        api.policies.list(activeTeamId, opts),
        api.policies.capabilities(),
        api.policies.getSettings(activeTeamId, opts),
      ]);
      if (!req.isCurrent()) return;
      setPolicies(list.policies || []);
      setPerformance(list.performance || null);
      setCapabilities(caps);
      setSettings(set);
      try {
        localStorage.setItem(AUTONOMY_REVIEWED_KEY, '1');
      } catch {
        /* ignore */
      }
    } catch (err) {
      if (isAbortError(err) || !req.isCurrent()) return;
      setError(err?.message || 'Failed to load autonomy policies');
    } finally {
      if (req.isCurrent()) setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTeamId]);

  const setMode = async (policy, mode) => {
    setSavingId(policy.id);
    setConfirmPolicy(null);
    try {
      const updated = await api.policies.update(policy.id, { mode }, activeTeamId);
      setPolicies((prev) => prev.map((p) => (p.id === policy.id ? updated : p)));
      await load();
    } catch (err) {
      setError(err?.message || 'Failed to update policy');
    } finally {
      setSavingId(null);
    }
  };

  const requestMode = (policy, mode) => {
    if (mode === policy.mode) return;
    if (mode === 'autonomous') {
      setConfirmPolicy(policy);
      return;
    }
    setMode(policy, mode);
  };

  const demote = async (policy) => {
    setSavingId(policy.id);
    try {
      const updated = await api.policies.demote(policy.id, activeTeamId);
      setPolicies((prev) => prev.map((p) => (p.id === policy.id ? updated : p)));
    } catch (err) {
      setError(err?.message || 'Failed to demote');
    } finally {
      setSavingId(null);
    }
  };

  const toggleKill = async () => {
    try {
      const next = !(settings?.kill_switch);
      const res = await api.policies.updateSettings({ kill_switch: next }, activeTeamId);
      setSettings((s) => ({ ...s, kill_switch: res.kill_switch }));
    } catch (err) {
      setError(err?.message || 'Failed to update kill switch');
    }
  };

  const perfFor = (actionType) =>
    (performance?.actions || []).find((a) => a.action_type === actionType);

  const kill = killSwitchCopy(Boolean(settings?.kill_switch));

  const modes = ['off', 'supervised', 'autonomous'];
  const providers = capabilities?.providers ? Object.keys(capabilities.providers) : [];

  return (
    <div className="space-y-6">
      {settings?.global_kill_switch && (
        <div className="flex gap-2 rounded-xl border border-amber-500/30 bg-amber-500/[0.07] px-4 py-3 text-sm text-ink">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
          {kill.globalBanner}
        </div>
      )}
      {settings?.kill_switch && !settings?.global_kill_switch && (
        <div className="flex gap-2 rounded-xl border border-amber-500/30 bg-amber-500/[0.07] px-4 py-3 text-sm text-ink">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
          {kill.banner}
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-red-500/25 bg-red-500/[0.06] px-4 py-3 text-sm text-ink" role="alert">
          {error}
        </div>
      )}

      <section className="panel flex flex-wrap items-center justify-between gap-4 p-5">
        <div className="flex min-w-0 items-start gap-3">
          <span
            aria-hidden
            className={cn(
              'mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg',
              settings?.kill_switch ? 'bg-red-500/10 text-red-600' : 'bg-emerald-500/10 text-emerald-600'
            )}
          >
            <Shield className="h-4 w-4" />
          </span>
          <div className="min-w-0">
            <p className="type-eyebrow flex items-center gap-2">
              <span aria-hidden className={cn('dot', settings?.kill_switch ? 'bg-red-500' : 'bg-emerald-500')} />
              {settings?.kill_switch ? 'Directory actions stopped' : 'Directory actions allowed'}
            </p>
            <h2 className="mt-1.5 text-[15px] font-semibold text-ink">{kill.title}</h2>
            <p className="mt-1 text-sm text-muted">{kill.body}</p>
          </div>
        </div>
        <Button variant={settings?.kill_switch ? 'primary' : 'danger'} size="sm" onClick={toggleKill}>
          {kill.button}
        </Button>
      </section>

      <section className="panel overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-4">
          <div>
            <h2 className="text-[15px] font-semibold text-ink">Actions the AI can take</h2>
            <p className="mt-0.5 text-[13px] text-muted">Each action starts supervised. Turn one up only when its record earns it.</p>
          </div>
          <Button variant="ghost" size="sm" className="gap-1.5" onClick={load} loading={loading}>
            <RefreshCw className="h-4 w-4" />
            Refresh
          </Button>
        </div>

        <dl className="grid gap-px border-b border-line bg-line sm:grid-cols-3">
          {modes.map((mode) => (
            <div key={mode} className="bg-paper/60 px-5 py-3">
              <dt className="type-eyebrow flex items-center gap-2">
                <span aria-hidden className={cn('dot', MODE_DOT[mode])} />
                {MODE_LABELS[mode]}
              </dt>
              <dd className="mt-1 text-[13px] leading-relaxed text-muted">{MODE_SENTENCES[mode]}</dd>
            </div>
          ))}
        </dl>

        {loading && policies.length === 0 ? (
          <div className="space-y-3 p-5">
            {[0, 1, 2].map((k) => (
              <div key={k} className="h-12 animate-pulse rounded-lg bg-ink/[0.05]" />
            ))}
          </div>
        ) : policies.length === 0 ? (
          <p className="px-5 py-10 text-center text-sm text-muted">No actions are set up for this workspace yet.</p>
        ) : (
          <ul className="divide-y divide-line">
            {policies.map((policy) => {
              const perf = perfFor(policy.action_type);
              const saving = savingId === policy.id;
              return (
                <li key={policy.id} className="flex flex-col gap-3 px-5 py-4 lg:flex-row lg:items-center lg:justify-between">
                  <div className="min-w-0">
                    <p className="flex items-center gap-2 text-sm font-medium text-ink">
                      <span aria-hidden className={cn('dot', MODE_DOT[policy.mode] || 'bg-gray-400')} />
                      {actionLabel(policy.action_type)}
                    </p>
                    <p className="mt-1 font-mono text-[11px] text-muted">
                      {policy.max_per_hour}/hr · {policy.max_per_day}/day
                      {policy.business_hours_only ? ' · business hours only' : ''}
                      {perf ? ` · ${perf.sample_size} runs` : ''}
                      {perf?.success_rate != null ? ` · ${(perf.success_rate * 100).toFixed(1)}% success` : ''}
                    </p>
                    {perf && (
                      <p className="mt-1 text-[13px] text-muted">
                        {perf.eligible_for_autonomous
                          ? 'Eligible for autonomous. You still have to turn it on.'
                          : `Autonomous unlocks after ${perf.min_sample_size} runs at ${(perf.eligibility_success_rate * 100).toFixed(0)}% success.`}
                      </p>
                    )}
                    {policy.demotion_reason && (
                      <p className="mt-1 text-[13px] text-amber-700 dark:text-amber-300">{policy.demotion_reason}</p>
                    )}
                  </div>

                  <div className="flex shrink-0 flex-wrap items-center gap-2">
                    <div role="radiogroup" aria-label={`Mode for ${actionLabel(policy.action_type)}`} className="inline-flex rounded-lg border border-line bg-paper p-0.5">
                      {modes.map((mode) => {
                        const active = policy.mode === mode;
                        const locked = mode === 'autonomous' && perf && !perf.eligible_for_autonomous && policy.mode !== 'autonomous';
                        return (
                          <button
                            key={mode}
                            type="button"
                            role="radio"
                            aria-checked={active}
                            disabled={saving || locked}
                            title={locked ? 'Not eligible yet' : undefined}
                            onClick={() => requestMode(policy, mode)}
                            className={cn(
                              'h-7 rounded-md px-3 text-[13px] font-medium transition-colors disabled:cursor-not-allowed',
                              active ? 'bg-surface text-ink shadow-panel ring-1 ring-line' : 'text-muted hover:text-ink',
                              locked && 'opacity-40'
                            )}
                          >
                            {MODE_LABELS[mode]}
                          </button>
                        );
                      })}
                    </div>
                    {policy.mode === 'autonomous' && (
                      <Button size="sm" variant="ghost" onClick={() => demote(policy)} loading={saving}>
                        Demote
                      </Button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {confirmPolicy && (
        <div className="panel p-5 ring-2 ring-cobalt/30" role="dialog" aria-labelledby="autonomous-confirm-title">
          <h2 id="autonomous-confirm-title" className="text-[15px] font-semibold text-ink">
            Turn on autonomous for {actionLabel(confirmPolicy.action_type)}?
          </h2>
          <p className="mt-2 text-sm text-muted">{autonomousConfirmCopy(confirmPolicy.action_type)}</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Button variant="secondary" size="sm" onClick={() => setConfirmPolicy(null)} disabled={savingId === confirmPolicy.id}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" onClick={() => setMode(confirmPolicy, 'autonomous')} loading={savingId === confirmPolicy.id}>
              Turn on autonomous
            </Button>
          </div>
        </div>
      )}

      {providers.length > 0 && (
        <section className="panel overflow-hidden">
          <div className="border-b border-line px-5 py-4">
            <h2 className="text-[15px] font-semibold text-ink">What each directory supports</h2>
            <p className="mt-0.5 text-[13px] text-muted">Unsupported actions are blocked in code and in the app, never simulated.</p>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead className="bg-paper/60">
                <tr>
                  <th className="type-eyebrow px-5 py-2.5 text-left font-normal">Action</th>
                  {providers.map((p) => (
                    <th key={p} className="type-eyebrow px-4 py-2.5 text-center font-normal">{p.replace(/_/g, ' ')}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {(capabilities.action_types || []).map((a) => (
                  <tr key={a.value}>
                    <td className="px-5 py-2.5 text-ink">{a.label}</td>
                    {providers.map((p) => (
                      <td key={p} className="px-4 py-2.5 text-center">
                        {capabilities.providers[p][a.value] ? (
                          <Check className="mx-auto h-4 w-4 text-emerald-600" aria-label="Supported" />
                        ) : (
                          <Minus className="mx-auto h-4 w-4 text-muted/60" aria-label="Not supported" />
                        )}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {capabilities?.notes && Object.keys(capabilities.notes).length > 0 && (
            <div className="border-t border-line px-5 py-4 space-y-2">
              <p className="type-eyebrow text-muted">Honesty notes</p>
              {providers.map((p) =>
                Object.entries(capabilities.notes[p] || {}).map(([action, note]) => (
                  <p key={`${p}-${action}`} className="text-[13px] text-muted">
                    <span className="font-medium text-ink">{p.replace(/_/g, ' ')}</span>
                    {' · '}
                    {actionLabel(action) || action}
                    {': '}
                    {note}
                  </p>
                ))
              )}
            </div>
          )}
        </section>
      )}
    </div>
  );
};

export default AutonomyPolicies;

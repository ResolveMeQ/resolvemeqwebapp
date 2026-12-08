import React, { useEffect, useRef, useState } from 'react';
import { AlertTriangle, RefreshCw, Shield } from 'lucide-react';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import Badge from '../components/ui/Badge';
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

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900 dark:text-white tracking-tight">
            Autonomy policies
          </h1>
          <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
            Directory actions stay supervised until you change them. Autonomous mode is never turned on by itself.
          </p>
        </div>
        <Button variant="ghost" size="sm" onClick={load} loading={loading}>
          <RefreshCw className="w-4 h-4 mr-2" />
          Refresh
        </Button>
      </div>

      {settings?.global_kill_switch && (
        <div className="rounded-lg border border-amber-300 bg-amber-50 dark:bg-amber-900/20 px-4 py-3 text-sm text-amber-900 dark:text-amber-100 flex gap-2">
          <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
          {kill.globalBanner}
        </div>
      )}
      {settings?.kill_switch && !settings?.global_kill_switch && (
        <div className="rounded-lg border border-amber-300 bg-amber-50 dark:bg-amber-900/20 px-4 py-3 text-sm text-amber-900 dark:text-amber-100 flex gap-2">
          <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
          {kill.banner}
        </div>
      )}

      {error && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
          {error}
        </div>
      )}

      <Card>
        <div className="p-6 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <Shield className="w-5 h-5 text-gray-400 mt-0.5" />
            <div>
              <div className="font-medium text-gray-900 dark:text-white">{kill.title}</div>
              <div className="text-sm text-gray-500 mt-1">
                {kill.body}
              </div>
            </div>
          </div>
          <Button variant={settings?.kill_switch ? 'primary' : 'outline'} size="sm" onClick={toggleKill}>
            {kill.button}
          </Button>
        </div>
      </Card>

      {loading ? (
        <div className="text-sm text-gray-500">Loading policies…</div>
      ) : (
        <div className="space-y-3">
          {policies.map((policy) => {
            const perf = perfFor(policy.action_type);
            return (
              <Card key={policy.id}>
                <div className="p-5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="font-medium text-gray-900 dark:text-white">
                        {actionLabel(policy.action_type)}
                      </div>
                      <div className="text-sm text-gray-600 dark:text-gray-400 mt-2 space-y-1">
                        <p>Off: {MODE_SENTENCES.off}</p>
                        <p>Supervised: {MODE_SENTENCES.supervised}</p>
                        <p>Autonomous: {MODE_SENTENCES.autonomous}</p>
                      </div>
                      <div className="text-xs text-gray-500 mt-1">
                        Limits: {policy.max_per_hour}/hr · {policy.max_per_day}/day
                        {policy.business_hours_only ? ' · business hours only' : ''}
                      </div>
                    </div>
                    <Badge variant={policy.mode === 'autonomous' ? 'success' : policy.mode === 'off' ? 'secondary' : 'warning'}>
                      {MODE_LABELS[policy.mode] || policy.mode}
                    </Badge>
                  </div>

                  {perf && (
                    <p className="text-sm text-gray-600 dark:text-gray-400">
                      {perf.sample_size} supervised/autonomous runs in window
                      {perf.success_rate != null ? ` · ${(perf.success_rate * 100).toFixed(1)}% success` : ''}
                      {perf.eligible_for_autonomous
                        ? ' · eligible for autonomous. You still have to turn it on.'
                        : ` · need at least ${perf.min_sample_size} runs at ${(perf.eligibility_success_rate * 100).toFixed(0)}% success`}
                    </p>
                  )}

                  {policy.demotion_reason && (
                    <p className="text-xs text-amber-700 dark:text-amber-300">{policy.demotion_reason}</p>
                  )}

                  <div className="flex flex-wrap gap-2">
                    {['off', 'supervised', 'autonomous'].map((mode) => (
                      <Button
                        key={mode}
                        size="sm"
                        variant={policy.mode === mode ? 'primary' : 'outline'}
                        loading={savingId === policy.id}
                        disabled={mode === 'autonomous' && perf && !perf.eligible_for_autonomous && policy.mode !== 'autonomous'}
                        onClick={() => requestMode(policy, mode)}
                      >
                        {MODE_LABELS[mode]}
                      </Button>
                    ))}
                    {policy.mode === 'autonomous' && (
                      <Button size="sm" variant="ghost" onClick={() => demote(policy)} loading={savingId === policy.id}>
                        Demote to supervised
                      </Button>
                    )}
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {confirmPolicy && (
        <div className="rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 p-5" role="dialog" aria-labelledby="autonomous-confirm-title">
          <h2 id="autonomous-confirm-title" className="text-base font-medium text-gray-900 dark:text-white">
            Turn on autonomous for {actionLabel(confirmPolicy.action_type)}?
          </h2>
          <p className="text-sm text-gray-600 dark:text-gray-400 mt-2">
            {autonomousConfirmCopy(confirmPolicy.action_type)}
          </p>
          <div className="flex flex-wrap gap-2 mt-4">
            <Button variant="outline" size="sm" onClick={() => setConfirmPolicy(null)} disabled={savingId === confirmPolicy.id}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" onClick={() => setMode(confirmPolicy, 'autonomous')} loading={savingId === confirmPolicy.id}>
              Turn on autonomous
            </Button>
          </div>
        </div>
      )}

      {capabilities?.providers && (
        <Card>
          <div className="p-6">
            <h2 className="text-sm font-medium text-gray-900 dark:text-white mb-3">Provider capabilities</h2>
            <p className="text-xs text-gray-500 mb-3">Unsupported actions are blocked in code and UI — never simulated.</p>
            <div className="overflow-x-auto text-xs">
              <table className="min-w-full">
                <thead>
                  <tr className="text-left text-gray-500">
                    <th className="py-1 pr-4">Action</th>
                    {Object.keys(capabilities.providers).map((p) => (
                      <th key={p} className="py-1 pr-4">{p}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {(capabilities.action_types || []).map((a) => (
                    <tr key={a.value} className="border-t border-gray-100 dark:border-gray-800">
                      <td className="py-1 pr-4 text-gray-800 dark:text-gray-200">{a.label}</td>
                      {Object.keys(capabilities.providers).map((p) => (
                        <td key={p} className="py-1 pr-4">
                          {capabilities.providers[p][a.value] ? 'yes' : 'no'}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </Card>
      )}
    </div>
  );
};

export default AutonomyPolicies;

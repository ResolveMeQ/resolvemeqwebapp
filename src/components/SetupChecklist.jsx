import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, Circle } from 'lucide-react';
import Card from './ui/Card';
import Button from './ui/Button';
import { api } from '../services/api';
import { buildSetupSteps, setupIsComplete } from '../utils/setupSteps';
import { isAbortError } from '../utils/workspaceRequest';

export const CHECKLIST_DISMISSED_KEY = 'resolvemeq_setup_checklist_dismissed_v1';
export const AUTONOMY_REVIEWED_KEY = 'resolvemeq_setup_autonomy_reviewed_v1';
export const SHOW_CHECKLIST_EVENT = 'resolvemeq:show-setup-checklist';

function readFlag(key) {
  try {
    return localStorage.getItem(key) === '1';
  } catch {
    return false;
  }
}

async function loadSignals(teamId, signal) {
  if (!teamId) {
    return {
      mspEnabled: false,
      clientCount: 0,
      channelConnected: false,
      directoryConnected: false,
      policyModes: [],
    };
  }
  const opts = { signal };
  const [msp, slack, teams, email, okta, google, microsoft, policies] = await Promise.all([
    api.msp.status().catch(() => null),
    api.integrations.slackStatus(teamId).catch(() => null),
    api.integrations.teamsStatus(teamId).catch(() => null),
    api.integrations.emailInboxStatus(teamId).catch(() => null),
    api.integrations.oktaStatus(teamId).catch(() => null),
    api.integrations.googleWorkspaceStatus(teamId).catch(() => null),
    api.integrations.microsoft365Status(teamId).catch(() => null),
    api.policies.list(teamId, opts).catch(() => null),
  ]);
  let clientCount = 0;
  if (msp?.enabled && msp?.hub?.id) {
    const dash = await api.msp.dashboard(msp.hub.id).catch(() => null);
    clientCount = Array.isArray(dash?.clients) ? dash.clients.length : 0;
  }
  const modes = Array.isArray(policies?.policies) ? policies.policies.map((p) => p.mode) : [];
  return {
    mspEnabled: Boolean(msp?.enabled),
    clientCount,
    channelConnected: Boolean(slack?.connected || teams?.connected || email?.inbox?.enabled),
    directoryConnected: Boolean(okta?.connected || google?.connected || microsoft?.connected),
    policyModes: modes,
  };
}

const SetupChecklist = ({ activeTeamId, activeTeamName }) => {
  const [dismissed, setDismissed] = useState(() => readFlag(CHECKLIST_DISMISSED_KEY));
  const [reviewed, setReviewed] = useState(() => readFlag(AUTONOMY_REVIEWED_KEY));
  const [signals, setSignals] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const onShow = () => {
      try {
        localStorage.removeItem(CHECKLIST_DISMISSED_KEY);
      } catch {
        /* ignore */
      }
      setDismissed(false);
      setReviewed(readFlag(AUTONOMY_REVIEWED_KEY));
    };
    window.addEventListener(SHOW_CHECKLIST_EVENT, onShow);
    return () => window.removeEventListener(SHOW_CHECKLIST_EVENT, onShow);
  }, []);

  const refresh = useCallback(async (controller) => {
    setLoading(true);
    try {
      const next = await loadSignals(activeTeamId, controller.signal);
      if (!controller.signal.aborted) setSignals(next);
    } catch (error) {
      if (!isAbortError(error) && !controller.signal.aborted) setSignals(null);
    } finally {
      if (!controller.signal.aborted) setLoading(false);
    }
  }, [activeTeamId]);

  useEffect(() => {
    if (dismissed) return undefined;
    const controller = new AbortController();
    setSignals(null);
    refresh(controller);
    return () => controller.abort();
  }, [dismissed, refresh]);

  if (dismissed) return null;

  const steps = buildSetupSteps({
    teamId: activeTeamId,
    teamName: activeTeamName,
    mspEnabled: signals?.mspEnabled,
    clientCount: signals?.clientCount,
    channelConnected: signals?.channelConnected,
    directoryConnected: signals?.directoryConnected,
    autonomyReviewed: reviewed,
    policyModes: signals?.policyModes,
  });

  if (signals && setupIsComplete(steps)) return null;

  return (
    <Card className="p-5 border-gray-200 dark:border-gray-800">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-gray-900 dark:text-white">Set up this workspace</h2>
          <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
            Five steps before a request can be handled. Each one is marked from the workspace, not from a guess.
          </p>
        </div>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => {
            try {
              localStorage.setItem(CHECKLIST_DISMISSED_KEY, '1');
            } catch {
              /* ignore */
            }
            setDismissed(true);
          }}
        >
          Dismiss
        </Button>
      </div>
      {loading && !signals ? (
        <p className="mt-4 text-sm text-gray-500">Checking what is already connected…</p>
      ) : (
        <ol className="mt-4 space-y-3">
          {steps.map((step) => (
            <li key={step.id} className="flex gap-3">
              {step.done ? (
                <Check className="w-4 h-4 mt-0.5 text-green-600 shrink-0" aria-hidden />
              ) : (
                <Circle className="w-4 h-4 mt-0.5 text-gray-400 shrink-0" aria-hidden />
              )}
              <div className="min-w-0">
                <p className="text-sm font-medium text-gray-900 dark:text-white">
                  {step.title}
                  <span className="sr-only">{step.done ? ', done' : ', not done'}</span>
                </p>
                <p className="text-sm text-gray-600 dark:text-gray-400 mt-0.5">{step.detail}</p>
                {!step.done && (
                  <Link to={step.href} className="inline-block mt-1 text-sm font-medium text-primary-700 dark:text-primary-300 hover:underline">
                    {step.action}
                  </Link>
                )}
              </div>
            </li>
          ))}
        </ol>
      )}
    </Card>
  );
};

export default SetupChecklist;

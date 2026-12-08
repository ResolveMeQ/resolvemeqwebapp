/** Pure checklist state. Done flags come from API data the caller already loaded. */

export function buildSetupSteps({
  teamId = null,
  teamName = '',
  mspEnabled = false,
  clientCount = 0,
  channelConnected = false,
  directoryConnected = false,
  autonomyReviewed = false,
  policyModes = [],
} = {}) {
  const uniqueModes = [...new Set(policyModes.filter(Boolean))];
  const modeLine = uniqueModes.length === 0
    ? 'Directory actions stay supervised until you change them.'
    : uniqueModes.length === 1 && uniqueModes[0] === 'supervised'
      ? 'Directory actions are supervised until you change them.'
      : `Current dial: ${uniqueModes.join(', ')}.`;

  return [
    {
      id: 'workspace',
      title: 'Workspace',
      done: Boolean(teamId),
      detail: teamId
        ? `Using ${teamName || 'your workspace'}. Sign-up created this from your company name.`
        : 'Create a workspace on Teams. Sign-up does this when a company name is provided.',
      href: '/teams',
      action: teamId ? 'Review workspace' : 'Create workspace',
    },
    {
      id: 'client',
      title: 'Client workspace',
      done: Boolean(mspEnabled && clientCount > 0),
      detail: 'MSP mode puts each customer on their own workspace, with their own tickets and connectors.',
      href: '/teams',
      action: mspEnabled ? 'Add a client' : 'Enable MSP mode',
    },
    {
      id: 'channel',
      title: 'Channel',
      done: Boolean(channelConnected),
      detail: 'Connect Slack, Microsoft Teams, or an email inbox so a request can arrive.',
      href: '/settings/integrations',
      action: 'Connect a channel',
    },
    {
      id: 'directory',
      title: 'Directory',
      done: Boolean(directoryConnected),
      detail: 'Connect Okta, Google Workspace, or Microsoft 365 before any account action can run.',
      href: '/settings/integrations',
      action: 'Connect a directory',
    },
    {
      id: 'autonomy',
      title: 'Autonomy',
      done: Boolean(autonomyReviewed),
      detail: modeLine,
      href: '/settings/autonomy',
      action: 'Review autonomy',
    },
  ];
}

export function setupIsComplete(steps) {
  return Array.isArray(steps) && steps.length > 0 && steps.every((step) => step.done);
}

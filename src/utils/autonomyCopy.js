export const MODE_LABELS = {
  off: 'Off',
  supervised: 'Supervised',
  autonomous: 'Autonomous',
};

export const MODE_SENTENCES = {
  off: 'This action does not run.',
  supervised: 'A person confirms it, and the account must pass identity verification.',
  autonomous:
    'After identity verification, it can run without a separate confirm. Privileged accounts still wait for a person when that rule is on.',
};

const EXECUTION_REASONS = {
  global_kill_switch: 'Directory actions are stopped for the whole platform.',
  team_kill_switch: 'Directory actions are stopped for this workspace.',
  policy_off: 'This action is off.',
  supervised_confirm_required: 'A person must confirm this action.',
  identity_verification_required: 'Identity verification is required.',
  privileged_target_requires_human: 'This account needs a person to confirm.',
  outside_business_hours: 'This action only runs during business hours.',
  max_per_hour_exceeded: 'The hourly limit for this action has been reached.',
  max_per_day_exceeded: 'The daily limit for this action has been reached.',
  provider_not_allowed: 'This directory is not allowed for this action.',
  unsupported_provider_action: 'This directory cannot run this action.',
  unknown_action_mapping: 'This action is not covered by a directory policy.',
  team_required: 'No workspace is set.',
};

export const STATUS_LABELS = {
  blocked: 'Blocked',
  failed: 'Failed',
  success: 'Ran',
  postcheck_failed: 'Ran, then the check failed',
  rolled_back: 'Rolled back',
};

export function actionLabel(actionType) {
  const words = String(actionType || '').replace(/_/g, ' ').trim();
  if (!words) return 'This action';
  return words.charAt(0).toUpperCase() + words.slice(1);
}

export function autonomousConfirmCopy(actionType) {
  const label = actionLabel(actionType);
  return `After the person’s identity is verified, ${label} can run without a separate confirm. Privileged accounts still wait for a person when that rule is on. The kill switch stops directory actions. This change is refused until the action has enough successful runs.`;
}

export function executionReason(message) {
  const text = String(message || '').trim();
  if (!text) return '';
  return EXECUTION_REASONS[text] || text;
}

export const REQUEST_PATH = [
  {
    title: 'Verify',
    body: 'Identity is checked before a directory action runs.',
  },
  {
    title: 'Dial',
    body: 'Off does not run. Supervised waits for a person. Autonomous can run after that check.',
  },
  {
    title: 'Check',
    body: 'After an action runs, the fix is checked.',
  },
  {
    title: 'Ledger',
    body: 'A reply is a confirmation. Silence after the verification window is counted separately.',
  },
];

export function proofWindow(now = new Date()) {
  const to = new Date(now);
  const from = new Date(now);
  from.setDate(from.getDate() - 30);
  const day = (value) => value.toISOString().slice(0, 10);
  return { from: day(from), to: day(to) };
}

export function ledgerCounts(report) {
  if (!report || typeof report !== 'object') return null;
  const confirmed = Number(report.ai_closed_and_confirmed);
  const silence = Number(report.ai_closed_auto_confirmed_by_silence);
  return {
    confirmed: Number.isFinite(confirmed) ? confirmed : 0,
    silence: Number.isFinite(silence) ? silence : 0,
  };
}

export function killSwitchCopy(on) {
  return {
    title: 'Kill switch',
    body: 'Stops every directory action for this workspace, including a supervised confirm.',
    button: on ? 'Directory actions are stopped' : 'Stop directory actions',
    banner: on
      ? 'Directory actions for this workspace are stopped. Turn the kill switch off before a person can confirm one.'
      : '',
    globalBanner:
      'Directory actions are stopped for the whole platform. This is set by operators and is not a button here.',
  };
}

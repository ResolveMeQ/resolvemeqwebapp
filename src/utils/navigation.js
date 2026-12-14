/**
 * App navigation: six places, in the order a request moves through the product.
 * Sections with more than one page show tabs (SECTION_TABS); old URLs redirect (LEGACY_REDIRECTS).
 */

export const PRIMARY_NAV = [
  { id: 'home', label: 'Home', href: '/', icon: 'Home' },
  { id: 'requests', label: 'Requests', href: '/tickets', icon: 'Ticket' },
  { id: 'support-queue', label: 'Support queue', href: '/escalation-queue', icon: 'AlertTriangle', staffOnly: true },
  { id: 'automation', label: 'Automation', href: '/automation', icon: 'Zap' },
  { id: 'proof', label: 'Proof', href: '/proof', icon: 'FileBarChart' },
  { id: 'connect', label: 'Connect', href: '/connect', icon: 'Plug' },
  { id: 'workspace', label: 'Workspace', href: '/workspace', icon: 'Users' },
];

export const SECONDARY_NAV = [
  { id: 'knowledge-base', label: 'Knowledge base', href: '/knowledge-base', icon: 'BookOpen' },
];

/** Section title shown above the tabs. */
export const SECTION_TITLES = {
  automation: 'Automation',
  proof: 'Proof',
  workspace: 'Workspace',
};

/** Tabs per section; the description is the line under the section title for that tab. */
export const SECTION_TABS = {
  automation: [
    {
      id: 'autonomy',
      label: 'Autonomy',
      href: '/automation/autonomy',
      description: 'What the AI may do without a person. Everything stays supervised until you change it.',
    },
    {
      id: 'playbooks',
      label: 'Playbooks',
      href: '/automation/playbooks',
      description: 'Multi-step processes such as onboarding and offboarding. Start them by hand or from a ticket category.',
    },
    {
      id: 'running',
      label: 'Running',
      href: '/automation/running',
      description: 'Playbooks in progress and the steps still open.',
    },
    {
      id: 'rules',
      label: 'Rules',
      href: '/automation/rules',
      description: 'When something happens, do something: start a playbook, assign a request, and more.',
    },
  ],
  proof: [
    {
      id: 'report',
      label: 'Report',
      href: '/proof',
      description: 'What the AI closed and whether it stayed closed, from the resolution ledger.',
    },
    {
      id: 'analytics',
      label: 'Analytics',
      href: '/proof/analytics',
      description: 'Volume, resolution time, and confidence trends for this workspace.',
    },
  ],
  workspace: [
    { id: 'teams', label: 'Teams & clients', href: '/workspace/teams', description: 'Workspaces you own or belong to, invitations, and MSP clients.' },
    { id: 'people', label: 'People', href: '/workspace/people', description: 'Everyone in this workspace and what they can do.' },
    { id: 'billing', label: 'Billing', href: '/workspace/billing', description: 'Your plan, usage, and invoices.' },
    { id: 'settings', label: 'Settings', href: '/workspace/settings', description: 'Your profile, notifications, security, and appearance.' },
  ],
};

/** Old path → new path. Query strings and hashes are carried over by the redirect. */
export const LEGACY_REDIRECTS = {
  '/workflows': '/automation/running',
  '/workflows/templates': '/automation/playbooks',
  '/automation/playbooks/templates': '/automation/playbooks',
  '/settings/automation': '/automation/rules',
  '/settings/autonomy': '/automation/autonomy',
  '/analytics': '/proof/analytics',
  '/reports': '/proof',
  '/teams': '/workspace/teams',
  '/users': '/workspace/people',
  '/billing': '/workspace/billing',
  '/settings': '/workspace/settings',
  '/settings/integrations': '/connect',
};

function trimPath(pathname) {
  const p = String(pathname || '/').split(/[?#]/)[0];
  return p.length > 1 ? p.replace(/\/+$/, '') : '/';
}

function under(path, prefix) {
  return path === prefix || path.startsWith(`${prefix}/`);
}

/** Which sidebar item is active for a path. */
export function activeNavId(pathname) {
  const path = trimPath(pathname);
  if (path === '/') return 'home';
  if (under(path, '/tickets')) return 'requests';
  if (under(path, '/escalation-queue')) return 'support-queue';
  if (under(path, '/knowledge-base')) return 'knowledge-base';
  for (const id of ['automation', 'proof', 'connect', 'workspace']) {
    if (under(path, `/${id}`)) return id;
  }
  return 'home';
}

/** Which tab inside a section is active; the longest matching tab href wins. */
export function activeSectionTab(section, pathname) {
  const path = trimPath(pathname);
  const tabs = SECTION_TABS[section] || [];
  let best = null;
  for (const tab of tabs) {
    if (under(path, tab.href) && (!best || tab.href.length > best.href.length)) best = tab;
  }
  return best ? best.id : tabs[0]?.id ?? null;
}

/** New location for a legacy path, keeping search and hash; null when the path is current. */
export function legacyRedirect(pathname, search = '', hash = '') {
  const target = LEGACY_REDIRECTS[trimPath(pathname)];
  return target ? `${target}${search || ''}${hash || ''}` : null;
}

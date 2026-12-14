/** Request list views, in the order a person works through them. */
export const REQUEST_VIEWS = [
  { id: 'needs-you', label: 'Needs a person', statuses: ['escalated', 'pending_clarification'] },
  { id: 'awaiting', label: 'Awaiting confirmation', statuses: ['pending_verification'] },
  { id: 'in-progress', label: 'In progress', statuses: ['new', 'open', 'in_progress', 'in-progress', 'pending'] },
  { id: 'resolved', label: 'Resolved', statuses: ['resolved'] },
  { id: 'all', label: 'All', statuses: null },
];

export const DEFAULT_REQUEST_VIEW = 'all';

export function normalizeRequestView(value) {
  return REQUEST_VIEWS.some((v) => v.id === value) ? value : DEFAULT_REQUEST_VIEW;
}

export function matchesRequestView(status, viewId) {
  const view = REQUEST_VIEWS.find((v) => v.id === viewId);
  if (!view || !view.statuses) return true;
  return view.statuses.includes(String(status || '').toLowerCase());
}

export function countByRequestView(tickets) {
  const counts = Object.fromEntries(REQUEST_VIEWS.map((v) => [v.id, 0]));
  for (const t of tickets || []) {
    for (const v of REQUEST_VIEWS) {
      if (matchesRequestView(t?.status, v.id)) counts[v.id] += 1;
    }
  }
  return counts;
}

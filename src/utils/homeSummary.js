/** Copy and numbers for the Home header and ledger bar. Pure, so it is unit tested. */

export function greeting(date = new Date()) {
  const h = date.getHours();
  if (h < 5) return 'Working late';
  if (h < 12) return 'Good morning';
  if (h < 18) return 'Good afternoon';
  return 'Good evening';
}

export function firstName(user) {
  const raw = (user?.first_name || user?.full_name || user?.username || '').trim();
  if (!raw || raw.includes('@')) return '';
  return raw.split(/\s+/)[0];
}

const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

/** One line under the greeting: what is waiting, in plain words. */
export function summaryLine(needsPerson, awaiting) {
  const a = Number(needsPerson) || 0;
  const b = Number(awaiting) || 0;
  if (!a && !b) return 'Nothing is waiting on you right now.';
  if (a && !b) return `${plural(a, 'request needs', 'requests need')} a person.`;
  if (!a && b) return `${plural(b, 'fix is', 'fixes are')} waiting for the requester to confirm.`;
  return `${plural(a, 'request needs', 'requests need')} a person, and ${plural(b, 'fix is', 'fixes are')} waiting for the requester to confirm.`;
}

/** Share of AI closes confirmed by a reply vs. closed by silence, as whole percentages. */
export function ledgerShare(counts) {
  const confirmed = Math.max(0, Number(counts?.confirmed) || 0);
  const silence = Math.max(0, Number(counts?.silence) || 0);
  const total = confirmed + silence;
  if (!total) return { total: 0, confirmedPct: 0, silencePct: 0 };
  const confirmedPct = Math.round((confirmed / total) * 100);
  return { total, confirmedPct, silencePct: 100 - confirmedPct };
}

export function eyebrowDate(date = new Date()) {
  return date
    .toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' })
    .toUpperCase();
}

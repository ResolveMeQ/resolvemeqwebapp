import test from 'node:test';
import assert from 'node:assert/strict';
import {
  statusDotClass,
  REQUEST_VIEWS,
  normalizeRequestView,
  matchesRequestView,
  countByRequestView,
  countsFromStatusMap,
} from './requestViews.js';

test('every status lands in exactly one working view', () => {
  for (const status of ['new', 'open', 'assigned', 'in_progress', 'pending_clarification', 'pending_verification', 'escalated', 'resolved']) {
    const hits = REQUEST_VIEWS.filter((v) => v.statuses && matchesRequestView(status, v.id));
    assert.equal(hits.length, 1, status);
  }
});

test('awaiting confirmation is only pending_verification', () => {
  assert.ok(matchesRequestView('pending_verification', 'awaiting'));
  assert.ok(!matchesRequestView('resolved', 'awaiting'));
});

test('unknown views fall back to all', () => {
  assert.equal(normalizeRequestView('nope'), 'all');
  assert.equal(normalizeRequestView('awaiting'), 'awaiting');
  assert.ok(matchesRequestView('anything', 'all'));
});

test('counts per view', () => {
  const counts = countByRequestView([
    { status: 'escalated' },
    { status: 'pending_verification' },
    { status: 'pending_verification' },
    { status: 'resolved' },
  ]);
  assert.equal(counts['needs-you'], 1);
  assert.equal(counts.awaiting, 2);
  assert.equal(counts.resolved, 1);
  assert.equal(counts.all, 4);
});

test('counts from the API status map cover every ticket', () => {
  const counts = countsFromStatusMap({
    new: 3, assigned: 1, in_progress: 2, pending_clarification: 1,
    pending_verification: 150, escalated: 4, resolved: 900,
  });
  assert.equal(counts['needs-you'], 5);
  assert.equal(counts.awaiting, 150);
  assert.equal(counts['in-progress'], 6);
  assert.equal(counts.resolved, 900);
  assert.equal(counts.all, 1061);
});

test('missing status map falls back to null', () => {
  assert.equal(countsFromStatusMap(null), null);
  assert.equal(countsFromStatusMap(undefined), null);
});

test('statusDotClass maps statuses to dot colours with a neutral fallback', () => {
  assert.equal(statusDotClass('escalated'), 'bg-red-500');
  assert.equal(statusDotClass('PENDING_VERIFICATION'), 'bg-amber-500');
  assert.equal(statusDotClass('resolved'), 'bg-emerald-500');
  assert.equal(statusDotClass(undefined), 'bg-gray-400');
});

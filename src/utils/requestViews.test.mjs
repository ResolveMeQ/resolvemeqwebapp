import test from 'node:test';
import assert from 'node:assert/strict';
import {
  REQUEST_VIEWS,
  normalizeRequestView,
  matchesRequestView,
  countByRequestView,
} from './requestViews.js';

test('every status lands in exactly one working view', () => {
  for (const status of ['new', 'open', 'in_progress', 'pending_clarification', 'pending_verification', 'escalated', 'resolved']) {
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

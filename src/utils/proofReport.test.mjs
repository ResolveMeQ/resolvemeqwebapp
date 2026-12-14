import test from 'node:test';
import assert from 'node:assert/strict';
import { proofBreakdown } from './proofReport.js';

test('segments partition received and percentages add to 100', () => {
  const b = proofBreakdown({
    received: 100,
    ai_closed: 60,
    ai_closed_stayed_closed: 52,
    ai_closed_then_reopened: 8,
    ai_closed_and_confirmed: 38,
    ai_closed_auto_confirmed_by_silence: 9,
  });
  const counts = Object.fromEntries(b.segments.map((s) => [s.id, s.count]));
  assert.deepEqual(counts, { confirmed: 38, silence: 9, awaiting: 5, reopened: 8, not_ai: 40 });
  assert.equal(b.segments.reduce((sum, s) => sum + s.count, 0), 100);
  assert.ok(Math.abs(b.segments.reduce((sum, s) => sum + s.percent, 0) - 100) < 1e-9);
});

test('an empty or missing report gives zero-width segments, not NaN', () => {
  for (const report of [null, {}, { received: 0 }]) {
    const b = proofBreakdown(report);
    assert.equal(b.total, 0);
    assert.ok(b.segments.every((s) => s.count === 0 && s.percent === 0));
  }
});

test('inconsistent inputs never produce negative segments', () => {
  const b = proofBreakdown({ received: 5, ai_closed: 2, ai_closed_stayed_closed: 1, ai_closed_and_confirmed: 3, ai_closed_then_reopened: 4 });
  assert.ok(b.segments.every((s) => s.count >= 0));
  assert.equal(b.segments.reduce((sum, s) => sum + s.count, 0), b.total);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { greeting, firstName, summaryLine, ledgerShare } from './homeSummary.js';

const at = (h) => new Date(2026, 11, 14, h, 0, 0);

test('greeting follows the local hour', () => {
  assert.equal(greeting(at(3)), 'Working late');
  assert.equal(greeting(at(9)), 'Good morning');
  assert.equal(greeting(at(14)), 'Good afternoon');
  assert.equal(greeting(at(20)), 'Good evening');
});

test('first name skips emails and empty values', () => {
  assert.equal(firstName({ first_name: 'Ada Lovelace' }), 'Ada');
  assert.equal(firstName({ username: 'someone@example.com' }), '');
  assert.equal(firstName(null), '');
});

test('summary line reads naturally for every case', () => {
  assert.equal(summaryLine(0, 0), 'Nothing is waiting on you right now.');
  assert.equal(summaryLine(1, 0), '1 request needs a person.');
  assert.equal(summaryLine(0, 3), '3 fixes are waiting for the requester to confirm.');
  assert.equal(
    summaryLine(2, 1),
    '2 requests need a person, and 1 fix is waiting for the requester to confirm.'
  );
});

test('ledger share keeps silence separate and sums to 100', () => {
  assert.deepEqual(ledgerShare({ confirmed: 3, silence: 1 }), { total: 4, confirmedPct: 75, silencePct: 25 });
  assert.deepEqual(ledgerShare({ confirmed: 0, silence: 0 }), { total: 0, confirmedPct: 0, silencePct: 0 });
  assert.deepEqual(ledgerShare(null), { total: 0, confirmedPct: 0, silencePct: 0 });
});

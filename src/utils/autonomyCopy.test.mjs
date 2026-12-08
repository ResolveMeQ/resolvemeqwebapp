import assert from 'node:assert/strict';
import test from 'node:test';

import {
  MODE_SENTENCES,
  REQUEST_PATH,
  autonomousConfirmCopy,
  executionReason,
  killSwitchCopy,
  ledgerCounts,
  proofWindow,
} from './autonomyCopy.js';

test('each mode states what actually runs', () => {
  assert.match(MODE_SENTENCES.off, /does not run/);
  assert.match(MODE_SENTENCES.supervised, /person confirms/);
  assert.match(MODE_SENTENCES.autonomous, /without a separate confirm/);
});

test('autonomous confirmation names the consequence and the kill switch', () => {
  const copy = autonomousConfirmCopy('password_reset');
  assert.match(copy, /Password reset/);
  assert.match(copy, /without a separate confirm/);
  assert.match(copy, /kill switch/);
  assert.match(copy, /refused until/);
});

test('a stored gate reason becomes a sentence', () => {
  assert.equal(
    executionReason('supervised_confirm_required'),
    'A person must confirm this action.',
  );
  assert.equal(
    executionReason('identity_verification_required'),
    'Identity verification is required.',
  );
});

test('an unknown stored message is shown as written', () => {
  assert.equal(executionReason('Connector timed out'), 'Connector timed out');
  assert.equal(executionReason(''), '');
});

test('the request path keeps a reply and silence apart', () => {
  assert.equal(REQUEST_PATH.map((step) => step.title).join(','), 'Verify,Dial,Check,Ledger');
  const ledger = REQUEST_PATH[3].body;
  assert.match(ledger, /reply is a confirmation/);
  assert.match(ledger, /Silence after the verification window is counted separately/);
  assert.doesNotMatch(ledger, /user confirms/);
});

test('ledger counts do not add silence to confirmations', () => {
  assert.deepEqual(
    ledgerCounts({ ai_closed_and_confirmed: 2, ai_closed_auto_confirmed_by_silence: 5 }),
    { confirmed: 2, silence: 5 },
  );
  assert.equal(ledgerCounts(null), null);
});

test('the proof window is the last 30 days', () => {
  const window = proofWindow(new Date('2026-12-08T12:00:00.000Z'));
  assert.equal(window.to, '2026-12-08');
  assert.equal(window.from, '2026-11-08');
});

test('kill switch copy covers supervised confirms', () => {
  const on = killSwitchCopy(true);
  assert.match(on.body, /including a supervised confirm/);
  assert.match(on.button, /stopped/);
  assert.match(on.globalBanner, /operators/);
  assert.equal(killSwitchCopy(false).button, 'Stop directory actions');
});

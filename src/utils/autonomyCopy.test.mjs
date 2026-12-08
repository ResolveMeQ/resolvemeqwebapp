import assert from 'node:assert/strict';
import test from 'node:test';

import {
  MODE_SENTENCES,
  autonomousConfirmCopy,
  executionReason,
  killSwitchCopy,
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

test('kill switch copy covers supervised confirms', () => {
  const on = killSwitchCopy(true);
  assert.match(on.body, /including a supervised confirm/);
  assert.match(on.button, /stopped/);
  assert.match(on.globalBanner, /operators/);
  assert.equal(killSwitchCopy(false).button, 'Stop directory actions');
});

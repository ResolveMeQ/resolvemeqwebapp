import assert from 'node:assert/strict';
import test from 'node:test';

import { createWorkspaceGate, isAbortError } from './workspaceRequest.js';

test('a later workspace switch invalidates the earlier request', () => {
  const gate = createWorkspaceGate();
  const first = gate.begin('client-a');
  const second = gate.begin('client-b');

  assert.equal(first.isCurrent(), false);
  assert.equal(second.isCurrent(), true);
  assert.equal(first.signal.aborted, true);
  assert.equal(second.signal.aborted, false);
  assert.equal(second.teamChanged, true);
});

test('a refresh of the same workspace does not count as a switch', () => {
  const gate = createWorkspaceGate();
  gate.begin('client-a');
  const refresh = gate.begin('client-a');
  assert.equal(refresh.teamChanged, false);
  assert.equal(refresh.isCurrent(), true);
});

test('isAbortError matches fetch aborts only', () => {
  assert.equal(isAbortError({ name: 'AbortError' }), true);
  assert.equal(isAbortError(new Error('nope')), false);
});

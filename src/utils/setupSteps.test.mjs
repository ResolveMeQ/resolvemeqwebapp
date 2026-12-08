import assert from 'node:assert/strict';
import test from 'node:test';

import { buildSetupSteps, setupIsComplete } from './setupSteps.js';

test('a new owner with only a workspace is not finished', () => {
  const steps = buildSetupSteps({ teamId: 't1', teamName: 'Northwind' });
  assert.equal(steps.find((s) => s.id === 'workspace').done, true);
  assert.equal(steps.find((s) => s.id === 'client').done, false);
  assert.equal(steps.find((s) => s.id === 'channel').done, false);
  assert.equal(setupIsComplete(steps), false);
  assert.match(steps.find((s) => s.id === 'client').detail, /MSP mode/);
});

test('checklist completes only when every real signal is true', () => {
  const steps = buildSetupSteps({
    teamId: 't1',
    mspEnabled: true,
    clientCount: 1,
    channelConnected: true,
    directoryConnected: true,
    autonomyReviewed: true,
    policyModes: ['supervised', 'supervised'],
  });
  assert.equal(setupIsComplete(steps), true);
  assert.match(steps.find((s) => s.id === 'autonomy').detail, /supervised/);
});

test('there is no test-request step', () => {
  const steps = buildSetupSteps({ teamId: 't1' });
  assert.equal(steps.some((s) => /test request/i.test(s.title)), false);
});

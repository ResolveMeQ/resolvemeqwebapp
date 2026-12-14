import test from 'node:test';
import assert from 'node:assert/strict';
import {
  PRIMARY_NAV,
  LEGACY_REDIRECTS,
  SECTION_TABS,
  activeNavId,
  activeSectionTab,
  legacyRedirect,
  shortcutTarget,
  commandEntries,
} from './navigation.js';

test('six places for everyone, plus the staff support queue', () => {
  assert.equal(PRIMARY_NAV.filter((i) => !i.staffOnly).length, 6);
  assert.deepEqual(PRIMARY_NAV.filter((i) => i.staffOnly).map((i) => i.id), ['support-queue']);
});

test('active nav item follows the section prefix', () => {
  assert.equal(activeNavId('/'), 'home');
  assert.equal(activeNavId('/tickets/42'), 'requests');
  assert.equal(activeNavId('/automation/running'), 'automation');
  assert.equal(activeNavId('/proof/analytics'), 'proof');
  assert.equal(activeNavId('/workspace/billing/'), 'workspace');
  assert.equal(activeNavId('/connect'), 'connect');
  assert.equal(activeNavId('/knowledge-base/article/x-1'), 'knowledge-base');
  assert.equal(activeNavId('/proofs'), 'home');
});

test('section tabs pick the longest matching href', () => {
  assert.equal(activeSectionTab('proof', '/proof'), 'report');
  assert.equal(activeSectionTab('proof', '/proof/analytics'), 'analytics');
  assert.equal(activeSectionTab('automation', '/automation/running'), 'running');
  assert.equal(activeSectionTab('automation', '/automation/playbooks'), 'playbooks');
  assert.equal(activeSectionTab('workspace', '/workspace'), 'teams');
});

test('legacy paths redirect with query and hash kept', () => {
  assert.equal(legacyRedirect('/settings/integrations', '?slack=connected'), '/connect?slack=connected');
  assert.equal(legacyRedirect('/billing', '?status=paid', '#plans'), '/workspace/billing?status=paid#plans');
  assert.equal(legacyRedirect('/reports/'), '/proof');
  assert.equal(legacyRedirect('/tickets'), null);
});

test('no legacy redirect points at another legacy path', () => {
  for (const target of Object.values(LEGACY_REDIRECTS)) {
    assert.equal(LEGACY_REDIRECTS[target.split('?')[0]], undefined, target);
  }
});

test('every tab has a description for the section header', () => {
  for (const tabs of Object.values(SECTION_TABS)) {
    for (const tab of tabs) assert.ok(tab.description, tab.id);
  }
});

test('old workflow URLs land on the right automation tab', () => {
  assert.equal(legacyRedirect('/workflows'), '/automation/running');
  assert.equal(legacyRedirect('/workflows/templates'), '/automation/playbooks');
});

test('G-shortcuts resolve to places, staff-only ones only for staff', () => {
  assert.equal(shortcutTarget('h'), '/');
  assert.equal(shortcutTarget('R'), '/tickets');
  assert.equal(shortcutTarget('c'), '/connect');
  assert.equal(shortcutTarget('z'), null);
});

test('shortcut letters are unique', () => {
  const keys = [...PRIMARY_NAV].map((i) => i.shortcut).filter(Boolean);
  assert.equal(new Set(keys).size, keys.length);
});

test('command entries include section tabs and hide staff pages for others', () => {
  const ids = commandEntries().map((e) => e.id);
  assert.ok(ids.includes('tab:automation:rules'));
  assert.ok(ids.includes('nav:connect'));
  assert.ok(!ids.includes('nav:support-queue'));
  assert.ok(commandEntries({ staff: true }).some((e) => e.id === 'nav:support-queue'));
});

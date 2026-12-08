/**
 * Node built-in test runner: node --test src/services/tokenRefresh.test.mjs
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { createTokenRefresher } from './tokenRefresh.js';

describe('createTokenRefresher', () => {
  it('shares one in-flight refresh across concurrent callers', async () => {
    let fetchCount = 0;
    let storedAccess = null;
    let storedRefresh = 'refresh-old';
    let redirected = false;

    const refresh = createTokenRefresher({
      getRefreshToken: () => storedRefresh,
      setTokens: (access, nextRefresh) => {
        storedAccess = access;
        if (nextRefresh) storedRefresh = nextRefresh;
      },
      clearTokensAndRedirect: () => {
        redirected = true;
        storedRefresh = null;
      },
      fetchRefresh: async () => {
        fetchCount += 1;
        await new Promise((r) => setTimeout(r, 30));
        return {
          ok: true,
          json: async () => ({ access: 'access-new', refresh: 'refresh-new' }),
        };
      },
    });

    const [a, b, c] = await Promise.all([refresh(), refresh(), refresh()]);
    assert.equal(a, 'access-new');
    assert.equal(b, 'access-new');
    assert.equal(c, 'access-new');
    assert.equal(fetchCount, 1);
    assert.equal(storedAccess, 'access-new');
    assert.equal(storedRefresh, 'refresh-new');
    assert.equal(redirected, false);
  });

  it('clears tokens and redirects when refresh is rejected', async () => {
    let redirected = false;
    let storedRefresh = 'refresh-dead';

    const refresh = createTokenRefresher({
      getRefreshToken: () => storedRefresh,
      setTokens: () => {},
      clearTokensAndRedirect: () => {
        redirected = true;
        storedRefresh = null;
      },
      fetchRefresh: async () => ({ ok: false, json: async () => ({}) }),
    });

    await assert.rejects(() => refresh(), /Session expired/);
    assert.equal(redirected, true);
    assert.equal(storedRefresh, null);
  });

  it('stores rotated refresh from each successful response', async () => {
    const calls = [];
    let refreshToken = 'r1';
    const refresher = createTokenRefresher({
      getRefreshToken: () => refreshToken,
      setTokens: (access, refresh) => {
        calls.push({ access, refresh });
        if (refresh) refreshToken = refresh;
      },
      clearTokensAndRedirect: () => {},
      fetchRefresh: async (current) => {
        const next = current === 'r1' ? 'r2' : 'r3';
        return {
          ok: true,
          json: async () => ({ access: `a-for-${current}`, refresh: next }),
        };
      },
    });

    await refresher();
    await refresher();
    assert.deepEqual(calls, [
      { access: 'a-for-r1', refresh: 'r2' },
      { access: 'a-for-r2', refresh: 'r3' },
    ]);
  });
});

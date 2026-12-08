/**
 * Single-flight JWT refresh for ResolveMeQ.
 * Concurrent 401 handlers must share one refresh request so rotation+blacklist
 * does not invalidate a second in-flight refresh and log the user out randomly.
 */

/**
 * @param {object} deps
 * @param {() => string|null} deps.getRefreshToken
 * @param {(access: string, refresh?: string|null) => void} deps.setTokens
 * @param {() => void} deps.clearTokensAndRedirect
 * @param {(refresh: string) => Promise<Response>} deps.fetchRefresh
 */
export function createTokenRefresher({
  getRefreshToken,
  setTokens,
  clearTokensAndRedirect,
  fetchRefresh,
}) {
  let inflight = null;

  return async function refreshAccessToken() {
    if (inflight) {
      return inflight;
    }

    inflight = (async () => {
      const refreshToken = getRefreshToken();
      if (!refreshToken) {
        clearTokensAndRedirect();
        throw new Error('Unauthorized');
      }

      try {
        const refreshResponse = await fetchRefresh(refreshToken);
        if (!refreshResponse.ok) {
          clearTokensAndRedirect();
          throw new Error('Session expired. Please login again.');
        }
        const data = await refreshResponse.json();
        if (!data?.access) {
          clearTokensAndRedirect();
          throw new Error('Session expired. Please login again.');
        }
        // Always persist rotated refresh when present (required with BLACKLIST_AFTER_ROTATION).
        setTokens(data.access, data.refresh ?? null);
        return data.access;
      } catch (error) {
        if (error?.message !== 'Session expired. Please login again.' && error?.message !== 'Unauthorized') {
          clearTokensAndRedirect();
        }
        throw error;
      } finally {
        inflight = null;
      }
    })();

    return inflight;
  };
}

/**
 * Tracks the latest workspace fetch so a slow response from workspace A
 * cannot be applied after the user has switched to workspace B.
 */
export function createWorkspaceGate() {
  let seq = 0;
  let controller = null;
  let teamId;

  return {
    begin(nextTeamId) {
      const teamChanged = nextTeamId !== teamId;
      teamId = nextTeamId;
      seq += 1;
      const id = seq;
      if (controller) controller.abort();
      controller = new AbortController();
      const signal = controller.signal;
      return {
        id,
        signal,
        teamChanged,
        isCurrent: () => id === seq,
      };
    },
  };
}

export function isAbortError(error) {
  return error?.name === 'AbortError';
}

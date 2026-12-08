import React, { useEffect, useState } from 'react';
import { api } from '../services/api';
import { actionLabel, executionReason, MODE_LABELS, STATUS_LABELS } from '../utils/autonomyCopy';

const DirectoryActions = ({ ticketId, teamId }) => {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!ticketId) {
      setRows([]);
      setLoading(false);
      return undefined;
    }
    let cancelled = false;
    setLoading(true);
    setRows([]);
    api.tickets.policyExecutions(ticketId, teamId)
      .then((data) => {
        if (!cancelled) setRows(Array.isArray(data?.executions) ? data.executions : []);
      })
      .catch(() => {
        if (!cancelled) setRows([]);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [ticketId, teamId]);

  if (loading) {
    return <p className="text-sm text-gray-500">Loading directory actions…</p>;
  }

  return (
    <div>
      <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Directory actions</h3>
      {rows.length === 0 ? (
        <p className="text-sm text-gray-500 mt-2">No directory actions recorded for this ticket.</p>
      ) : (
        <ul className="mt-3 space-y-2">
          {rows.map((row) => (
            <li key={row.id} className="text-sm text-gray-700 dark:text-gray-300">
              {actionLabel(row.action_type)}
              {' · '}
              {MODE_LABELS[row.mode_at_execution] || row.mode_at_execution}
              {' · '}
              {STATUS_LABELS[row.status] || row.status}
              {executionReason(row.message) ? ` · ${executionReason(row.message)}` : ''}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export default DirectoryActions;

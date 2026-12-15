import React, { useState, useEffect } from 'react';
import Button from './ui/Button';
import { Skeleton } from './ui/Skeleton';
import { api } from '../services/api';
import { cn } from '../utils/cn';

/**
 * ResolutionAnalytics Component
 * Displays analytics on resolution feedback and AI agent performance
 */
const ResolutionAnalytics = () => {
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAnalytics();
  }, []);

  const fetchAnalytics = async () => {
    try {
      setLoading(true);
      const data = await api.analytics.getResolutionAnalytics();
      setAnalytics(data);
    } catch (error) {
      console.error('Failed to fetch resolution analytics:', error);
      setAnalytics(null);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <Skeleton className="h-6 w-48" />
          <Skeleton className="h-8 w-20 rounded-lg" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="panel space-y-3 p-5">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-7 w-16" />
            </div>
          ))}
        </div>
        <Skeleton className="h-40 w-full rounded-lg" />
      </div>
    );
  }

  if (!analytics) {
    return (
      <div className="panel px-5 py-10 text-center text-sm text-muted">
        Feedback on AI fixes could not be loaded.
      </div>
    );
  }

  const successRate = analytics.success_rate || 0;
  const avgSatisfaction = analytics.average_satisfaction_score || 0;
  const pendingFeedback = analytics.total_resolutions - analytics.confirmed_successful - analytics.confirmed_failed;

  const confirmedOk = Number(analytics.confirmed_successful) || 0;
  const confirmedFail = Number(analytics.confirmed_failed) || 0;
  const pending = Math.max(0, Number(pendingFeedback) || 0);
  const feedbackTotal = confirmedOk + confirmedFail + pending;
  const share = (count) => (feedbackTotal ? (100 * count) / feedbackTotal : 0);
  const outcomes = [
    { id: 'ok', label: 'Requester said it worked', count: confirmedOk, tone: 'bg-emerald-500' },
    { id: 'fail', label: 'Requester said it did not', count: confirmedFail, tone: 'bg-red-500' },
    { id: 'pending', label: 'No feedback yet', count: pending, tone: 'bg-ink/15' },
  ];

  return (
    <section className="panel overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-5 py-3.5">
        <div>
          <h3 className="text-[15px] font-semibold text-ink">Feedback on AI fixes</h3>
          <p className="mt-0.5 text-[13px] text-muted">What requesters said after the AI applied a fix.</p>
        </div>
        <Button variant="ghost" size="sm" onClick={fetchAnalytics}>
          Refresh
        </Button>
      </div>

      <div className="grid grid-cols-2 border-b border-line lg:grid-cols-4">
        {[
          { label: 'Fixes applied', value: analytics.total_resolutions ?? 0 },
          { label: 'Success rate', value: `${successRate.toFixed(1)}%` },
          { label: 'Average satisfaction', value: avgSatisfaction ? `${avgSatisfaction.toFixed(1)}/5` : '-' },
          { label: 'Reopened', value: analytics.reopened_tickets ?? 0 },
        ].map((m, i) => (
          <div
            key={m.label}
            className={cn(
              'px-5 py-4',
              i % 2 === 1 && 'border-l border-line',
              i > 1 && 'border-t border-line lg:border-t-0',
              i === 2 && 'lg:border-l'
            )}
          >
            <p className="text-[13px] text-muted">{m.label}</p>
            <p className="type-metric mt-2 text-[1.5rem] leading-none">{m.value}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-6 p-5 lg:grid-cols-2">
        <div>
          <p className="type-eyebrow">Outcome</p>
          <div className="mt-3 flex h-2.5 overflow-hidden rounded-full bg-ink/[0.06]">
            {outcomes.map((o) =>
              o.count > 0 ? <span key={o.id} className={cn('h-full', o.tone)} style={{ width: `${share(o.count)}%` }} /> : null
            )}
          </div>
          <ul className="mt-3 space-y-1.5">
            {outcomes.map((o) => (
              <li key={o.id} className="flex items-center gap-2.5 text-sm">
                <span aria-hidden className={cn('dot', o.tone)} />
                <span className="flex-1 text-ink">{o.label}</span>
                <span className="font-mono text-[12px] tabular-nums text-ink">{o.count}</span>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <p className="type-eyebrow">Success by action</p>
          {analytics.action_type_breakdown?.length ? (
            <ul className="mt-3 space-y-3">
              {analytics.action_type_breakdown.map((item) => {
                const rate = item.total > 0 ? (item.confirmed / item.total) * 100 : 0;
                return (
                  <li key={item.autonomous_action}>
                    <div className="flex items-baseline justify-between gap-2 text-sm">
                      <span className="capitalize text-ink">{item.autonomous_action.replace(/_/g, ' ')}</span>
                      <span className="font-mono text-[11px] tabular-nums text-muted">
                        {item.confirmed}/{item.total} · {rate.toFixed(1)}%
                      </span>
                    </div>
                    <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-ink/[0.06]">
                      <div className="h-full rounded-full bg-cobalt" style={{ width: `${rate}%` }} />
                    </div>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="mt-3 text-[13px] text-muted">No per-action feedback yet.</p>
          )}
        </div>
      </div>
    </section>
  );
};

export default ResolutionAnalytics;

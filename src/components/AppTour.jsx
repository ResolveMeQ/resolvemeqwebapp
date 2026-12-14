import React, { useMemo, useCallback, useState, useEffect } from 'react';
import Joyride, { STATUS } from 'react-joyride';

/** Sync with App theme: `dark` on documentElement (see applyTheme in App.jsx). */
function useDocumentDarkClass() {
  const [isDark, setIsDark] = useState(() =>
    typeof document !== 'undefined' && document.documentElement.classList.contains('dark')
  );

  useEffect(() => {
    const root = document.documentElement;
    const sync = () => setIsDark(root.classList.contains('dark'));
    sync();
    const obs = new MutationObserver(sync);
    obs.observe(root, { attributes: true, attributeFilter: ['class'] });
    return () => obs.disconnect();
  }, []);

  return isDark;
}

export const TOUR_STORAGE_KEY = 'resolvemeq_product_tour_v1_completed';

export function buildTourSteps(hasTeamSwitcher) {
  const steps = [
    {
      target: 'body',
      placement: 'center',
      title: 'How ResolveMeQ works',
      content:
        'Requests arrive from Slack, Teams, or email. The AI fixes what it is allowed to fix and hands the rest to a person. A fix only counts once the requester confirms it.',
      disableBeacon: true,
    },
    {
      target: '[data-tour="sidebar-nav"]',
      title: 'Start on Home',
      content:
        'Home shows what needs you: requests waiting on a person and fixes waiting for confirmation. Requests holds the full list.',
      disableBeacon: true,
    },
  ];

  if (hasTeamSwitcher) {
    steps.push({
      target: '[data-tour="team-switcher"]',
      title: 'Workspace',
      content: 'Everything you see belongs to the workspace chosen here. Switch it to work on another client or team.',
      disableBeacon: true,
    });
  }

  steps.push(
    {
      target: '[data-tour="global-search"]',
      title: 'Search',
      content: 'Find requests, articles, and people in this workspace. Press Escape to close the results.',
      disableBeacon: true,
    },
    {
      target: 'body',
      placement: 'center',
      title: 'Two things to set up',
      content:
        'Connect a channel under Connect so requests can arrive. Then choose what the AI may do alone under Automation. Replay this tour from Workspace → Settings → Appearance.',
      disableBeacon: true,
    }
  );

  return steps;
}

/**
 * Controlled product tour (react-joyride). Parent owns `run` and completion in localStorage.
 */
export default function AppTour({ run, setRun, hasTeamSwitcher }) {
  const steps = useMemo(() => buildTourSteps(hasTeamSwitcher), [hasTeamSwitcher]);
  const isDark = useDocumentDarkClass();

  const joyrideStyles = useMemo(() => {
    const textColor = isDark ? '#e5e7eb' : '#111827';
    const backgroundColor = isDark ? '#1f2937' : '#ffffff';
    const arrowColor = isDark ? '#1f2937' : '#ffffff';
    const muted = isDark ? '#9ca3af' : '#6b7280';

    return {
      options: {
        zIndex: 10060,
        primaryColor: '#1F4BFF',
        textColor,
        overlayColor: 'rgba(15, 23, 42, 0.72)',
        arrowColor,
        backgroundColor,
      },
      tooltip: {
        borderRadius: 12,
      },
      tooltipContainer: {
        textAlign: 'left',
      },
      buttonNext: {
        borderRadius: 8,
      },
      buttonBack: {
        color: isDark ? '#6B8AFF' : '#1F4BFF',
      },
      buttonSkip: {
        color: muted,
      },
      buttonClose: {
        color: muted,
      },
    };
  }, [isDark]);

  const handleCallback = useCallback(
    (data) => {
      const { status } = data;
      if (status === STATUS.FINISHED || status === STATUS.SKIPPED) {
        try {
          localStorage.setItem(TOUR_STORAGE_KEY, '1');
        } catch {
          /* ignore */
        }
        setRun(false);
      }
    },
    [setRun]
  );

  return (
    <Joyride
      run={run}
      steps={steps}
      continuous
      showProgress
      showSkipButton
      scrollToFirstStep
      disableScrolling={false}
      callback={handleCallback}
      styles={joyrideStyles}
      locale={{ last: 'Done', skip: 'Skip tour' }}
    />
  );
}

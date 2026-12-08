import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { SECTION_TABS, activeSectionTab } from '../../utils/navigation';
import { cn } from '../../utils/cn';

/** Tab strip for a section with several pages (Automation, Proof, Workspace). */
const SectionTabs = ({ section }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const tabs = SECTION_TABS[section] || [];
  const active = activeSectionTab(section, location.pathname);
  if (tabs.length < 2) return null;

  return (
    <nav aria-label={`${section} pages`} className="mb-6 border-b border-gray-200 dark:border-gray-800">
      <div className="-mb-px flex flex-wrap gap-1">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            aria-current={active === tab.id ? 'page' : undefined}
            onClick={() => navigate(tab.href)}
            className={cn(
              'border-b-2 px-3 py-2 text-sm font-medium transition-colors',
              active === tab.id
                ? 'border-primary-600 text-primary-700 dark:border-primary-400 dark:text-primary-300'
                : 'border-transparent text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white'
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>
    </nav>
  );
};

export default SectionTabs;

import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { SECTION_TABS, SECTION_TITLES, activeSectionTab } from '../../utils/navigation';
import { cn } from '../../utils/cn';

/** Header for a section with several pages: the section title, what the open tab is for, and the tabs. */
const SectionTabs = ({ section }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const tabs = SECTION_TABS[section] || [];
  const active = activeSectionTab(section, location.pathname);
  if (tabs.length < 2) return null;
  const activeTab = tabs.find((t) => t.id === active);
  const title = SECTION_TITLES[section] || section;

  return (
    <header className="mb-6">
      <h1 className="text-2xl font-semibold text-gray-900 dark:text-white tracking-tight">{title}</h1>
      {activeTab?.description && (
        <p className="mt-1 max-w-2xl text-sm text-gray-600 dark:text-gray-400">{activeTab.description}</p>
      )}
      <nav aria-label={`${title} pages`} className="mt-4 border-b border-gray-200 dark:border-gray-800">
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
    </header>
  );
};

export default SectionTabs;

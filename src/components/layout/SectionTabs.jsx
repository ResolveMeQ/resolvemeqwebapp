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
      <h1 className="type-title">{title}</h1>
      {activeTab?.description && (
        <p className="mt-2 max-w-2xl text-[15px] text-muted">{activeTab.description}</p>
      )}
      <nav aria-label={`${title} pages`} className="mt-5 border-b border-line">
        <div className="flex flex-wrap">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              aria-current={active === tab.id ? 'page' : undefined}
              onClick={() => navigate(tab.href)}
              className={cn(
                '-mb-px border-b-2 px-1 mr-5 py-2.5 text-sm font-medium transition-colors',
                active === tab.id
                  ? 'border-ink text-ink'
                  : 'border-transparent text-muted hover:text-ink'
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

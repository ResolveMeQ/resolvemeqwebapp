import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import Sidebar from './Sidebar';
import Header from './Header';
import GlobalSearchPanel from '../GlobalSearchPanel';
import CommandPalette from '../CommandPalette';
import AgentQuotaBanner from '../AgentQuotaBanner';
import { cn } from '../../utils/cn';
import { activeNavId } from '../../utils/navigation';
import { userCanAccessEscalationQueue } from '../../services/api';


/**
 * Main layout component that wraps the entire application
 */
const Layout = ({
  children,
  user,
  onNavigate,
  onSearch,
  onThemeChange,
  onLogout,
  theme,
  className,
  activeTeamId,
  activeTeamName,
  userTeams = [],
  onActiveTeamChange,
  onRefreshUserData,
  planName,
  searchQuery,
  searchResults,
  searchLoading,
  searchError,
}) => {
  const location = useLocation();
  const activeItem = activeNavId(location.pathname);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  const handleToggleSidebar = () => {
    setSidebarCollapsed(!sidebarCollapsed);
  };

  useEffect(() => {
    if (!searchQuery?.trim()) return;
    const handleMouseDown = (e) => {
      const t = e.target;
      if (
        typeof t.closest === 'function' &&
        (t.closest('[data-global-search-field]') || t.closest('[data-global-search-panel]'))
      ) {
        return;
      }
      onSearch?.('');
    };
    document.addEventListener('mousedown', handleMouseDown);
    return () => document.removeEventListener('mousedown', handleMouseDown);
  }, [searchQuery, onSearch]);

  return (
    <div className="min-h-screen bg-paper">
      <CommandPalette staff={userCanAccessEscalationQueue(user)} />
      {/* Sidebar */}
      <Sidebar
        collapsed={sidebarCollapsed}
        onToggle={handleToggleSidebar}
        activeItem={activeItem}
        onNavigate={onNavigate}
        theme={theme}
        onThemeChange={onThemeChange}
        canAccessEscalationQueue={userCanAccessEscalationQueue(user)}
        className="fixed left-0 top-0 h-full z-40"
        activeTeamId={activeTeamId}
        activeTeamName={activeTeamName}
        userTeams={userTeams}
        onActiveTeamChange={onActiveTeamChange}
      />

      {/* Main Content Area */}
      <div
        className={cn(
          'min-h-screen transition-[margin] duration-[250ms] ease-out',
          sidebarCollapsed ? 'lg:ml-[68px]' : 'lg:ml-[248px]'
        )}
      >
        {/* Header */}
        <Header
          user={user}
          planName={planName}
          onSearch={onSearch}
          committedSearchQuery={searchQuery}
          onThemeChange={onThemeChange}
          onLogout={onLogout}
          onNavigate={onNavigate}
          theme={theme}
          activeTeamId={activeTeamId}
          activeTeamName={activeTeamName}
          userTeams={userTeams}
          onActiveTeamChange={onActiveTeamChange}
        />

        <AgentQuotaBanner user={user} />

        {/* Global Search Results */}
        <GlobalSearchPanel
          query={searchQuery}
          results={searchResults}
          loading={searchLoading}
          error={searchError}
          onNavigate={onNavigate}
          onClose={() => onSearch?.('')}
        />

        {/* Page Content */}
        <main className="px-4 pt-6 sm:px-8 lg:px-10 lg:pt-8 pb-[max(5rem,calc(env(safe-area-inset-bottom)+4.5rem))] sm:pb-10">
          <div className="max-w-7xl mx-auto w-full min-w-0">
            {React.Children.map(children, (child) =>
              React.isValidElement(child) && onRefreshUserData
                ? React.cloneElement(child, { onRefreshUserData, activeTeamId, onThemeChange, theme })
                : React.isValidElement(child)
                  ? React.cloneElement(child, { activeTeamId, onThemeChange, theme })
                  : child
            )}
          </div>
        </main>
      </div>
    </div>
  );
};

export default Layout; 
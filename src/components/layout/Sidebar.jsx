import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Home,
  Ticket,
  AlertTriangle,
  ListChecks,
  BarChart3,
  FileBarChart,
  Users,
  User,
  BookOpen,
  Settings,
  CreditCard,
  Plug,
  Zap,
  Shield,
  ChevronLeft,
  ChevronRight,
  Menu,
  X,
  Sun,
  Moon,
  Monitor,
  Search,
} from 'lucide-react';
import { cn } from '../../utils/cn';
import { THEME_MODES } from '../../constants';
import { OPEN_COMMAND_PALETTE_EVENT, PRIMARY_NAV, SECONDARY_NAV } from '../../utils/navigation';
import WorkspaceSwitcher from '../WorkspaceSwitcher';
import BrandLogo from '../brand/BrandLogo';

/**
 * Sidebar component with responsive design and glassmorphism effects
 * @param {Object} props - Component props
 * @param {boolean} props.collapsed - Whether sidebar is collapsed
 * @param {Function} props.onToggle - Function to toggle sidebar state
 * @param {string} props.activeItem - Currently active navigation item
 * @param {Function} props.onNavigate - Function to handle navigation
 * @param {string} props.className - Additional CSS classes
 * @param {string} props.theme - Current theme mode
 * @param {Function} props.onThemeChange - Function to handle theme changes
 */
const Sidebar = ({
  collapsed = false,
  onToggle,
  activeItem = 'dashboard',
  onNavigate,
  className,
  theme = THEME_MODES.LIGHT,
  onThemeChange,
  activeTeamId,
  activeTeamName,
  userTeams = [],
  onActiveTeamChange,
  canAccessEscalationQueue = false,
}) => {
  const [isMobileOpen, setIsMobileOpen] = useState(false);

  const iconMap = {
    Home,
    Ticket,
    AlertTriangle,
    ListChecks,
    BarChart3,
    FileBarChart,
    Users,
    User,
    BookOpen,
    Settings,
    CreditCard,
    Plug,
    Zap,
    Shield,
  };

  const themeIcons = {
    [THEME_MODES.LIGHT]: Sun,
    [THEME_MODES.DARK]: Moon,
    [THEME_MODES.AUTO]: Monitor,
  };

  const handleNavigate = (path) => {
    onNavigate?.(path);
    setIsMobileOpen(false);
  };

  const handleThemeChange = () => {
    const themes = Object.values(THEME_MODES);
    const currentIndex = themes.indexOf(theme);
    const nextIndex = (currentIndex + 1) % themes.length;
    onThemeChange?.(themes[nextIndex]);
  };

  const sidebarVariants = {
    open: { width: 248, transition: { duration: 0.25, ease: 'easeOut' } },
    closed: { width: 68, transition: { duration: 0.25, ease: 'easeOut' } },
  };

  const itemVariants = {
    open: { opacity: 1, x: 0, transition: { duration: 0.2 } },
    closed: { opacity: 0, x: -20, transition: { duration: 0.2 } },
  };

  const navigationGroups = [
    {
      id: 'primary',
      label: '',
      items: PRIMARY_NAV.filter((item) => !item.staffOnly || canAccessEscalationQueue),
    },
    { id: 'secondary', label: 'Help', items: SECONDARY_NAV },
  ];

  const SidebarContent = ({ hideHeader = false }) => {
    /** Mobile drawer always shows full labels; desktop rail can stay collapsed */
    const effectiveCollapsed = hideHeader ? false : collapsed;
    return (
    <div className="flex flex-col h-full min-h-0">
      {/* Header - only for desktop sidebar; mobile has its own header */}
      {!hideHeader && (
        <div className="flex h-14 items-center justify-between px-4">
          <AnimatePresence mode="wait">
            {!effectiveCollapsed ? (
              <motion.div
                key="logo"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="flex items-center min-w-0"
              >
                <BrandLogo adaptive variant="lockup" markClassName="h-6 w-6" wordmarkClassName="text-[17px]" />
              </motion.div>
            ) : (
              <motion.div
                key="logo-collapsed"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="flex items-center justify-center w-full"
              >
                <BrandLogo variant="mark" className="h-7 w-7" />
              </motion.div>
            )}
          </AnimatePresence>
          
          {!effectiveCollapsed && (
            <button
              onClick={onToggle}
              className="p-1.5 rounded-md hover:bg-ink/5 transition-colors text-muted hover:text-ink"
              aria-label="Collapse sidebar"
            >
              <ChevronLeft size={18} />
            </button>
          )}
        </div>
      )}

      {/* Command palette trigger (Linear / Raycast pattern) */}
      <div className="px-3 pb-2">
        <button
          type="button"
          onClick={() => window.dispatchEvent(new CustomEvent(OPEN_COMMAND_PALETTE_EVENT))}
          className={cn(
            'group flex h-8 w-full items-center gap-2 rounded-lg border border-line bg-surface px-2.5 text-left text-[13px] text-muted transition-colors hover:border-ink/20 hover:text-ink',
            effectiveCollapsed && 'justify-center px-0'
          )}
          title={effectiveCollapsed ? 'Search or jump to… (⌘K)' : undefined}
        >
          <Search size={14} className="shrink-0" />
          {!effectiveCollapsed && (
            <>
              <span className="flex-1 truncate">Search or jump to…</span>
              <kbd className="kbd">⌘K</kbd>
            </>
          )}
        </button>
      </div>

      {/* Navigation Groups */}
      <nav data-tour="sidebar-nav" className="flex-1 px-3 py-2 space-y-5 overflow-y-auto">
        {navigationGroups.map((group) => (
          <div key={group.id}>
            {!effectiveCollapsed && group.label && (
              <div className="px-2.5 mb-1.5">
                <span className="type-eyebrow text-[10.5px]">{group.label}</span>
              </div>
            )}
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const Icon = iconMap[item.icon];
                const isActive = activeItem === item.id;
                
                return (
                  <button
                    key={item.id}
                    onClick={() => handleNavigate(item.href)}
                    aria-current={isActive ? 'page' : undefined}
                    className={cn(
                      'w-full flex h-8 items-center px-2.5 rounded-lg transition-colors duration-150 text-left group',
                      effectiveCollapsed && 'justify-center px-0',
                      isActive
                        ? 'bg-surface text-ink shadow-[0_0_0_1px_rgb(var(--line)),0_1px_2px_rgba(12,15,20,0.06)]'
                        : 'text-ink/70 hover:bg-ink/[0.04] hover:text-ink'
                    )}
                    title={effectiveCollapsed ? item.label : item.shortcut ? `${item.label} · G then ${item.shortcut}` : undefined}
                  >
                    <span className={cn(
                      'flex-shrink-0 w-4 h-4 flex items-center justify-center',
                      isActive ? 'text-cobalt dark:text-cobalt-soft' : 'text-muted group-hover:text-ink'
                    )}>
                      <Icon size={16} strokeWidth={isActive ? 2.25 : 2} />
                    </span>

                    {!effectiveCollapsed && (
                      <span className={cn('ml-2.5 text-[13.5px]', isActive ? 'font-semibold' : 'font-medium')}>
                        {item.label}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <WorkspaceSwitcher
        variant="sidebar"
        collapsed={effectiveCollapsed}
        activeTeamId={activeTeamId}
        activeTeamName={activeTeamName}
        userTeams={userTeams}
        onActiveTeamChange={onActiveTeamChange}
      />

      {/* Theme Toggle */}
      <div className="px-3 py-2 border-t border-line shrink-0">
        <button
          onClick={handleThemeChange}
          className="w-full flex h-8 items-center px-2.5 rounded-lg transition-colors duration-150 text-left group hover:bg-ink/[0.04]"
          title={effectiveCollapsed ? `${theme.charAt(0).toUpperCase() + theme.slice(1)} Mode` : undefined}
        >
          <div className="flex-shrink-0 w-4 h-4 flex items-center justify-center text-muted">
            {React.createElement(themeIcons[theme], { size: 16 })}
          </div>

          {!effectiveCollapsed && (
            <span className="ml-2.5 text-[13.5px] font-medium text-ink/70">
              {theme.charAt(0).toUpperCase() + theme.slice(1)}
            </span>
          )}
        </button>
      </div>

      {/* Collapse button when collapsed - desktop only; mobile has its own close button */}
      {collapsed && !hideHeader && (
        <div className="px-3 py-3 border-t border-line">
          <button
            onClick={onToggle}
            className="w-full flex items-center justify-center p-2 rounded-lg hover:bg-ink/[0.04] transition-colors text-muted"
            aria-label="Expand sidebar"
          >
            <ChevronRight size={18} />
          </button>
        </div>
      )}
    </div>
    );
  };

  return (
    <>
      {/* Desktop Sidebar */}
      <motion.aside
        variants={sidebarVariants}
        animate={collapsed ? 'closed' : 'open'}
        className={cn(
          'hidden lg:flex flex-col h-screen overflow-hidden bg-paper border-r border-line',
          className
        )}
      >
        <SidebarContent />
      </motion.aside>

      {/* Mobile Menu Button — align with Header row (header: pt safe-area + inner py-3) */}
      <button
        onClick={() => setIsMobileOpen(true)}
        className="lg:hidden fixed z-50 h-10 w-10 min-w-[40px] min-h-[40px] p-0 flex items-center justify-center bg-surface rounded-lg shadow-panel border border-line touch-manipulation"
        style={{
          top: 'calc(env(safe-area-inset-top) + 0.75rem)',
          left: 'max(1rem, env(safe-area-inset-left))',
        }}
        aria-label="Open menu"
      >
        <Menu size={20} className="shrink-0" />
      </button>

      {/* Mobile Sidebar Overlay */}
      <AnimatePresence>
        {isMobileOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="lg:hidden fixed inset-0 bg-black/40 z-40"
            onClick={() => setIsMobileOpen(false)}
          />
        )}
      </AnimatePresence>

      {/* Mobile Sidebar */}
      <AnimatePresence>
        {isMobileOpen && (
          <motion.aside
            initial={{ x: '-100%' }}
            animate={{ x: 0 }}
            exit={{ x: '-100%' }}
            transition={{ type: 'tween', duration: 0.2, ease: 'easeOut' }}
            className="lg:hidden fixed left-0 top-0 h-[100dvh] max-h-[100dvh] w-[min(18rem,85vw)] bg-paper border-r border-line shadow-float z-50 flex flex-col"
            style={{ paddingTop: 'env(safe-area-inset-top)' }}
          >
            <div className="flex-shrink-0 flex h-14 items-center justify-between px-4 border-b border-line">
              <div className="min-w-0">
                <BrandLogo adaptive variant="lockup" markClassName="h-7 w-7" wordmarkClassName="text-lg" />
              </div>
              <button
                onClick={() => setIsMobileOpen(false)}
                className="p-2 rounded-md hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors text-gray-500 dark:text-gray-400 touch-manipulation min-w-[40px] min-h-[40px] flex items-center justify-center"
                aria-label="Close menu"
              >
                <X size={18} />
              </button>
            </div>
            <div className="flex-1 min-h-0 overflow-hidden flex flex-col">
              <SidebarContent hideHeader />
            </div>
          </motion.aside>
        )}
      </AnimatePresence>
    </>
  );
};

export default Sidebar; 
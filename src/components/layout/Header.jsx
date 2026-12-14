import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Search, 
  Bell, 
  Settings, 
  LogOut, 
  ChevronDown,
  Sun,
  Moon,
  Monitor,
  X,
  Gem,
  Users,
} from 'lucide-react';
import { cn } from '../../utils/cn';
import { THEME_MODES, DEFAULT_THEME } from '../../constants';
import { api } from '../../services/api';
import { useLocation } from 'react-router-dom';
import WorkspaceSwitcher from '../WorkspaceSwitcher';

/**
 * Header component with search, notifications, and user menu.
 * User and plan are from props (no static defaults).
 */
const Header = ({
  user,
  planName,
  onSearch,
  /** Mirrors App search state so clearing/dismissing global search updates the input */
  committedSearchQuery = '',
  onThemeChange,
  onLogout,
  onNavigate,
  theme = DEFAULT_THEME,
  className,
  activeTeamId,
  activeTeamName,
  userTeams = [],
  onActiveTeamChange,
}) => {
  const location = useLocation();
  /** Backend profile uses user_email / user_full_name; normalizeSessionUser maps to email / full_name (see api.js). */
  const emailTrimmed =
    (user?.email && String(user.email).trim()) ||
    (user?.user_email && String(user.user_email).trim()) ||
    '';
  const nameFromProfile =
    (user?.full_name && String(user.full_name).trim()) ||
    (user?.user_full_name && String(user.user_full_name).trim()) ||
    ([user?.first_name, user?.last_name].filter(Boolean).join(' ') || '').trim() ||
    '';

  const accountMenuName =
    nameFromProfile ||
    (user?.username && String(user.username).trim()) ||
    (emailTrimmed ? emailTrimmed.split('@')[0] : '') ||
    'Account';
  const accountMenuEmail = emailTrimmed || '—';
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [isThemeMenuOpen, setIsThemeMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState(() => committedSearchQuery || '');
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);

  useEffect(() => {
    setSearchQuery(committedSearchQuery || '');
  }, [committedSearchQuery]);

  useEffect(() => {
    if (mobileSearchOpen && mobileSearchInputRef.current) {
      mobileSearchInputRef.current.focus();
    }
  }, [mobileSearchOpen]);

  const themeMenuRef = useRef(null);
  const notificationsMenuRef = useRef(null);
  const userMenuRef = useRef(null);
  const mobileSearchInputRef = useRef(null);
  const mobileSearchBlurTimerRef = useRef(null);

  const cancelMobileSearchBlurClose = () => {
    if (mobileSearchBlurTimerRef.current != null) {
      window.clearTimeout(mobileSearchBlurTimerRef.current);
      mobileSearchBlurTimerRef.current = null;
    }
  };

  const scheduleMobileSearchClose = () => {
    cancelMobileSearchBlurClose();
    mobileSearchBlurTimerRef.current = window.setTimeout(() => {
      setMobileSearchOpen(false);
      mobileSearchBlurTimerRef.current = null;
    }, 180);
  };

  useEffect(() => {
    return () => cancelMobileSearchBlurClose();
  }, []);

  useEffect(() => {
    const mq = window.matchMedia('(min-width: 768px)');
    const onChange = () => {
      if (mq.matches) {
        cancelMobileSearchBlurClose();
        setMobileSearchOpen(false);
      }
    };
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (themeMenuRef.current && !themeMenuRef.current.contains(event.target)) {
        setIsThemeMenuOpen(false);
      }
      if (notificationsMenuRef.current && !notificationsMenuRef.current.contains(event.target)) {
        setIsNotificationsOpen(false);
      }
      if (userMenuRef.current && !userMenuRef.current.contains(event.target)) {
        setIsUserMenuOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    onSearch?.(searchQuery);
  };

  const handleThemeChange = (newTheme) => {
    onThemeChange?.(newTheme);
    setIsThemeMenuOpen(false);
  };

  const themeOptions = [
    { value: THEME_MODES.LIGHT, icon: Sun, label: 'Light' },
    { value: THEME_MODES.DARK, icon: Moon, label: 'Dark' },
    { value: THEME_MODES.AUTO, icon: Monitor, label: 'Auto' },
  ];

  const [notifications, setNotifications] = useState([]);
  const [notificationsLoading, setNotificationsLoading] = useState(false);
  const [notificationsError, setNotificationsError] = useState(null);
  const [replyNeededCount, setReplyNeededCount] = useState(0);

  const fetchNotifications = async () => {
    setNotificationsLoading(true);
    setNotificationsError(null);
    try {
      const data = await api.notifications.list();
      setNotifications(Array.isArray(data) ? data : []);
    } catch (err) {
      setNotificationsError(err?.message || 'Failed to load notifications');
      setNotifications([]);
    } finally {
      setNotificationsLoading(false);
    }
  };

  useEffect(() => {
    if (user) fetchNotifications();
  }, [user]);

  const fetchReplyNeeded = async () => {
    try {
      const data = await api.tickets.replyNeededCount();
      const c = Number(data?.count || 0);
      setReplyNeededCount(Number.isFinite(c) && c > 0 ? c : 0);
    } catch {
      setReplyNeededCount(0);
    }
  };

  useEffect(() => {
    if (user) fetchReplyNeeded();
  }, [user]);

  useEffect(() => {
    if (!user) return undefined;
    const timer = window.setInterval(() => {
      fetchNotifications();
      fetchReplyNeeded();
    }, 30000);
    return () => window.clearInterval(timer);
  }, [user]);

  useEffect(() => {
    if (isNotificationsOpen && user) fetchNotifications();
  }, [isNotificationsOpen]);

  // Refresh when ticket actions (create, resolve, escalate) trigger from elsewhere
  useEffect(() => {
    const onRefresh = () => {
      if (!user) return;
      fetchNotifications();
      fetchReplyNeeded();
    };
    window.addEventListener('resolvemeq:refresh-notifications', onRefresh);
    return () => window.removeEventListener('resolvemeq:refresh-notifications', onRefresh);
  }, [user]);

  const unreadCount = notifications.filter((n) => !n.is_read).length;

  const handleNotificationClick = async (notification) => {
    if (!notification.is_read) {
      try {
        await api.notifications.markRead(notification.id);
        setNotifications((prev) =>
          prev.map((n) => (n.id === notification.id ? { ...n, is_read: true } : n))
        );
      } catch (_) {}
    }
    if (notification.link && onNavigate) {
      setIsNotificationsOpen(false);
      onNavigate(notification.link);
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await api.notifications.markAllRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
    } catch (_) {}
  };

  return (
    <header className={cn(
      'sticky top-0 z-30 bg-white dark:bg-gray-950 border-b border-gray-200 dark:border-gray-800 pt-[env(safe-area-inset-top)]',
      className
    )}>
      {user && replyNeededCount > 0 && (
        <div className="px-4 sm:px-6 py-2 border-b border-amber-200 dark:border-amber-900/50 bg-amber-50/80 dark:bg-amber-950/25">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm text-amber-900 dark:text-amber-100">
              <span className="font-medium">Support replied.</span>{' '}
              You have {replyNeededCount} ticket{replyNeededCount === 1 ? '' : 's'} waiting for your response.
            </p>
            <button
              type="button"
              onClick={() => onNavigate?.('/tickets')}
              className="text-sm font-medium text-amber-900 hover:text-amber-950 dark:text-amber-100 dark:hover:text-white underline underline-offset-2"
            >
              View tickets
            </button>
          </div>
        </div>
      )}
      {/* Mobile: search icon groups with theme/notifications (not centered). Desktop: search field flexes. */}
      <div
        className={cn(
          'flex items-center gap-2 sm:gap-3 pl-16 lg:pl-6 pr-4 sm:pr-6 py-3 flex-nowrap w-full min-w-0',
          mobileSearchOpen && 'max-md:gap-2'
        )}
      >
        <div
          data-tour="global-search"
          className={cn(
            'min-w-0 flex items-center',
            mobileSearchOpen ? 'flex-1 w-full min-w-0' : 'hidden md:flex md:flex-1'
          )}
        >
          <form data-global-search-field onSubmit={handleSearch} className="relative w-full min-w-0">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 pointer-events-none" size={18} />
            <input
              ref={mobileSearchInputRef}
              type="text"
              placeholder="Search tickets, users, knowledge base..."
              value={searchQuery}
              onChange={(e) => {
                const v = e.target.value;
                setSearchQuery(v);
                if (!v.trim()) onSearch?.('');
              }}
              onFocus={() => {
                cancelMobileSearchBlurClose();
                if (typeof window !== 'undefined' && window.matchMedia('(max-width: 767px)').matches) {
                  setMobileSearchOpen(true);
                  setIsThemeMenuOpen(false);
                  setIsNotificationsOpen(false);
                  setIsUserMenuOpen(false);
                }
              }}
              onBlur={() => {
                if (typeof window !== 'undefined' && window.matchMedia('(max-width: 767px)').matches) {
                  // Keep the wide layout while there is an active query (e.g. user opened results).
                  if (!searchQuery.trim()) {
                    scheduleMobileSearchClose();
                  }
                }
              }}
              className="w-full min-w-0 pl-10 pr-10 py-2 bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent placeholder-gray-500 dark:placeholder-gray-500 text-gray-900 dark:text-gray-100 text-sm transition-colors duration-150"
            />
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => {
                cancelMobileSearchBlurClose();
                setSearchQuery('');
                onSearch?.('');
                setMobileSearchOpen(false);
              }}
              className={cn(
                'absolute right-3 top-1/2 transform -translate-y-1/2 p-1 rounded-md hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors',
                searchQuery ? 'text-gray-500 hover:text-gray-700 dark:hover:text-gray-300' : 'md:hidden text-gray-400'
              )}
              aria-label={searchQuery ? 'Clear search' : 'Close search'}
            >
              <X size={14} />
            </button>
          </form>
        </div>

        <div
          data-tour="header-account"
          className={cn(
            'flex items-center gap-1 sm:gap-2 shrink-0 ml-auto',
            mobileSearchOpen && 'max-md:hidden'
          )}
        >
          {/* Once a workspace is active, it moves into the user menu below (name +
              workspace shown together) instead of a second dropdown here. */}
          {!mobileSearchOpen && !activeTeamId && (
            <WorkspaceSwitcher
              variant="header"
              activeTeamId={activeTeamId}
              activeTeamName={activeTeamName}
              userTeams={userTeams}
              onActiveTeamChange={onActiveTeamChange}
            />
          )}
          {!mobileSearchOpen && (
            <button
              type="button"
              onClick={() => {
                setIsThemeMenuOpen(false);
                setIsNotificationsOpen(false);
                setIsUserMenuOpen(false);
                setMobileSearchOpen(true);
              }}
              className="md:hidden p-2 min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors text-gray-600 dark:text-gray-400"
              aria-label="Open search"
            >
              <Search size={18} />
            </button>
          )}
          {/* Billing Status — compact on small screens */}
          {planName && (
            <>
              <div
                className="md:hidden max-w-[8.5rem] px-2.5 py-1.5 rounded-full border border-primary-200 dark:border-primary-800 bg-primary-50 dark:bg-primary-900/20"
                title={planName}
              >
                <span className="flex items-center gap-1.5">
                  <Gem className="w-3 h-3 text-primary-600 dark:text-primary-300 shrink-0" />
                  <span className="block text-[10px] font-semibold text-primary-700 dark:text-primary-200 uppercase tracking-[0.08em] truncate">
                    {planName}
                  </span>
                </span>
              </div>
              <div className="hidden md:flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-primary-200 dark:border-primary-800 bg-primary-50 dark:bg-primary-900/20">
                <Gem className="w-3.5 h-3.5 text-primary-600 dark:text-primary-300" />
                <span className="text-xs font-semibold text-primary-700 dark:text-primary-200 uppercase tracking-[0.08em]">{planName}</span>
              </div>
            </>
          )}

          {/* Theme Toggle */}
          <div className="relative" ref={themeMenuRef}>
            <button
              onClick={() => {
                setIsThemeMenuOpen(!isThemeMenuOpen);
                setIsNotificationsOpen(false);
                setIsUserMenuOpen(false);
              }}
              className="p-2 min-w-[40px] min-h-[40px] sm:min-w-0 sm:min-h-0 flex items-center justify-center rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors duration-150"
              aria-label="Theme options"
            >
              {themeOptions.find(option => option.value === theme)?.icon && 
                React.createElement(themeOptions.find(option => option.value === theme).icon, { 
                  size: 18,
                  className: "text-gray-600 dark:text-gray-400"
                })
              }
            </button>

            <AnimatePresence>
              {isThemeMenuOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 4 }}
                  className="absolute right-0 mt-2 w-44 max-w-[calc(100vw-2rem)] bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-lg shadow-lg z-50"
                >
                  <div className="p-1">
                    {themeOptions.map((option) => (
                      <button
                        key={option.value}
                        onClick={() => handleThemeChange(option.value)}
                        className={cn(
                          'w-full flex items-center space-x-2.5 px-3 py-2 text-sm rounded-md transition-colors duration-150',
                          theme === option.value
                            ? 'bg-primary-50 dark:bg-primary-900/20 text-primary-700 dark:text-primary-400 font-medium'
                            : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800'
                        )}
                      >
                        <option.icon size={16} />
                        <span>{option.label}</span>
                        {theme === option.value && (
                          <div className="ml-auto w-1.5 h-1.5 bg-primary-600 dark:bg-primary-400 rounded-full" />
                        )}
                      </button>
                    ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Notifications */}
          <div className="relative" ref={notificationsMenuRef}>
            <button
              onClick={() => {
                setIsNotificationsOpen(!isNotificationsOpen);
                setIsUserMenuOpen(false);
                setIsThemeMenuOpen(false);
              }}
              className="p-2 min-w-[40px] min-h-[40px] sm:min-w-0 sm:min-h-0 flex items-center justify-center rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors duration-150 relative"
              aria-label="Notifications"
            >
              <Bell size={18} className="text-gray-600 dark:text-gray-400" />
              {unreadCount > 0 && (
                <span className="absolute top-0.5 right-0.5 w-2 h-2 bg-red-500 rounded-full" />
              )}
            </button>

            <AnimatePresence>
              {isNotificationsOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 4 }}
                  className="absolute right-0 mt-2 w-80 max-w-[min(20rem,calc(100vw-2rem))] bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-lg shadow-lg z-50"
                >
                  <div className="px-4 py-3 border-b border-gray-200 dark:border-gray-800 flex items-center justify-between">
                    <h3 className="text-sm font-semibold text-gray-900 dark:text-white">Notifications</h3>
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        onClick={handleMarkAllRead}
                        className="text-xs text-primary-600 dark:text-primary-400 hover:text-primary-700 dark:hover:text-primary-300 font-medium"
                      >
                        Mark all read
                      </button>
                    )}
                  </div>
                  <div className="max-h-96 overflow-y-auto">
                    {notificationsLoading ? (
                      <div className="p-8 text-center text-gray-500 dark:text-gray-400 text-sm">
                        Loading…
                      </div>
                    ) : notificationsError ? (
                      <div className="p-8 text-center text-red-600 dark:text-red-400 text-sm">
                        {notificationsError}
                      </div>
                    ) : notifications.length === 0 ? (
                      <div className="p-8 text-center text-gray-500 dark:text-gray-400 text-sm">
                        No notifications
                      </div>
                    ) : (
                      notifications.map((notification) => (
                        <button
                          type="button"
                          key={notification.id}
                          onClick={() => handleNotificationClick(notification)}
                          className={cn(
                            'w-full text-left px-4 py-3 border-b border-gray-100 dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors duration-150 cursor-pointer',
                            !notification.is_read && 'bg-primary-50/30 dark:bg-primary-900/10'
                          )}
                        >
                          <div className="flex items-start space-x-3">
                            <div className={cn(
                              'w-1.5 h-1.5 rounded-full mt-1.5 flex-shrink-0',
                              notification.type === 'info' && 'bg-blue-500',
                              notification.type === 'success' && 'bg-green-500',
                              notification.type === 'warning' && 'bg-amber-500',
                              notification.type === 'error' && 'bg-red-500'
                            )} />
                            <div className="flex-1 min-w-0">
                              <p className="text-sm font-medium text-gray-900 dark:text-white">
                                {notification.title}
                              </p>
                              {notification.message && (
                                <p className="text-sm text-gray-600 dark:text-gray-400 mt-0.5 line-clamp-2">
                                  {notification.message}
                                </p>
                              )}
                              <p className="text-xs text-gray-500 dark:text-gray-500 mt-1">
                                {notification.time}
                              </p>
                            </div>
                          </div>
                        </button>
                      ))
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* User Menu */}
          <div className="relative" ref={userMenuRef}>
            {user ? (
              <button
                onClick={() => {
                  setIsUserMenuOpen(!isUserMenuOpen);
                  setIsNotificationsOpen(false);
                  setIsThemeMenuOpen(false);
                }}
                className="flex items-center space-x-2.5 px-1.5 sm:px-2 py-1.5 min-h-[40px] sm:min-h-0 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors duration-150"
                aria-label="User menu"
              >
                <div className="w-7 h-7 bg-primary-600 rounded-full flex items-center justify-center">
                  {user?.avatar || user?.profile_image_url ? (
                    <img src={user.avatar || user.profile_image_url} alt={accountMenuName} className="w-full h-full rounded-full object-cover" />
                  ) : (
                    <span className="text-white font-semibold text-xs">
                      {String(accountMenuName).charAt(0).toUpperCase()}
                    </span>
                  )}
                </div>
                <div className="hidden md:block text-left min-w-0">
                  <p className="text-sm font-medium text-gray-900 dark:text-white truncate max-w-[200px]">{accountMenuName}</p>
                  <p
                    className="text-xs text-gray-500 dark:text-gray-500 truncate max-w-[200px]"
                    title={activeTeamName ? `${activeTeamName} · ${emailTrimmed}` : (emailTrimmed || undefined)}
                  >
                    {activeTeamName ? `${activeTeamName} · ${accountMenuEmail}` : accountMenuEmail}
                  </p>
                </div>
                <ChevronDown size={14} className="text-gray-400 dark:text-gray-500 hidden md:block" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setIsNotificationsOpen(false);
                  setIsThemeMenuOpen(false);
                  setIsUserMenuOpen(false);
                  const next = `${location.pathname}${location.search || ''}`;
                  onNavigate?.(`/login?next=${encodeURIComponent(next)}`);
                }}
                className="px-3 py-2 min-h-[40px] rounded-lg border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 text-sm font-medium text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
              >
                Sign in
              </button>
            )}

            <AnimatePresence>
              {isUserMenuOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 4 }}
                  className="absolute right-0 mt-2 w-64 max-w-[calc(100vw-2rem)] bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-lg shadow-lg z-50"
                >
                  <div className="px-4 py-3 border-b border-gray-200 dark:border-gray-800">
                    <p className="text-sm font-medium text-gray-900 dark:text-white truncate">{accountMenuName}</p>
                    <p className="text-xs text-gray-500 dark:text-gray-500 truncate mt-0.5">{accountMenuEmail}</p>
                  </div>
                  {userTeams.length > 0 && (
                    <div className="p-1 border-b border-gray-200 dark:border-gray-800">
                      <p className="px-3 pt-1.5 pb-1 text-[11px] font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wide">
                        Workspace
                      </p>
                      {userTeams.map((t) => (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => {
                            onActiveTeamChange?.(t.id);
                            setIsUserMenuOpen(false);
                          }}
                          className={cn(
                            'w-full flex items-center gap-2 px-3 py-2 text-sm rounded-md transition-colors duration-150',
                            activeTeamId === t.id
                              ? 'bg-primary-50 dark:bg-primary-900/20 text-primary-700 dark:text-primary-400 font-medium'
                              : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800'
                          )}
                        >
                          <Users size={14} className="shrink-0" />
                          <span className="truncate">{t.name}</span>
                        </button>
                      ))}
                    </div>
                  )}
                  <div className="p-1">
                    <button
                      onClick={() => {
                        setIsUserMenuOpen(false);
                        onNavigate?.('/workspace/settings');
                      }}
                      className="w-full flex items-center space-x-2.5 px-3 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-md transition-colors duration-150"
                    >
                      <Settings size={16} />
                      <span>Settings</span>
                    </button>
                    <button
                      onClick={() => {
                        setIsUserMenuOpen(false);
                        onLogout?.();
                      }}
                      className="w-full flex items-center space-x-2.5 px-3 py-2 text-sm text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-md transition-colors duration-150"
                    >
                      <LogOut size={16} />
                      <span>Sign out</span>
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </header>
  );
};

export default Header; 
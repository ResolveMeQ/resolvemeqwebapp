import React, { useState, useEffect } from 'react';
import AppTour, { TOUR_STORAGE_KEY } from './components/AppTour';
import { Routes, Route, useNavigate, Navigate, useLocation } from 'react-router-dom';
import Layout from './components/layout/Layout';
import Dashboard from './pages/Dashboard';
import Tickets from './pages/Tickets';
import TicketRoute from './pages/TicketRoute';
import Workflows from './pages/Workflows';
import WorkflowTemplates from './pages/WorkflowTemplates';
import AutomationRules from './pages/AutomationRules';
import AutonomyPolicies from './pages/AutonomyPolicies';
import EscalationQueue from './pages/EscalationQueue';
import Analytics from './pages/Analytics';
import Reports from './pages/Reports';
import Teams from './pages/Teams';
import Users from './pages/Users';
import KnowledgeBase from './pages/KnowledgeBase';
import Billing from './pages/Billing';
import Settings from './pages/Settings';
import CommunityQuestionPublic from './pages/CommunityQuestionPublic';
import KnowledgeBaseArticleRoute from './pages/KnowledgeBaseArticleRoute';
import Login from './pages/auth/Login';
import Signup from './pages/auth/Signup';
import ForgotPassword from './pages/auth/ForgotPassword';
import ResetPassword from './pages/auth/ResetPassword';
import Verify from './pages/auth/Verify';
import './index.css';
import { THEME_MODES, DEFAULT_THEME } from './constants';
import { TokenService, api, userCanAccessEscalationQueue } from './services/api';
import { applyThemeToDocument, getLocalTheme, hasLocalTheme, normalizeTheme, setLocalTheme } from './utils/theme';
import { AppRouteSeo } from './seo/KnowledgeBaseSeo';

function safeNextPath(next) {
  const raw = String(next || '').trim();
  if (!raw) return null;
  // Only allow internal relative paths.
  if (!raw.startsWith('/')) return null;
  if (raw.startsWith('//')) return null;
  return raw;
}

function AuthGate({ isAuthenticated, children }) {
  const location = useLocation();
  if (isAuthenticated) return children;
  const next = `${location.pathname}${location.search || ''}`;
  return <Navigate to={`/login?next=${encodeURIComponent(next)}`} replace />;
}

function EscalationQueueGate({ user, children }) {
  if (!userCanAccessEscalationQueue(user)) {
    return <Navigate to="/" replace />;
  }
  return children;
}

function App() {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchQuery, setSearchQuery] = useState('');
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchError, setSearchError] = useState(null);
  const [searchResults, setSearchResults] = useState({
    tickets: [],
    communityResolvedTickets: [],
    knowledgeBase: [],
    communityQuestions: [],
    users: [],
  });
  const [theme, setTheme] = useState(() => getLocalTheme());
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [authPage, setAuthPage] = useState('login');
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [preferences, setPreferences] = useState(null);
  const [userTeams, setUserTeams] = useState([]);
  const [planName, setPlanName] = useState(null);
  const [tourRun, setTourRun] = useState(false);
  const [tourNonce, setTourNonce] = useState(0);

  // Check for existing authentication on mount
  useEffect(() => {
    const checkAuth = async () => {
      const token = TokenService.getAccessToken();
      const savedUser = TokenService.getUser();
      
      if (token && savedUser) {
        setUser(savedUser);
        setIsAuthenticated(true);
      } else if (token) {
        try {
          const userData = await api.auth.getCurrentUser();
          TokenService.setUser(userData);
          setUser(userData);
          setIsAuthenticated(true);
        } catch (error) {
          console.error('Auth check failed:', error);
          TokenService.clearTokens();
        }
      }
      setLoading(false);
    };
    
    checkAuth();
  }, []);

  // Load preferences, user's teams, and subscription (for header plan badge) when authenticated
  const loadUserData = React.useCallback(async () => {
    try {
      const [prefs, teams, sub] = await Promise.all([
        api.settings.getPreferences(),
        api.teams.list().catch(() => []),
        api.billing.getSubscription().catch(() => null),
      ]);
      setPreferences(prefs || null);
      setUserTeams(Array.isArray(teams) ? teams : []);
      const name = sub?.plan_detail?.name ?? sub?.plan?.name ?? null;
      setPlanName(name || null);
      if (prefs) {
        // Once the user has picked a theme on this device, that local choice is
        // authoritative — don't let a stale/racy server read silently flip it back
        // (this used to refire on every loadUserData call, e.g. after Billing's
        // post-checkout refresh, and could revert an explicit local change).
        if (!hasLocalTheme()) {
          const resolved = normalizeTheme(prefs.theme || DEFAULT_THEME);
          setTheme(resolved);
          setLocalTheme(resolved);
          if (!prefs.theme) {
            api.settings.updatePreferences({ theme: resolved }).catch(() => {});
          }
        }
      }
    } catch {
      setPreferences(null);
      setUserTeams([]);
      setPlanName(null);
    }
  }, []);

  useEffect(() => {
    if (!isAuthenticated) {
      setPreferences(null);
      setUserTeams([]);
      setPlanName(null);
      return;
    }
    loadUserData();
  }, [isAuthenticated, loadUserData]);

  useEffect(() => {
    if (!isAuthenticated || loading) return;
    try {
      if (localStorage.getItem(TOUR_STORAGE_KEY)) return;
    } catch {
      return;
    }
    const t = window.setTimeout(() => setTourRun(true), 900);
    return () => clearTimeout(t);
  }, [isAuthenticated, loading]);

  useEffect(() => {
    const onStartTour = () => {
      setTourNonce((n) => n + 1);
      setTourRun(true);
    };
    window.addEventListener('resolvemeq:start-tour', onStartTour);
    return () => window.removeEventListener('resolvemeq:start-tour', onStartTour);
  }, []);

  const handleActiveTeamChange = async (teamId) => {
    try {
      await api.settings.updatePreferences({ active_team: teamId || null });
      const prefs = await api.settings.getPreferences();
      setPreferences(prefs || null);
    } catch (e) {
      console.error('Failed to set active team:', e);
    }
  };

  useEffect(() => {
    applyThemeToDocument(theme);
  }, [theme]);

  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const handleSystemThemeChange = () => {
      if (theme === THEME_MODES.AUTO) {
        applyThemeToDocument(THEME_MODES.AUTO);
      }
    };

    mediaQuery.addEventListener('change', handleSystemThemeChange);
    return () => mediaQuery.removeEventListener('change', handleSystemThemeChange);
  }, [theme]);

  const handleThemeChange = React.useCallback((newTheme) => {
    const resolved = normalizeTheme(newTheme);
    setTheme(resolved);
    setLocalTheme(resolved);
    if (isAuthenticated) {
      api.settings.updatePreferences({ theme: resolved }).catch(() => {});
    }
  }, [isAuthenticated]);

  const handleNavigate = (to) => {
    const path = typeof to === 'string' && to.startsWith('/') ? to : `/${to}`;
    navigate(path);
  };

  const handleSearch = async (query) => {
    const trimmed = (query || '').trim();
    setSearchQuery(trimmed);

    if (!trimmed) {
      setSearchResults({ tickets: [], communityResolvedTickets: [], knowledgeBase: [], communityQuestions: [], users: [] });
      setSearchError(null);
      setSearchLoading(false);
      return;
    }

    setSearchLoading(true);
    setSearchError(null);

    try {
      const [ticketSearch, kbArticles, communityQuestions, teamMembers] = await Promise.all([
        api.tickets.search({ q: trimmed }).catch(() => ({})),
        api.knowledgeBase.search(trimmed).catch(() => []),
        api.knowledgeBase.listCommunityQuestions({ q: trimmed, sort: 'votes' }).catch(() => []),
        api.users.listTeamMembers().catch(() => []),
      ]);

      const lower = trimmed.toLowerCase();
      const usersFiltered = (Array.isArray(teamMembers) ? teamMembers : []).filter((u) => {
        const fullName = u.full_name || `${u.first_name || ''} ${u.last_name || ''}`.trim();
        return (
          (fullName && fullName.toLowerCase().includes(lower)) ||
          (u.email && u.email.toLowerCase().includes(lower)) ||
          (u.username && u.username.toLowerCase().includes(lower))
        );
      });

      const mine = Array.isArray(ticketSearch?.my_tickets)
        ? ticketSearch.my_tickets
        : Array.isArray(ticketSearch)
          ? ticketSearch
          : [];
      const community = Array.isArray(ticketSearch?.community_resolved)
        ? ticketSearch.community_resolved
        : [];

      setSearchResults({
        tickets: mine,
        communityResolvedTickets: community,
        knowledgeBase: Array.isArray(kbArticles) ? kbArticles : [],
        communityQuestions: Array.isArray(communityQuestions) ? communityQuestions : [],
        users: usersFiltered,
      });
    } catch (err) {
      console.error('Global search failed:', err);
      setSearchError(err?.message || 'Search failed. Please try again.');
      setSearchResults({ tickets: [], communityResolvedTickets: [], knowledgeBase: [], communityQuestions: [], users: [] });
    } finally {
      setSearchLoading(false);
    }
  };

  const handleLogout = () => {
    api.auth.logout();
    setIsAuthenticated(false);
    setUser(null);
    setTourRun(false);
    const next = safeNextPath(`${location.pathname}${location.search || ''}`) || '/';
    navigate(`/login?next=${encodeURIComponent(next)}`);
  };

  // Authentication handlers
  const handleLogin = (loginData) => {
    setUser(loginData.user);
    setIsAuthenticated(true);
    const params = new URLSearchParams(window.location.search || '');
    const nextParam = safeNextPath(params.get('next'));
    navigate(nextParam || '/');
  };

  const handleSignup = (userData) => {
    setAuthPage('login');
    navigate('/login');
  };

  const layoutProps = {
    user,
    planName,
    onNavigate: handleNavigate,
    onSearch: handleSearch,
    onThemeChange: handleThemeChange,
    onLogout: handleLogout,
    theme,
    searchQuery,
    searchResults,
    searchLoading,
    searchError,
    activeTeamId: preferences?.active_team,
    activeTeamName: preferences?.active_team_name,
    userTeams,
    onActiveTeamChange: handleActiveTeamChange,
    onRefreshUserData: loadUserData,
  };

  const renderMainRoutes = () => (
    <Routes>
      <Route path="/community/q/:slugAndId" element={<CommunityQuestionPublic />} />
      <Route path="/knowledge-base/article/:slugAndId" element={<KnowledgeBaseArticleRoute />} />
      <Route
        path="/"
        element={
          <AuthGate isAuthenticated={isAuthenticated}>
            <Layout {...layoutProps}><Dashboard /></Layout>
          </AuthGate>
        }
      />
      <Route
        path="/tickets"
        element={
          <AuthGate isAuthenticated={isAuthenticated}>
            <Layout {...layoutProps}><Tickets /></Layout>
          </AuthGate>
        }
      />
      <Route
        path="/tickets/:id"
        element={
          <AuthGate isAuthenticated={isAuthenticated}>
            <Layout {...layoutProps}><TicketRoute /></Layout>
          </AuthGate>
        }
      />
      <Route
        path="/workflows"
        element={
          <AuthGate isAuthenticated={isAuthenticated}>
            <Layout {...layoutProps}><Workflows /></Layout>
          </AuthGate>
        }
      />
      <Route
        path="/workflows/templates"
        element={
          <AuthGate isAuthenticated={isAuthenticated}>
            <Layout {...layoutProps}><WorkflowTemplates /></Layout>
          </AuthGate>
        }
      />
      <Route
        path="/settings/automation"
        element={
          <AuthGate isAuthenticated={isAuthenticated}>
            <Layout {...layoutProps}><AutomationRules /></Layout>
          </AuthGate>
        }
      />
      <Route
        path="/settings/autonomy"
        element={
          <AuthGate isAuthenticated={isAuthenticated}>
            <Layout {...layoutProps}><AutonomyPolicies /></Layout>
          </AuthGate>
        }
      />
      <Route
        path="/escalation-queue"
        element={
          <AuthGate isAuthenticated={isAuthenticated}>
            <EscalationQueueGate user={user}>
              <Layout {...layoutProps}><EscalationQueue /></Layout>
            </EscalationQueueGate>
          </AuthGate>
        }
      />
      <Route
        path="/analytics"
        element={
          <AuthGate isAuthenticated={isAuthenticated}>
            <Layout {...layoutProps}><Analytics /></Layout>
          </AuthGate>
        }
      />
      <Route
        path="/reports"
        element={
          <AuthGate isAuthenticated={isAuthenticated}>
            <Layout {...layoutProps}><Reports /></Layout>
          </AuthGate>
        }
      />
      <Route
        path="/teams"
        element={
          <AuthGate isAuthenticated={isAuthenticated}>
            <Layout {...layoutProps}><Teams /></Layout>
          </AuthGate>
        }
      />
      <Route
        path="/users"
        element={
          <AuthGate isAuthenticated={isAuthenticated}>
            <Layout {...layoutProps}><Users /></Layout>
          </AuthGate>
        }
      />
      <Route
        path="/knowledge-base"
        element={
          <Layout {...layoutProps}>
            <KnowledgeBase isAuthenticated={isAuthenticated} activeTeamId={preferences?.active_team} />
          </Layout>
        }
      />
      <Route
        path="/billing"
        element={
          <AuthGate isAuthenticated={isAuthenticated}>
            <Layout {...layoutProps}><Billing /></Layout>
          </AuthGate>
        }
      />
      <Route
        path="/settings"
        element={
          <AuthGate isAuthenticated={isAuthenticated}>
            <Layout {...layoutProps}><Settings /></Layout>
          </AuthGate>
        }
      />
      <Route
        path="/settings/integrations"
        element={
          <AuthGate isAuthenticated={isAuthenticated}>
            <Layout {...layoutProps}><Settings initialTab="integrations" /></Layout>
          </AuthGate>
        }
      />
      <Route
        path="/login"
        element={
          isAuthenticated
            ? <Navigate to="/" replace />
            : <Login
                onLogin={handleLogin}
                onNavigateToSignup={() => navigate('/signup')}
                onNavigateToForgotPassword={() => navigate('/forgot-password')}
              />
        }
      />
      <Route
        path="/signup"
        element={
          isAuthenticated
            ? <Navigate to="/" replace />
            : <Signup
                onSignup={handleSignup}
                onNavigateToLogin={() => navigate('/login')}
                onGoogleSignedIn={handleLogin}
              />
        }
      />
      <Route
        path="/verify"
        element={isAuthenticated ? <Navigate to="/" replace /> : <Verify onNavigateToLogin={() => navigate('/login')} />}
      />
      <Route
        path="/forgot-password"
        element={isAuthenticated ? <Navigate to="/" replace /> : <ForgotPassword onNavigateToLogin={() => navigate('/login')} />}
      />
      <Route
        path="/reset-password"
        element={isAuthenticated ? <Navigate to="/" replace /> : <ResetPassword onNavigateToLogin={() => navigate('/login')} />}
      />
      <Route path="*" element={<Navigate to="/knowledge-base" replace />} />
    </Routes>
  );

  // Show loading spinner while checking authentication
  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-950 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-10 w-10 border-2 border-gray-200 dark:border-gray-800 border-t-primary-600 mx-auto mb-4"></div>
          <p className="text-gray-600 dark:text-gray-300">Loading...</p>
        </div>
      </div>
    );
  }

  const hasTeamSwitcher = true;
  const isKnowledgeBaseRoute = location.pathname.startsWith('/knowledge-base');

  return (
    <>
      {!isKnowledgeBaseRoute && <AppRouteSeo />}
      {isAuthenticated && (
        <AppTour
          key={tourNonce}
          run={tourRun}
          setRun={setTourRun}
          hasTeamSwitcher={hasTeamSwitcher}
        />
      )}
      {renderMainRoutes()}
    </>
  );
}

export default App;

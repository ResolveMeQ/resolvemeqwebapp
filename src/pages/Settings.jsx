import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Settings as SettingsIcon,
  Bell,
  Palette,
  Save,
  CheckCircle,
  PlayCircle,
  Shield,
} from 'lucide-react';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import { api, TokenService } from '../services/api';
import { cn } from '../utils/cn';
import { SettingsPageSkeleton } from '../components/ui/Skeleton';
import { DEFAULT_THEME } from '../constants';
import { normalizeTheme, hasLocalTheme, getLocalTheme } from '../utils/theme';

/**
 * Settings page component with comprehensive configuration options
 * Account and workspace settings. Integrations live on the Connect page (pages/Connect.jsx).
 */
const Settings = ({ onThemeChange, theme }) => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [activeTab, setActiveTab] = useState('general');
  const [loading, setLoading] = useState(true);
  const [saved, setSaved] = useState(false);
  const [preferences, setPreferences] = useState(null);
  const [toast, setToast] = useState(null);

  const showToast = useCallback((message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3500);
  }, []);

  const [profile, setProfile] = useState(null);
  const [profileSettings, setProfileSettings] = useState({ bio: '', location: '', city: '' });

  useEffect(() => {
    loadPreferences();
    loadProfile();
  }, []);

  const loadProfile = async () => {
    try {
      const data = await api.settings.getProfile();
      setProfile(data);
      if (data) {
        setProfileSettings({
          first_name: data.first_name ?? '',
          last_name: data.last_name ?? '',
          bio: data.bio ?? '',
          location: data.location ?? '',
          city: data.city ?? '',
        });
      }
    } catch (error) {
      console.error('Error loading profile:', error);
      showToast(error?.message || 'Failed to load profile.', 'error');
    }
  };

  const loadPreferences = async () => {
    try {
      setLoading(true);
      const data = await api.settings.getPreferences();
      setPreferences(data);
      if (data) {
        const effectiveTheme = theme ?? (hasLocalTheme() ? getLocalTheme() : (data.theme ?? DEFAULT_THEME));
        const selectedTheme = normalizeTheme(effectiveTheme);
        setNotificationSettings({
          emailNotifications: data.email_notifications ?? true,
          pushNotifications: data.push_notifications ?? true,
          ticketUpdates: data.ticket_updates ?? true,
          systemAlerts: data.system_alerts ?? true,
          dailyDigest: data.daily_digest ?? false,
          communityNewQuestions: data.community_new_questions ?? true,
          communityAnswers: data.community_answers ?? true,
          communityComments: data.community_comments ?? true,
          communityMentions: data.community_mentions ?? true,
        });
        setGeneralSettings({
          timezone: data.timezone ?? 'UTC',
          language: data.language ?? 'en'
        });
        setAppearanceSettings({
          theme: selectedTheme
        });
      }
    } catch (error) {
      console.error('Error loading preferences:', error);
      showToast(error?.message || 'Failed to load preferences.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const [generalSettings, setGeneralSettings] = useState({ timezone: '', language: '' });
  const [appearanceSettings, setAppearanceSettings] = useState({ theme: DEFAULT_THEME });
  const [notificationSettings, setNotificationSettings] = useState({
    emailNotifications: true,
    pushNotifications: true,
    ticketUpdates: true,
    systemAlerts: true,
    dailyDigest: false,
    communityNewQuestions: true,
    communityAnswers: true,
    communityComments: true,
    communityMentions: true,
  });
  const [workspacePermissions, setWorkspacePermissions] = useState(null);
  const loadWorkspacePermissions = useCallback(async (teamId) => {
    if (!teamId) {
      setWorkspacePermissions(null);
      return;
    }
    try {
      const team = await api.teams.get(teamId);
      setWorkspacePermissions(team?.workspace_permissions || null);
    } catch {
      setWorkspacePermissions(null);
    }
  }, []);

  useEffect(() => {
    loadWorkspacePermissions(preferences?.active_team);
  }, [preferences?.active_team, loadWorkspacePermissions]);

  const canViewAuditLog = Boolean(workspacePermissions?.view_audit_log);

  const [auditEvents, setAuditEvents] = useState([]);
  const [auditTotal, setAuditTotal] = useState(0);
  const [auditLoading, setAuditLoading] = useState(false);
  const [auditExporting, setAuditExporting] = useState(false);
  const [auditFilter, setAuditFilter] = useState('');

  useEffect(() => {
    if (!theme) return;
    setAppearanceSettings((prev) => ({ ...prev, theme: normalizeTheme(theme) }));
  }, [theme]);

  const handleAppearanceThemeSelect = useCallback(
    (themeValue) => {
      const resolved = normalizeTheme(themeValue);
      setAppearanceSettings((prev) => ({ ...prev, theme: resolved }));
      onThemeChange?.(resolved);
    },
    [onThemeChange]
  );

  const loadAuditEvents = useCallback(async () => {
    const teamId = preferences?.active_team;
    if (!teamId) {
      setAuditEvents([]);
      setAuditTotal(0);
      return;
    }
    try {
      setAuditLoading(true);
      const params = { limit: 50 };
      if (auditFilter) params.event_type = auditFilter;
      const data = await api.audit.events(params);
      setAuditEvents(data?.events || []);
      setAuditTotal(data?.total ?? 0);
    } catch (e) {
      setAuditEvents([]);
      setAuditTotal(0);
      if (e?.message && !e.message.includes('403')) {
        showToast(e.message, 'error');
      }
    } finally {
      setAuditLoading(false);
    }
  }, [preferences?.active_team, auditFilter, showToast]);

  const handleExportAudit = async () => {
    try {
      setAuditExporting(true);
      const params = { export_format: 'csv' };
      if (auditFilter) params.event_type = auditFilter;
      await api.audit.export(params);
      showToast('Audit log exported.');
      await loadAuditEvents();
    } catch (e) {
      showToast(e?.message || 'Could not export audit log.', 'error');
    } finally {
      setAuditExporting(false);
    }
  };

  useEffect(() => {
    const t = searchParams.get('tab');
    if (t === 'integrations') {
      const next = new URLSearchParams(searchParams);
      next.delete('tab');
      const qs = next.toString();
      navigate(`/connect${qs ? `?${qs}` : ''}`, { replace: true });
      return;
    }
    if (t && ['general', 'notifications', 'appearance', 'security'].includes(t)) {
      setActiveTab(t);
    }
  }, [searchParams, navigate]);


  useEffect(() => {
    if (activeTab !== 'security' || !preferences?.active_team) return;
    loadAuditEvents();
  }, [activeTab, preferences?.active_team, loadAuditEvents]);

  const tabs = [
    { id: 'general', label: 'General', icon: SettingsIcon },
    { id: 'notifications', label: 'Notifications', icon: Bell },
    { id: 'security', label: 'Security', icon: Shield },
    { id: 'appearance', label: 'Appearance', icon: Palette }
  ];

  const handleSave = async () => {
    setLoading(true);
    try {
      const savedTheme = normalizeTheme(theme ?? appearanceSettings.theme ?? DEFAULT_THEME);
      const preferencesData = {
        email_notifications: notificationSettings.emailNotifications,
        push_notifications: notificationSettings.pushNotifications,
        ticket_updates: notificationSettings.ticketUpdates,
        system_alerts: notificationSettings.systemAlerts,
        daily_digest: notificationSettings.dailyDigest,
        community_new_questions: notificationSettings.communityNewQuestions,
        community_answers: notificationSettings.communityAnswers,
        community_comments: notificationSettings.communityComments,
        community_mentions: notificationSettings.communityMentions,
        timezone: generalSettings.timezone || 'UTC',
        language: generalSettings.language || 'en',
        theme: savedTheme,
      };
      await api.settings.updatePreferences(preferencesData);
      onThemeChange?.(savedTheme);

      const profilePayload = {
        first_name: profileSettings.first_name ?? '',
        last_name: profileSettings.last_name ?? '',
        bio: profileSettings.bio ?? '',
        location: profileSettings.location ?? '',
        city: profileSettings.city ?? '',
      };
      await api.settings.updateProfile(profilePayload);
      setProfile((prev) => (prev ? { ...prev, ...profilePayload } : null));

      try {
        const me = await api.auth.getCurrentUser();
        TokenService.setUser(me);
      } catch {
        /* header name updates on next navigation if profile fetch fails */
      }

      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
      showToast('Settings saved successfully');
    } catch (error) {
      console.error('Error saving settings:', error);
      showToast(error?.message || 'Failed to save settings.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const inputClass = 'input-enterprise';
  const labelClass = 'block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1.5 uppercase tracking-wide';
  const toggleTrackClass = 'w-11 h-6 bg-gray-200 dark:bg-gray-700 peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-primary-500 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[""] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary-600';

  const renderGeneralSettings = () => (
    <div className="space-y-4">
      <Card>
        <div className="p-6">
          <h3 className="text-base font-semibold text-gray-900 dark:text-white mb-1">Profile</h3>
          <p className="text-sm text-gray-600 dark:text-gray-400 mb-6">Update your personal information</p>
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className={labelClass}>First name</label>
                <input
                  type="text"
                  value={profileSettings.first_name}
                  onChange={(e) => setProfileSettings((prev) => ({ ...prev, first_name: e.target.value }))}
                  className={inputClass}
                  placeholder="Jane"
                  autoComplete="given-name"
                />
              </div>
              <div>
                <label className={labelClass}>Last name</label>
                <input
                  type="text"
                  value={profileSettings.last_name}
                  onChange={(e) => setProfileSettings((prev) => ({ ...prev, last_name: e.target.value }))}
                  className={inputClass}
                  placeholder="Doe"
                  autoComplete="family-name"
                />
              </div>
            </div>
            <div>
              <label className={labelClass}>Bio</label>
              <textarea
                value={profileSettings.bio}
                onChange={(e) => setProfileSettings(prev => ({ ...prev, bio: e.target.value }))}
                className={inputClass}
                rows={3}
                placeholder="Tell us about yourself"
              />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className={labelClass}>Location</label>
                <input
                  type="text"
                  value={profileSettings.location}
                  onChange={(e) => setProfileSettings(prev => ({ ...prev, location: e.target.value }))}
                  className={inputClass}
                  placeholder="e.g., United States"
                />
              </div>
              <div>
                <label className={labelClass}>City</label>
                <input
                  type="text"
                  value={profileSettings.city}
                  onChange={(e) => setProfileSettings(prev => ({ ...prev, city: e.target.value }))}
                  className={inputClass}
                  placeholder="e.g., San Francisco"
                />
              </div>
            </div>
          </div>
        </div>
      </Card>

      <Card>
        <div className="p-6">
          <h3 className="text-base font-semibold text-gray-900 dark:text-white mb-1">Regional Settings</h3>
          <p className="text-sm text-gray-600 dark:text-gray-400 mb-6">Configure timezone and language preferences</p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className={labelClass}>Timezone</label>
              <select
                value={generalSettings.timezone}
                onChange={(e) => setGeneralSettings(prev => ({ ...prev, timezone: e.target.value }))}
                className={inputClass}
              >
                <option value="UTC">UTC</option>
                <option value="America/New_York">Eastern Time (ET)</option>
                <option value="America/Chicago">Central Time (CT)</option>
                <option value="America/Denver">Mountain Time (MT)</option>
                <option value="America/Los_Angeles">Pacific Time (PT)</option>
                <option value="Europe/London">London (GMT)</option>
                <option value="Europe/Paris">Paris (CET)</option>
                <option value="Asia/Tokyo">Tokyo (JST)</option>
              </select>
            </div>
            <div>
              <label className={labelClass}>Language</label>
              <select
                value={generalSettings.language}
                onChange={(e) => setGeneralSettings(prev => ({ ...prev, language: e.target.value }))}
                className={inputClass}
              >
                <option value="en">English</option>
                <option value="es">Spanish</option>
                <option value="fr">French</option>
                <option value="de">German</option>
                <option value="ja">Japanese</option>
              </select>
            </div>
          </div>
        </div>
      </Card>
    </div>
  );

  const renderNotificationSettings = () => (
    <div className="space-y-4">
      <Card>
        <div className="p-6">
          <h3 className="text-base font-semibold text-gray-900 dark:text-white mb-1">Notification Preferences</h3>
          <p className="text-sm text-gray-600 dark:text-gray-400 mb-6">Manage how you receive notifications</p>
          <div className="space-y-5">
            <div className="flex items-center justify-between py-3 border-b border-gray-200 dark:border-gray-800 last:border-0">
              <div>
                <h4 className="text-sm font-medium text-gray-900 dark:text-white">Email notifications</h4>
                <p className="text-xs text-gray-600 dark:text-gray-400 mt-0.5">Receive notifications via email</p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input type="checkbox" checked={notificationSettings.emailNotifications} onChange={(e) => setNotificationSettings(prev => ({ ...prev, emailNotifications: e.target.checked }))} className="sr-only peer" />
                <div className={toggleTrackClass} />
              </label>
            </div>
            <div className="flex items-center justify-between py-3 border-b border-gray-200 dark:border-gray-800 last:border-0">
              <div>
                <h4 className="text-sm font-medium text-gray-900 dark:text-white">Push notifications</h4>
                <p className="text-xs text-gray-600 dark:text-gray-400 mt-0.5">Receive browser push notifications</p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input type="checkbox" checked={notificationSettings.pushNotifications} onChange={(e) => setNotificationSettings(prev => ({ ...prev, pushNotifications: e.target.checked }))} className="sr-only peer" />
                <div className={toggleTrackClass} />
              </label>
            </div>
            <div className="flex items-center justify-between py-3 border-b border-gray-200 dark:border-gray-800 last:border-0">
              <div>
                <h4 className="text-sm font-medium text-gray-900 dark:text-white">Ticket updates</h4>
                <p className="text-xs text-gray-600 dark:text-gray-400 mt-0.5">Notify when tickets are updated</p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input type="checkbox" checked={notificationSettings.ticketUpdates} onChange={(e) => setNotificationSettings(prev => ({ ...prev, ticketUpdates: e.target.checked }))} className="sr-only peer" />
                <div className={toggleTrackClass} />
              </label>
            </div>
            <div className="flex items-center justify-between py-3 border-b border-gray-200 dark:border-gray-800 last:border-0">
              <div>
                <h4 className="text-sm font-medium text-gray-900 dark:text-white">System alerts</h4>
                <p className="text-xs text-gray-600 dark:text-gray-400 mt-0.5">Receive system-wide alerts</p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input type="checkbox" checked={notificationSettings.systemAlerts} onChange={(e) => setNotificationSettings(prev => ({ ...prev, systemAlerts: e.target.checked }))} className="sr-only peer" />
                <div className={toggleTrackClass} />
              </label>
            </div>
            <div className="flex items-center justify-between py-3 border-b border-gray-200 dark:border-gray-800 last:border-0">
              <div>
                <h4 className="text-sm font-medium text-gray-900 dark:text-white">Daily digest</h4>
                <p className="text-xs text-gray-600 dark:text-gray-400 mt-0.5">Receive a daily summary email</p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input type="checkbox" checked={notificationSettings.dailyDigest} onChange={(e) => setNotificationSettings(prev => ({ ...prev, dailyDigest: e.target.checked }))} className="sr-only peer" />
                <div className={toggleTrackClass} />
              </label>
            </div>
            <div className="flex items-center justify-between py-3 border-b border-gray-200 dark:border-gray-800 last:border-0">
              <div>
                <h4 className="text-sm font-medium text-gray-900 dark:text-white">Community: new questions</h4>
                <p className="text-xs text-gray-600 dark:text-gray-400 mt-0.5">Notify when teammates ask new community questions</p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input type="checkbox" checked={notificationSettings.communityNewQuestions} onChange={(e) => setNotificationSettings(prev => ({ ...prev, communityNewQuestions: e.target.checked }))} className="sr-only peer" />
                <div className={toggleTrackClass} />
              </label>
            </div>
            <div className="flex items-center justify-between py-3 border-b border-gray-200 dark:border-gray-800 last:border-0">
              <div>
                <h4 className="text-sm font-medium text-gray-900 dark:text-white">Community: answers</h4>
                <p className="text-xs text-gray-600 dark:text-gray-400 mt-0.5">Notify when your questions get answers or your answers are accepted</p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input type="checkbox" checked={notificationSettings.communityAnswers} onChange={(e) => setNotificationSettings(prev => ({ ...prev, communityAnswers: e.target.checked }))} className="sr-only peer" />
                <div className={toggleTrackClass} />
              </label>
            </div>
            <div className="flex items-center justify-between py-3 border-b border-gray-200 dark:border-gray-800 last:border-0">
              <div>
                <h4 className="text-sm font-medium text-gray-900 dark:text-white">Community: comments</h4>
                <p className="text-xs text-gray-600 dark:text-gray-400 mt-0.5">Notify when your community threads receive comments</p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input type="checkbox" checked={notificationSettings.communityComments} onChange={(e) => setNotificationSettings(prev => ({ ...prev, communityComments: e.target.checked }))} className="sr-only peer" />
                <div className={toggleTrackClass} />
              </label>
            </div>
            <div className="flex items-center justify-between py-3 border-b border-gray-200 dark:border-gray-800 last:border-0">
              <div>
                <h4 className="text-sm font-medium text-gray-900 dark:text-white">Community: mentions</h4>
                <p className="text-xs text-gray-600 dark:text-gray-400 mt-0.5">Notify when someone @mentions you in community Q&amp;A</p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input type="checkbox" checked={notificationSettings.communityMentions} onChange={(e) => setNotificationSettings(prev => ({ ...prev, communityMentions: e.target.checked }))} className="sr-only peer" />
                <div className={toggleTrackClass} />
              </label>
            </div>
          </div>
        </div>
      </Card>
    </div>
  );

  const renderAppearance = () => (
    <div className="space-y-4">
      <Card>
        <div className="p-6">
          <h3 className="text-base font-semibold text-gray-900 dark:text-white mb-1">Theme</h3>
          <p className="text-sm text-gray-600 dark:text-gray-400 mb-6">Choose your preferred interface theme</p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {['light', 'dark', 'auto'].map((themeValue) => (
              <button
                key={themeValue}
                type="button"
                onClick={() => handleAppearanceThemeSelect(themeValue)}
                className={cn(
                  'border-2 rounded-lg p-4 text-center cursor-pointer transition-colors duration-150',
                  appearanceSettings.theme === themeValue
                    ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/20'
                    : 'border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600'
                )}
              >
                <div className={cn(
                  'w-full h-20 rounded-lg mb-3',
                  themeValue === 'light' && 'bg-gradient-to-br from-gray-100 to-gray-200',
                  themeValue === 'dark' && 'bg-gradient-to-br from-gray-700 to-gray-900',
                  themeValue === 'auto' && 'bg-gradient-to-br from-gray-100 via-gray-400 to-gray-900'
                )} />
                <span className="text-sm font-medium text-gray-900 dark:text-white capitalize">{themeValue}</span>
              </button>
            ))}
          </div>
        </div>
      </Card>

      <Card>
        <div className="p-6">
          <h3 className="text-base font-semibold text-gray-900 dark:text-white mb-1">Setup checklist</h3>
          <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
            Show the workspace setup steps on the dashboard again.
          </p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              window.dispatchEvent(new CustomEvent('resolvemeq:show-setup-checklist'));
              showToast('Setup checklist is back on the dashboard.', 'success');
            }}
          >
            <PlayCircle size={16} className="mr-2" />
            Show setup checklist
          </Button>
        </div>
      </Card>
    </div>
  );

  const renderSecuritySettings = () => (
    <div className="space-y-4">
      {!preferences?.active_team && (
        <Card className="p-4 border-amber-200 dark:border-amber-900/50 bg-amber-50/80 dark:bg-amber-950/30">
          <p className="text-sm text-amber-900 dark:text-amber-200">Select a workspace to view security settings.</p>
        </Card>
      )}
      {preferences?.active_team && !canViewAuditLog && (
        <Card className="p-4 border-amber-200 dark:border-amber-900/50 bg-amber-50/80 dark:bg-amber-950/30">
          <p className="text-sm text-amber-900 dark:text-amber-200">
            The compliance audit log is available to workspace owners and teammates with Audit log permission.
          </p>
        </Card>
      )}
      {canViewAuditLog && (
      <Card>
        <div className="p-6 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h3 className="text-base font-semibold text-gray-900 dark:text-white">Compliance audit log</h3>
              <p className="text-sm text-gray-600 dark:text-gray-400 mt-1 max-w-2xl">
                Append-only record of security-relevant actions for your workspace. Available to workspace owners for SOC2 and security reviews.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" size="sm" type="button" loading={auditLoading} onClick={loadAuditEvents}>
                Refresh
              </Button>
              <Button variant="primary" size="sm" type="button" loading={auditExporting} onClick={handleExportAudit}>
                Export CSV
              </Button>
            </div>
          </div>
          <div className="flex flex-wrap gap-3 items-end">
            <div>
              <label className={labelClass}>Event type</label>
              <select
                className={inputClass}
                value={auditFilter}
                onChange={(e) => setAuditFilter(e.target.value)}
              >
                <option value="">All events</option>
                <option value="ticket.created">Ticket created</option>
                <option value="ticket.escalated">Ticket escalated</option>
                <option value="ticket.resolved">Ticket resolved</option>
                <option value="workflow.step.completed">Workflow step completed</option>
                <option value="rule.executed">Rule executed</option>
                <option value="rule.created">Rule created</option>
                <option value="rule.updated">Rule updated</option>
                <option value="rule.deleted">Rule deleted</option>
                <option value="msp.enabled">MSP enabled</option>
                <option value="msp.client_created">MSP client created</option>
                <option value="audit.exported">Audit exported</option>
              </select>
            </div>
            <Button variant="outline" size="sm" type="button" onClick={loadAuditEvents}>
              Apply filter
            </Button>
          </div>
          {!preferences?.active_team ? (
            <p className="text-sm text-gray-600 dark:text-gray-400">Select an active workspace in Teams to view its audit log.</p>
          ) : auditLoading ? (
            <p className="text-sm text-gray-500">Loading audit events…</p>
          ) : auditEvents.length ? (
            <div className="overflow-x-auto border border-gray-200 dark:border-gray-700 rounded-lg">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-xs uppercase text-gray-500 dark:text-gray-400 border-b border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/40">
                    <th className="py-2 px-3">Time</th>
                    <th className="py-2 px-3">Event</th>
                    <th className="py-2 px-3">Actor</th>
                    <th className="py-2 px-3">Summary</th>
                  </tr>
                </thead>
                <tbody>
                  {auditEvents.map((event) => (
                    <tr key={event.id} className="border-b border-gray-100 dark:border-gray-800">
                      <td className="py-2 px-3 text-xs text-gray-500 whitespace-nowrap">
                        {event.created_at ? new Date(event.created_at).toLocaleString() : '—'}
                      </td>
                      <td className="py-2 px-3 font-mono text-xs">{event.event_type}</td>
                      <td className="py-2 px-3 text-xs">{event.actor_email || 'system'}</td>
                      <td className="py-2 px-3">{event.summary}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-sm text-gray-600 dark:text-gray-400">No audit events yet for this workspace.</p>
          )}
          {auditTotal > auditEvents.length && (
            <p className="text-xs text-gray-500">Showing {auditEvents.length} of {auditTotal} events. Export CSV for the full set (up to 10,000).</p>
          )}
        </div>
      </Card>
      )}
    </div>
  );

  const renderContent = () => {
    switch (activeTab) {
      case 'general':
        return renderGeneralSettings();
      case 'notifications':
        return renderNotificationSettings();
      case 'security':
        return renderSecuritySettings();
      case 'appearance':
        return renderAppearance();
      default:
        return renderGeneralSettings();
    }
  };

  if (loading && preferences === null) {
    return <SettingsPageSkeleton />;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900 dark:text-white tracking-tight">Settings</h1>
          <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
            Your profile, notifications, security, and appearance. Channels and tools live under Connect.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <AnimatePresence>
            {saved && (
              <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                className="flex items-center gap-2 text-green-600 dark:text-green-400"
              >
                <CheckCircle size={16} />
                <span className="text-sm font-medium">Saved</span>
              </motion.div>
            )}
          </AnimatePresence>
          <Button
            variant="primary"
            size="md"
            onClick={handleSave}
            disabled={loading}
            loading={loading}
          >
            <Save size={16} className="mr-2" />
            Save changes
          </Button>
        </div>
      </div>

      <Card>
        <div className="p-4">
          <div className="flex flex-wrap gap-2">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  'flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors duration-150',
                  activeTab === tab.id
                    ? 'bg-primary-50 dark:bg-primary-900/20 text-primary-700 dark:text-primary-400'
                    : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-gray-800'
                )}
              >
                <tab.icon size={16} />
                <span>{tab.label}</span>
              </button>
            ))}
          </div>
        </div>
      </Card>

      <motion.div
        key={activeTab}
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2 }}
      >
        {renderContent()}
      </motion.div>

      {toast && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          className={cn(
            'fixed top-4 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-lg shadow-lg text-sm font-medium',
            toast.type === 'error'
              ? 'bg-red-50 dark:bg-red-900/80 text-red-800 dark:text-red-200 border border-red-200 dark:border-red-800'
              : 'bg-green-50 dark:bg-green-900/80 text-green-800 dark:text-green-200 border border-green-200 dark:border-green-800'
          )}
        >
          {toast.message}
        </motion.div>
      )}
    </div>
  );
};

export default Settings;

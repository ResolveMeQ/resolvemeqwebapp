import React, { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Database,
  Save,
  MessageSquare,
  Webhook,
  ExternalLink,
  Key,
  Shield,
} from 'lucide-react';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import Badge from '../components/ui/Badge';
import ConfirmModal from '../components/ui/ConfirmModal';
import { api } from '../services/api';
import { cn } from '../utils/cn';
import { SettingsPageSkeleton } from '../components/ui/Skeleton';

function ConnectSectionHeader({ index, title, body }) {
  return (
    <div>
      <p className="type-eyebrow">{index}</p>
      <h2 className="mt-1.5 text-lg font-semibold tracking-tight text-ink">{title}</h2>
      <p className="mt-1 max-w-2xl text-sm text-muted">{body}</p>
    </div>
  );
}

const CONNECT_SECTIONS = [
  { id: 'channels', index: '01', label: 'Where requests come in' },
  { id: 'directory', index: '02', label: 'Tools the AI can act on' },
  { id: 'ticketing', index: '03', label: 'Ticketing and PSA' },
  { id: 'developers', index: '04', label: 'Developers' },
];

/**
 * Connect: where requests come in, the tools the AI acts on, and developer access.
 * One card per channel or tool; each card loads its own status for the active workspace.
 */
const Connect = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [loading, setLoading] = useState(true);
  const [preferences, setPreferences] = useState(null);
  const [toast, setToast] = useState(null);

  const showToast = useCallback((message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3500);
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const data = await api.settings.getPreferences();
        if (!cancelled) setPreferences(data);
      } catch (error) {
        if (!cancelled) showToast(error?.message || 'Failed to load your workspace.', 'error');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [showToast]);

  const [slackStatus, setSlackStatus] = useState(null);
  const [slackStatusLoading, setSlackStatusLoading] = useState(false);
  const [slackConnecting, setSlackConnecting] = useState(false);
  const [confirmModal, setConfirmModal] = useState(null);
  const [slackDisconnecting, setSlackDisconnecting] = useState(false);
  const [slackForm, setSlackForm] = useState({ escalation_channel_id: '' });
  const [slackSaving, setSlackSaving] = useState(false);
  const [teamsStatus, setTeamsStatus] = useState(null);
  const [teamsStatusLoading, setTeamsStatusLoading] = useState(false);
  const [teamsLinking, setTeamsLinking] = useState(false);
  const [teamsDisconnecting, setTeamsDisconnecting] = useState(false);
  const [teamsLinkInfo, setTeamsLinkInfo] = useState(null);
  const [webhooks, setWebhooks] = useState([]);
  const [webhookEvents, setWebhookEvents] = useState([]);
  const [webhookCanManage, setWebhookCanManage] = useState(false);
  const [webhooksLoading, setWebhooksLoading] = useState(false);
  const [webhookSaving, setWebhookSaving] = useState(false);
  const [webhookForm, setWebhookForm] = useState({ name: '', url: '', events: [] });
  const [webhookSecret, setWebhookSecret] = useState(null);
  const [webhookDeliveries, setWebhookDeliveries] = useState([]);
  const [partnerKeys, setPartnerKeys] = useState([]);
  const [partnerKeysLoading, setPartnerKeysLoading] = useState(false);
  const [partnerKeySaving, setPartnerKeySaving] = useState(false);
  const [partnerKeyName, setPartnerKeyName] = useState('');
  const [partnerKeySecret, setPartnerKeySecret] = useState(null);

  const [oktaStatus, setOktaStatus] = useState(null);
  const [oktaStatusLoading, setOktaStatusLoading] = useState(false);
  const [oktaConnecting, setOktaConnecting] = useState(false);
  const [oktaDisconnecting, setOktaDisconnecting] = useState(false);
  const [oktaDomain, setOktaDomain] = useState('');
  const [googleStatus, setGoogleStatus] = useState(null);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [googleConnecting, setGoogleConnecting] = useState(false);
  const [googleDisconnecting, setGoogleDisconnecting] = useState(false);
  const [microsoftStatus, setMicrosoftStatus] = useState(null);
  const [microsoftLoading, setMicrosoftLoading] = useState(false);
  const [microsoftConnecting, setMicrosoftConnecting] = useState(false);
  const [microsoftDisconnecting, setMicrosoftDisconnecting] = useState(false);
  const [jiraStatus, setJiraStatus] = useState(null);
  const [jiraLoading, setJiraLoading] = useState(false);
  const [jiraSaving, setJiraSaving] = useState(false);
  const [jiraDisconnecting, setJiraDisconnecting] = useState(false);

  const [jiraForm, setJiraForm] = useState({
    site_url: '',
    user_email: '',
    api_token: '',
    project_key: 'SUP',
    sync_on_escalate: true,
    sync_on_resolve: true,
    resolve_transition: 'Done',
  });
  const [psaStatus, setPsaStatus] = useState(null);
  const [psaLoading, setPsaLoading] = useState(false);
  const [psaSaving, setPsaSaving] = useState(false);
  const [psaDisconnecting, setPsaDisconnecting] = useState(false);
  const [psaForm, setPsaForm] = useState({
    provider: 'connectwise',
    api_host: 'api-na.myconnectwise.net',
    company_id: '',
    public_key: '',
    private_key: '',
    client_id: '',
    default_board_id: '',
    sync_on_create: true,
    sync_on_escalate: true,
    psa_company_id: '',
    map_status_open: '',
    map_status_resolved: '',
  });
  const [emailStatus, setEmailStatus] = useState(null);
  const [emailLoading, setEmailLoading] = useState(false);
  const [emailSaving, setEmailSaving] = useState(false);
  const [emailForm, setEmailForm] = useState({
    inbound_local: 'support',
    sender_display_name: '',
    sender_address: '',
    allowlist_domains: '',
    enabled: true,
  });

  const loadSlackStatus = useCallback(async () => {
    const teamId = preferences?.active_team;
    if (!teamId) {
      setSlackStatus(null);
      return;
    }
    try {
      setSlackStatusLoading(true);
      const s = await api.integrations.slackStatus(teamId);
      setSlackStatus(s);
      setSlackForm({ escalation_channel_id: s?.escalation_channel_id || '' });
    } catch (e) {
      console.error('Slack status:', e);
      setSlackStatus({ connected: false, error: true });
    } finally {
      setSlackStatusLoading(false);
    }
  }, [preferences?.active_team]);

  const loadTeamsStatus = useCallback(async () => {
    const teamId = preferences?.active_team;
    if (!teamId) {
      setTeamsStatus(null);
      return;
    }
    try {
      setTeamsStatusLoading(true);
      const s = await api.integrations.teamsStatus(teamId);
      setTeamsStatus(s);
    } catch (e) {
      console.error('Teams status:', e);
      setTeamsStatus({ connected: false, error: true });
    } finally {
      setTeamsStatusLoading(false);
    }
  }, [preferences?.active_team]);

  const loadWebhooks = useCallback(async () => {
    const teamId = preferences?.active_team;
    if (!teamId) {
      setWebhooks([]);
      return;
    }
    try {
      setWebhooksLoading(true);
      const [listRes, metaRes, deliveriesRes] = await Promise.all([
        api.integrations.listWebhooks(),
        api.integrations.webhookMetadata().catch(() => ({ events: [] })),
        api.integrations.webhookDeliveries().catch(() => ({ deliveries: [] })),
      ]);
      setWebhooks(listRes?.endpoints || []);
      setWebhookCanManage(Boolean(listRes?.can_manage));
      setWebhookEvents(metaRes?.events || []);
      setWebhookDeliveries(deliveriesRes?.deliveries || []);
    } catch (e) {
      console.error('Webhooks:', e);
      showToast(e?.message || 'Could not load webhooks.', 'error');
    } finally {
      setWebhooksLoading(false);
    }
  }, [preferences?.active_team, showToast]);

  const loadPartnerKeys = useCallback(async () => {
    try {
      setPartnerKeysLoading(true);
      const res = await api.integrations.listPartnerKeys();
      setPartnerKeys(res?.keys || []);
    } catch (e) {
      setPartnerKeys([]);
    } finally {
      setPartnerKeysLoading(false);
    }
  }, []);

  const handleCreatePartnerKey = async () => {
    if (!partnerKeyName.trim()) {
      showToast('Key name is required.', 'error');
      return;
    }
    try {
      setPartnerKeySaving(true);
      const res = await api.integrations.createPartnerKey({ name: partnerKeyName.trim() });
      setPartnerKeySecret(res?.key?.api_key || null);
      setPartnerKeyName('');
      showToast('Partner API key created. Copy it now (it is shown once).');
      await loadPartnerKeys();
    } catch (e) {
      showToast(e?.message || 'Could not create partner API key.', 'error');
    } finally {
      setPartnerKeySaving(false);
    }
  };

  const handleRevokePartnerKey = async (keyId) => {
    try {
      await api.integrations.revokePartnerKey(keyId);
      showToast('Partner API key revoked.');
      await loadPartnerKeys();
    } catch (e) {
      showToast(e?.message || 'Could not revoke key.', 'error');
    }
  };

  const loadOktaStatus = useCallback(async () => {
    const teamId = preferences?.active_team;
    if (!teamId) {
      setOktaStatus(null);
      return;
    }
    try {
      setOktaStatusLoading(true);
      const s = await api.integrations.oktaStatus(teamId);
      setOktaStatus(s);
      if (s?.okta_domain) setOktaDomain(s.okta_domain);
    } catch (e) {
      console.error('Okta status:', e);
      setOktaStatus({ connected: false, error: true });
    } finally {
      setOktaStatusLoading(false);
    }
  }, [preferences?.active_team]);

  const loadGoogleStatus = useCallback(async () => {
    const teamId = preferences?.active_team;
    if (!teamId) {
      setGoogleStatus(null);
      return;
    }
    try {
      setGoogleLoading(true);
      setGoogleStatus(await api.integrations.googleWorkspaceStatus(teamId));
    } catch (e) {
      setGoogleStatus({ connected: false, error: true });
    } finally {
      setGoogleLoading(false);
    }
  }, [preferences?.active_team]);

  const loadMicrosoftStatus = useCallback(async () => {
    const teamId = preferences?.active_team;
    if (!teamId) {
      setMicrosoftStatus(null);
      return;
    }
    try {
      setMicrosoftLoading(true);
      setMicrosoftStatus(await api.integrations.microsoft365Status(teamId));
    } catch (e) {
      setMicrosoftStatus({ connected: false, error: true });
    } finally {
      setMicrosoftLoading(false);
    }
  }, [preferences?.active_team]);

  const loadJiraStatus = useCallback(async () => {
    const teamId = preferences?.active_team;
    if (!teamId) {
      setJiraStatus(null);
      return;
    }
    try {
      setJiraLoading(true);
      const s = await api.integrations.jiraStatus(teamId);
      setJiraStatus(s);
      const inst = s?.installation;
      if (inst) {
        setJiraForm((prev) => ({
          ...prev,
          site_url: inst.site_url || prev.site_url,
          user_email: inst.user_email || prev.user_email,
          project_key: inst.project_key || prev.project_key,
          sync_on_escalate: inst.sync_on_escalate ?? prev.sync_on_escalate,
          sync_on_resolve: inst.sync_on_resolve ?? prev.sync_on_resolve,
          resolve_transition: inst.resolve_transition || prev.resolve_transition,
        }));
      }
    } catch (e) {
      setJiraStatus({ connected: false, error: true });
    } finally {
      setJiraLoading(false);
    }
  }, [preferences?.active_team]);

  const loadPsaStatus = useCallback(async () => {
    const teamId = preferences?.active_team;
    if (!teamId) {
      setPsaStatus(null);
      return;
    }
    try {
      setPsaLoading(true);
      const s = await api.integrations.psaStatus(teamId);
      setPsaStatus(s);
      const conn = s?.connection;
      if (conn) {
        setPsaForm((prev) => ({
          ...prev,
          provider: conn.provider || prev.provider,
          api_host: conn.api_host || prev.api_host,
          company_id: conn.company_id || prev.company_id,
          default_board_id: conn.default_board_id || prev.default_board_id,
          sync_on_create: conn.sync_on_create ?? prev.sync_on_create,
          sync_on_escalate: conn.sync_on_escalate ?? prev.sync_on_escalate,
        }));
      }
      const companyMap = (s?.company_mappings || []).find(
        (m) => String(m.client_team_id) === String(teamId)
      );
      if (companyMap?.psa_company_id) {
        setPsaForm((prev) => ({ ...prev, psa_company_id: companyMap.psa_company_id }));
      }
      const statusMaps = s?.status_mappings || [];
      const openMap = statusMaps.find((m) => m.resolvemeq_status === 'open');
      const resolvedMap = statusMaps.find((m) => m.resolvemeq_status === 'resolved');
      setPsaForm((prev) => ({
        ...prev,
        map_status_open: openMap?.psa_status_id || prev.map_status_open,
        map_status_resolved: resolvedMap?.psa_status_id || prev.map_status_resolved,
      }));
    } catch (e) {
      setPsaStatus({ connected: false, error: true });
    } finally {
      setPsaLoading(false);
    }
  }, [preferences?.active_team]);

  const loadEmailStatus = useCallback(async () => {
    const teamId = preferences?.active_team;
    if (!teamId) {
      setEmailStatus(null);
      return;
    }
    try {
      setEmailLoading(true);
      const s = await api.integrations.emailInboxStatus(teamId);
      setEmailStatus(s);
      const inbox = s?.inbox;
      if (inbox) {
        setEmailForm((prev) => ({
          ...prev,
          inbound_local: inbox.inbound_local || prev.inbound_local,
          sender_display_name: inbox.sender_display_name || prev.sender_display_name,
          sender_address: inbox.sender_address || prev.sender_address,
          allowlist_domains: (inbox.allowlist_domains || []).join(', '),
          enabled: inbox.enabled ?? prev.enabled,
        }));
      }
    } catch (e) {
      setEmailStatus({ configured: false, error: true });
    } finally {
      setEmailLoading(false);
    }
  }, [preferences?.active_team]);


  useEffect(() => {
    const slackParam = searchParams.get('slack');
    if (slackParam === 'connected') {
      showToast('Slack workspace connected successfully.');
      loadSlackStatus();
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          next.delete('slack');
          next.delete('reason');
          return next;
        },
        { replace: true }
      );
      return;
    }
    if (slackParam === 'error') {
      const reason = searchParams.get('reason');
      showToast(
        reason ? `Slack connection failed: ${reason}` : 'Slack connection failed. Try again.',
        'error'
      );
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          next.delete('slack');
          next.delete('reason');
          return next;
        },
        { replace: true }
      );
    }
  }, [searchParams, setSearchParams, loadSlackStatus, showToast]);

  useEffect(() => {
    const oktaParam = searchParams.get('okta');
    if (oktaParam === 'connected') {
      showToast('Okta connected successfully.');
      loadOktaStatus();
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          next.delete('okta');
          return next;
        },
        { replace: true }
      );
    }
  }, [searchParams, setSearchParams, loadOktaStatus, showToast]);

  useEffect(() => {
    const googleParam = searchParams.get('google');
    if (googleParam === 'connected') {
      showToast('Google Workspace connected successfully.');
      loadGoogleStatus();
      setSearchParams((prev) => { const n = new URLSearchParams(prev); n.delete('google'); return n; }, { replace: true });
    }
    const msParam = searchParams.get('microsoft');
    if (msParam === 'connected') {
      showToast('Microsoft 365 connected successfully.');
      loadMicrosoftStatus();
      setSearchParams((prev) => { const n = new URLSearchParams(prev); n.delete('microsoft'); return n; }, { replace: true });
    }
  }, [searchParams, setSearchParams, loadGoogleStatus, loadMicrosoftStatus, showToast]);

  useEffect(() => {
    if (!preferences?.active_team) return;
    loadSlackStatus();
    loadTeamsStatus();
    loadWebhooks();
    loadPartnerKeys();
    loadOktaStatus();
    loadGoogleStatus();
    loadMicrosoftStatus();
    loadJiraStatus();
    loadPsaStatus();
    loadEmailStatus();
  }, [preferences?.active_team, loadSlackStatus, loadTeamsStatus, loadWebhooks, loadPartnerKeys, loadOktaStatus, loadGoogleStatus, loadMicrosoftStatus, loadJiraStatus, loadPsaStatus, loadEmailStatus]);

  const confirmDisconnectSlack = () => {
    const teamId = preferences?.active_team;
    if (!teamId) return;
    setConfirmModal({
      title: 'Disconnect Slack?',
      description: 'Ticket notifications and slash commands for this workspace will stop working until you reconnect.',
      variant: 'danger',
      confirmLabel: 'Disconnect',
      onConfirm: async () => {
        try {
          setSlackDisconnecting(true);
          await api.integrations.slackDisconnect(teamId);
          showToast('Slack disconnected for this workspace.');
          await loadSlackStatus();
        } catch (e) {
          showToast(e?.message || 'Could not disconnect Slack.', 'error');
          throw e;
        } finally {
          setSlackDisconnecting(false);
        }
      },
    });
  };

  const handleConnectSlack = async () => {
    const teamId = preferences?.active_team;
    if (!teamId) {
      showToast('Choose an active workspace in the sidebar, then try again.', 'error');
      return;
    }
    try {
      setSlackConnecting(true);
      const url = await api.integrations.slackAuthorizeUrl(teamId);
      window.location.assign(url);
    } catch (e) {
      showToast(e?.message || 'Could not start Slack connection.', 'error');
      setSlackConnecting(false);
    }
  };

  const handleConnectTeams = async () => {
    const teamId = preferences?.active_team;
    if (!teamId) {
      showToast('Choose an active workspace in the sidebar, then try again.', 'error');
      return;
    }
    try {
      setTeamsLinking(true);
      const data = await api.integrations.teamsLinkStart(teamId);
      setTeamsLinkInfo(data);
      showToast('Link code generated. Follow the steps in Teams.', 'success');
    } catch (e) {
      showToast(e?.message || 'Could not start Teams linking.', 'error');
    } finally {
      setTeamsLinking(false);
    }
  };

  const confirmDisconnectTeams = () => {
    const teamId = preferences?.active_team;
    if (!teamId) return;
    setConfirmModal({
      title: 'Disconnect Microsoft Teams?',
      description: 'Ticket notifications and bot commands for this workspace will stop working until you reconnect.',
      variant: 'danger',
      confirmLabel: 'Disconnect',
      onConfirm: async () => {
        try {
          setTeamsDisconnecting(true);
          await api.integrations.teamsDisconnect(teamId);
          setTeamsLinkInfo(null);
          showToast('Microsoft Teams disconnected for this workspace.');
          await loadTeamsStatus();
        } catch (e) {
          showToast(e?.message || 'Could not disconnect Teams.', 'error');
          throw e;
        } finally {
          setTeamsDisconnecting(false);
        }
      },
    });
  };

  const handleCreateWebhook = async () => {
    if (!webhookForm.url?.trim()) {
      showToast('Webhook URL is required.', 'error');
      return;
    }
    try {
      setWebhookSaving(true);
      const res = await api.integrations.createWebhook({
        name: webhookForm.name.trim(),
        url: webhookForm.url.trim(),
        events: webhookForm.events,
      });
      setWebhookSecret(res?.endpoint?.secret || null);
      setWebhookForm({ name: '', url: '', events: [] });
      showToast('Webhook endpoint created. Copy the signing secret now (it is shown once).');
      await loadWebhooks();
    } catch (e) {
      showToast(e?.message || 'Could not create webhook.', 'error');
    } finally {
      setWebhookSaving(false);
    }
  };

  const handleTestWebhook = async (endpointId) => {
    try {
      const res = await api.integrations.testWebhook(endpointId, { event_type: 'ticket.created' });
      const status = res?.delivery?.status;
      showToast(status === 'success' ? 'Test webhook delivered.' : 'Test webhook failed.', status === 'success' ? 'success' : 'error');
      await loadWebhooks();
    } catch (e) {
      showToast(e?.message || 'Test delivery failed.', 'error');
    }
  };

  const confirmDeleteWebhook = (endpointId) => {
    setConfirmModal({
      title: 'Delete this webhook endpoint?',
      description: 'Events will stop being delivered to this URL immediately.',
      variant: 'danger',
      confirmLabel: 'Delete',
      onConfirm: async () => {
        try {
          await api.integrations.deleteWebhook(endpointId);
          showToast('Webhook deleted.');
          await loadWebhooks();
        } catch (e) {
          showToast(e?.message || 'Could not delete webhook.', 'error');
          throw e;
        }
      },
    });
  };

  const toggleWebhookEvent = (event) => {
    setWebhookForm((prev) => {
      const events = prev.events.includes(event)
        ? prev.events.filter((e) => e !== event)
        : [...prev.events, event];
      return { ...prev, events };
    });
  };

  const handleConnectOkta = async () => {
    const teamId = preferences?.active_team;
    if (!teamId) {
      showToast('Choose an active workspace in the sidebar, then try again.', 'error');
      return;
    }
    if (!oktaDomain.trim()) {
      showToast('Enter your Okta domain (e.g. dev-12345678).', 'error');
      return;
    }
    try {
      setOktaConnecting(true);
      const url = await api.integrations.oktaAuthorizeUrl(teamId, oktaDomain.trim());
      window.location.assign(url);
    } catch (e) {
      showToast(e?.message || 'Could not start Okta connection.', 'error');
      setOktaConnecting(false);
    }
  };

  const confirmDisconnectOkta = () => {
    const teamId = preferences?.active_team;
    if (!teamId) return;
    setConfirmModal({
      title: 'Disconnect Okta?',
      description: 'Directory checks and write actions for Okta will stop until you reconnect.',
      variant: 'danger',
      confirmLabel: 'Disconnect',
      onConfirm: async () => {
        try {
          setOktaDisconnecting(true);
          await api.integrations.oktaDisconnect(teamId);
          showToast('Okta disconnected for this workspace.');
          await loadOktaStatus();
        } catch (e) {
          showToast(e?.message || 'Could not disconnect Okta.', 'error');
          throw e;
        } finally {
          setOktaDisconnecting(false);
        }
      },
    });
  };

  const handleConnectGoogle = async () => {
    const teamId = preferences?.active_team;
    if (!teamId) {
      showToast('Choose an active workspace first.', 'error');
      return;
    }
    try {
      setGoogleConnecting(true);
      window.location.assign(await api.integrations.googleWorkspaceAuthorizeUrl(teamId));
    } catch (e) {
      showToast(e?.message || 'Could not start Google connection.', 'error');
      setGoogleConnecting(false);
    }
  };

  const confirmDisconnectGoogle = () => {
    const teamId = preferences?.active_team;
    if (!teamId) return;
    setConfirmModal({
      title: 'Disconnect Google Workspace?',
      description: 'Directory checks and write actions for Google Workspace will stop until you reconnect.',
      variant: 'danger',
      confirmLabel: 'Disconnect',
      onConfirm: async () => {
        try {
          setGoogleDisconnecting(true);
          await api.integrations.googleWorkspaceDisconnect(teamId);
          showToast('Google Workspace disconnected.');
          await loadGoogleStatus();
        } catch (e) {
          showToast(e?.message || 'Could not disconnect Google.', 'error');
          throw e;
        } finally {
          setGoogleDisconnecting(false);
        }
      },
    });
  };

  const handleConnectMicrosoft = async () => {
    const teamId = preferences?.active_team;
    if (!teamId) {
      showToast('Choose an active workspace first.', 'error');
      return;
    }
    try {
      setMicrosoftConnecting(true);
      window.location.assign(await api.integrations.microsoft365AuthorizeUrl(teamId));
    } catch (e) {
      showToast(e?.message || 'Could not start Microsoft connection.', 'error');
      setMicrosoftConnecting(false);
    }
  };

  const confirmDisconnectMicrosoft = () => {
    const teamId = preferences?.active_team;
    if (!teamId) return;
    setConfirmModal({
      title: 'Disconnect Microsoft 365?',
      description: 'Directory checks and write actions for Microsoft 365 will stop until you reconnect.',
      variant: 'danger',
      confirmLabel: 'Disconnect',
      onConfirm: async () => {
        try {
          setMicrosoftDisconnecting(true);
          await api.integrations.microsoft365Disconnect(teamId);
          showToast('Microsoft 365 disconnected.');
          await loadMicrosoftStatus();
        } catch (e) {
          showToast(e?.message || 'Could not disconnect Microsoft.', 'error');
          throw e;
        } finally {
          setMicrosoftDisconnecting(false);
        }
      },
    });
  };

  const handleSaveJira = async () => {
    const teamId = preferences?.active_team;
    if (!teamId) {
      showToast('Choose an active workspace first.', 'error');
      return;
    }
    if (!jiraForm.site_url.trim() || !jiraForm.user_email.trim()) {
      showToast('Jira site URL and email are required.', 'error');
      return;
    }
    if (!jiraStatus?.connected && !jiraForm.api_token.trim()) {
      showToast('API token is required to connect Jira.', 'error');
      return;
    }
    try {
      setJiraSaving(true);
      const payload = {
        site_url: jiraForm.site_url.trim(),
        user_email: jiraForm.user_email.trim(),
        project_key: jiraForm.project_key.trim() || 'SUP',
        sync_on_escalate: jiraForm.sync_on_escalate,
        sync_on_resolve: jiraForm.sync_on_resolve,
        resolve_transition: jiraForm.resolve_transition.trim() || 'Done',
      };
      if (jiraForm.api_token.trim()) {
        payload.api_token = jiraForm.api_token.trim();
      }
      if (jiraStatus?.connected) {
        await api.integrations.jiraUpdate(teamId, payload);
        showToast('Jira settings updated.');
      } else {
        await api.integrations.jiraConfigure(teamId, payload);
        showToast('Jira connected.');
      }
      setJiraForm((p) => ({ ...p, api_token: '' }));
      await loadJiraStatus();
    } catch (e) {
      showToast(e?.message || 'Could not save Jira settings.', 'error');
    } finally {
      setJiraSaving(false);
    }
  };

  const handleSaveSlack = async () => {
    const teamId = preferences?.active_team;
    if (!teamId) {
      showToast('Choose an active workspace first.', 'error');
      return;
    }
    try {
      setSlackSaving(true);
      await api.integrations.slackUpdateSettings(teamId, {
        escalation_channel_id: slackForm.escalation_channel_id.trim(),
      });
      showToast('Slack settings updated.');
      await loadSlackStatus();
    } catch (e) {
      showToast(e?.message || 'Could not save Slack settings.', 'error');
    } finally {
      setSlackSaving(false);
    }
  };

  const confirmDisconnectJira = () => {
    const teamId = preferences?.active_team;
    if (!teamId) return;
    setConfirmModal({
      title: 'Disconnect Jira?',
      description: 'Escalated tickets will stop syncing to Jira until you reconnect.',
      variant: 'danger',
      confirmLabel: 'Disconnect',
      onConfirm: async () => {
        try {
          setJiraDisconnecting(true);
          await api.integrations.jiraDisconnect(teamId);
          showToast('Jira disconnected.');
          await loadJiraStatus();
        } catch (e) {
          showToast(e?.message || 'Could not disconnect Jira.', 'error');
          throw e;
        } finally {
          setJiraDisconnecting(false);
        }
      },
    });
  };

  const handleSavePsa = async () => {
    const teamId = preferences?.active_team;
    if (!teamId) {
      showToast('Choose an active workspace first.', 'error');
      return;
    }
    const provider = psaForm.provider || 'connectwise';
    const isAutotask = provider === 'autotask';
    const isNinjaOne = provider === 'ninjaone';
    if (
      !isAutotask &&
      !isNinjaOne &&
      (!psaForm.api_host.trim() || !psaForm.company_id.trim())
    ) {
      showToast('ConnectWise API host and company ID are required.', 'error');
      return;
    }
    if (isAutotask && !psaForm.default_board_id.trim()) {
      showToast('Autotask queue ID is required.', 'error');
      return;
    }
    if (isNinjaOne && !psaForm.default_board_id.trim()) {
      showToast('NinjaOne ticket form ID is required.', 'error');
      return;
    }
    if (!psaStatus?.connected) {
      if (isNinjaOne) {
        if (!psaForm.client_id.trim() || !psaForm.private_key.trim()) {
          showToast('OAuth client ID and client secret are required to connect.', 'error');
          return;
        }
      } else if (
        !psaForm.public_key.trim() ||
        !psaForm.private_key.trim() ||
        !psaForm.client_id.trim()
      ) {
        showToast(
          isAutotask
            ? 'Username, Secret, and ApiIntegrationCode are required to connect.'
            : 'Public key, private key, and client ID are required to connect.',
          'error'
        );
        return;
      }
    }
    try {
      setPsaSaving(true);
      const payload = {
        provider,
        api_host: psaForm.api_host.trim(),
        company_id: psaForm.company_id.trim(),
        default_board_id: psaForm.default_board_id.trim(),
        sync_on_create: psaForm.sync_on_create,
        sync_on_escalate: psaForm.sync_on_escalate,
      };
      if (psaForm.public_key.trim()) payload.public_key = psaForm.public_key.trim();
      if (psaForm.private_key.trim()) payload.private_key = psaForm.private_key.trim();
      if (psaForm.client_id.trim()) payload.client_id = psaForm.client_id.trim();

      if (psaStatus?.connected) {
        await api.integrations.psaUpdate(teamId, payload);
      } else {
        await api.integrations.psaConfigure(teamId, payload);
      }

      if (psaForm.psa_company_id.trim()) {
        await api.integrations.psaMapCompany(teamId, {
          client_team_id: teamId,
          psa_company_id: psaForm.psa_company_id.trim(),
        });
      }
      if (psaForm.map_status_open.trim()) {
        await api.integrations.psaMapStatus(teamId, {
          resolvemeq_status: 'open',
          psa_status_id: psaForm.map_status_open.trim(),
          psa_status_name: 'Open',
        });
      }
      if (psaForm.map_status_resolved.trim()) {
        await api.integrations.psaMapStatus(teamId, {
          resolvemeq_status: 'resolved',
          psa_status_id: psaForm.map_status_resolved.trim(),
          psa_status_name: 'Closed',
        });
      }

      setPsaForm((p) => ({ ...p, public_key: '', private_key: '', client_id: '' }));
      const connectedLabel = isNinjaOne
        ? 'NinjaOne'
        : isAutotask
          ? 'Autotask'
          : 'ConnectWise';
      showToast(
        psaStatus?.connected ? 'PSA settings updated.' : `${connectedLabel} connected.`
      );
      await loadPsaStatus();
    } catch (e) {
      showToast(e?.message || 'Could not save PSA settings.', 'error');
    } finally {
      setPsaSaving(false);
    }
  };

  const confirmDisconnectPsa = () => {
    const teamId = preferences?.active_team;
    if (!teamId) return;
    const providerLabel =
      psaStatus?.connection?.provider === 'ninjaone'
        ? 'NinjaOne'
        : psaStatus?.connection?.provider === 'autotask'
          ? 'Autotask'
          : 'ConnectWise';
    setConfirmModal({
      title: `Disconnect ${providerLabel}?`,
      description: 'Tickets will stop syncing to your PSA until you reconnect.',
      variant: 'danger',
      confirmLabel: 'Disconnect',
      onConfirm: async () => {
        try {
          setPsaDisconnecting(true);
          await api.integrations.psaDisconnect(teamId);
          showToast(`${providerLabel} disconnected.`);
          await loadPsaStatus();
        } catch (e) {
          showToast(e?.message || 'Could not disconnect PSA.', 'error');
          throw e;
        } finally {
          setPsaDisconnecting(false);
        }
      },
    });
  };

  const handleSaveEmailInbox = async () => {
    const teamId = preferences?.active_team;
    if (!teamId) {
      showToast('Choose an active workspace first.', 'error');
      return;
    }
    const local = emailForm.inbound_local.trim().toLowerCase();
    if (!local) {
      showToast('Inbound local-part is required (e.g. support).', 'error');
      return;
    }
    try {
      setEmailSaving(true);
      const payload = {
        inbound_local: local,
        sender_display_name: emailForm.sender_display_name.trim(),
        sender_address: emailForm.sender_address.trim(),
        enabled: emailForm.enabled,
        allowlist_domains: emailForm.allowlist_domains
          .split(',')
          .map((d) => d.trim().toLowerCase())
          .filter(Boolean),
      };
      if (emailStatus?.configured) {
        await api.integrations.emailInboxUpdate(teamId, payload);
        showToast('Email inbox updated.');
      } else {
        await api.integrations.emailInboxConfigure(teamId, payload);
        showToast('Email inbox configured.');
      }
      await loadEmailStatus();
    } catch (e) {
      showToast(e?.message || 'Could not save email inbox.', 'error');
    } finally {
      setEmailSaving(false);
    }
  };

  const confirmDisableEmailInbox = () => {
    const teamId = preferences?.active_team;
    if (!teamId) return;
    setConfirmModal({
      title: 'Disable email intake?',
      description: 'Inbound mail to this workspace address will be rejected until re-enabled.',
      variant: 'danger',
      confirmLabel: 'Disable',
      onConfirm: async () => {
        try {
          setEmailSaving(true);
          await api.integrations.emailInboxDisable(teamId);
          showToast('Email inbox disabled.');
          await loadEmailStatus();
        } catch (e) {
          showToast(e?.message || 'Could not disable email inbox.', 'error');
          throw e;
        } finally {
          setEmailSaving(false);
        }
      },
    });
  };


  const renderIntegrations = () => {
    const teamLabel = preferences?.active_team_name || 'your active workspace';
    const connected = slackStatus?.connected;
    const statusError = slackStatus?.error;
    const teamsConnected = teamsStatus?.connected;
    const teamsStatusError = teamsStatus?.error;
    const directoryConnected = Boolean(
      oktaStatus?.connected || googleStatus?.connected || microsoftStatus?.connected
    );
    const summary = [
      { id: 'channels', label: 'Email', on: Boolean(emailStatus?.configured) },
      { id: 'channels', label: 'Slack', on: Boolean(connected) },
      { id: 'channels', label: 'Teams', on: Boolean(teamsConnected) },
      { id: 'directory', label: 'Directory', on: directoryConnected },
      { id: 'ticketing', label: 'PSA', on: Boolean(psaStatus?.connected || jiraStatus?.connected) },
    ];

    const connectedCount = summary.filter((item) => item.on).length;

    return (
      <div className="grid gap-8 lg:grid-cols-[232px_minmax(0,1fr)]">
        <aside className="space-y-4 lg:sticky lg:top-20 lg:self-start">
          <div className="panel p-4">
            <p className="type-eyebrow">Connections</p>
            <p className="mt-1 truncate text-sm font-medium text-ink">{teamLabel}</p>
            <p className="mt-3 flex items-baseline gap-1.5">
              <span className="type-metric text-[2rem] leading-none">{connectedCount}</span>
              <span className="text-sm text-muted">of {summary.length} connected</span>
            </p>
            <div className="mt-3 flex gap-1" aria-hidden>
              {summary.map((item) => (
                <span key={item.label} className={cn('h-1.5 flex-1 rounded-full', item.on ? 'bg-emerald-500' : 'bg-ink/10')} />
              ))}
            </div>
            <ul className="mt-4 space-y-0.5">
              {summary.map((item) => (
                <li key={item.label}>
                  <a
                    href={`#${item.id}`}
                    className="flex items-center gap-2 rounded-md px-2 py-1.5 text-[13px] transition-colors hover:bg-ink/[0.04]"
                  >
                    <span aria-hidden className={cn('dot', item.on ? 'bg-emerald-500' : 'bg-ink/20')} />
                    <span className="flex-1 text-ink">{item.label}</span>
                    <span className={cn('font-mono text-[10px] uppercase tracking-[0.06em]', item.on ? 'text-emerald-600 dark:text-emerald-400' : 'text-muted')}>
                      {item.on ? 'On' : 'Off'}
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          </div>
          <nav aria-label="Connect sections" className="hidden lg:block">
            <ul className="space-y-0.5">
              {CONNECT_SECTIONS.map((sec) => (
                <li key={sec.id}>
                  <a
                    href={`#${sec.id}`}
                    className="flex items-center gap-2.5 rounded-md px-2 py-1.5 text-[13px] text-muted transition-colors hover:bg-ink/[0.04] hover:text-ink"
                  >
                    <span className="font-mono text-[11px] text-muted/70">{sec.index}</span>
                    {sec.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        </aside>

        <div className="min-w-0 space-y-12">
        {!preferences?.active_team && (
          <Card className="border-amber-500/30 bg-amber-500/[0.07] p-4 shadow-none">
            <p className="text-sm text-ink">
              Select a workspace from the sidebar before connecting Slack.
            </p>
          </Card>
        )}

        {preferences?.active_team && permissionsLoadError && (
          <Card className="border-red-500/25 bg-red-500/[0.06] p-4 shadow-none">
            <p className="text-sm text-ink">
              Workspace permissions could not be loaded. Refresh the page; connection controls stay off until they load.
            </p>
          </Card>
        )}

        {preferences?.active_team && !permissionsLoadError && !canManageIntegrations && (
          <Card className="border-amber-500/30 bg-amber-500/[0.07] p-4 shadow-none">
            <p className="text-sm text-ink">
              You can view integration status here. Connecting or disconnecting requires the Integrations permission from your workspace owner.
            </p>
          </Card>
        )}

        <section id="channels" className="space-y-4 scroll-mt-24">
          <ConnectSectionHeader
            index="01"
            title="Where requests come in"
            body="People ask for help here. Each message becomes a request in this workspace."
          />
        <Card>
          <div className="p-5 space-y-4 sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 shadow-panel bg-emerald-700">
                  <MessageSquare className="w-5 h-5 text-white" aria-hidden />
                </div>
                <div>
                  <h4 className="text-[15px] font-semibold text-ink">
                    Email intake (Postmark)
                  </h4>
                  <p className="text-xs text-muted mt-0.5 max-w-md">
                    Give this workspace an inbound address on{' '}
                    {emailStatus?.inbound_domain || 'inbound.resolvemeq.net'}. Mail creates
                    tickets with source=email.
                  </p>
                  {emailStatus?.inbox?.inbound_address && (
                    <p className="text-xs text-muted mt-2 font-mono">
                      {emailStatus.inbox.inbound_address}
                    </p>
                  )}
                </div>
              </div>
              {emailLoading ? (
                <Badge variant="default">Checking…</Badge>
              ) : emailStatus?.inbox?.enabled ? (
                <Badge variant="success">Enabled</Badge>
              ) : emailStatus?.configured ? (
                <Badge variant="warning">Disabled</Badge>
              ) : (
                <Badge variant="default">Not configured</Badge>
              )}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                className={inputClass}
                placeholder="Local part (e.g. support)"
                value={emailForm.inbound_local}
                onChange={(e) => setEmailForm((p) => ({ ...p, inbound_local: e.target.value }))}
              />
              <input
                type="text"
                className={inputClass}
                placeholder="Sender display name"
                value={emailForm.sender_display_name}
                onChange={(e) =>
                  setEmailForm((p) => ({ ...p, sender_display_name: e.target.value }))
                }
              />
              <input
                type="email"
                className={inputClass}
                placeholder="Outbound From address (optional)"
                value={emailForm.sender_address}
                onChange={(e) => setEmailForm((p) => ({ ...p, sender_address: e.target.value }))}
              />
              <input
                type="text"
                className={inputClass}
                placeholder="Allowlist domains (comma-separated, optional)"
                value={emailForm.allowlist_domains}
                onChange={(e) => setEmailForm((p) => ({ ...p, allowlist_domains: e.target.value }))}
              />
            </div>
            <label className="inline-flex items-center gap-2 text-sm text-ink">
              <input
                type="checkbox"
                checked={emailForm.enabled}
                onChange={(e) => setEmailForm((p) => ({ ...p, enabled: e.target.checked }))}
              />
              Inbox enabled
            </label>
            {emailStatus?.inbox?.webhook_url && (
              <p className="text-xs text-muted break-all font-mono">
                Postmark webhook: {emailStatus.inbox.webhook_url}
              </p>
            )}
            <div className="flex flex-wrap gap-2 justify-end">
              <Button
                variant="primary"
                size="sm"
                type="button"
                loading={emailSaving}
                disabled={!preferences?.active_team || !canManageIntegrations}
                onClick={handleSaveEmailInbox}
              >
                {emailStatus?.configured ? 'Save email inbox' : 'Enable email inbox'}
              </Button>
              {emailStatus?.inbox?.enabled && (
                <Button
                  variant="outline"
                  size="sm"
                  type="button"
                  disabled={emailSaving}
                  onClick={confirmDisableEmailInbox}
                >
                  Disable
                </Button>
              )}
            </div>
          </div>
        </Card>
        <Card>
          <div className="p-5 space-y-4 sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="flex items-start gap-3">
                <div
                  className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 shadow-panel"
                  style={{ backgroundColor: '#4A154B' }}
                >
                  <MessageSquare className="w-5 h-5 text-white" aria-hidden />
                </div>
                <div>
                  <h4 className="text-[15px] font-semibold text-ink">Slack</h4>
                  <p className="text-xs text-muted mt-0.5 max-w-md">
                    Install the ResolveMeQ app in Slack so your team can open tickets from channels and DMs. Tokens are
                    stored per workspace.
                  </p>
                  {slackStatusLoading && (
                    <p className="text-xs text-muted mt-2">Checking connection…</p>
                  )}
                  {!slackStatusLoading && statusError && (
                    <p className="text-xs text-red-600 dark:text-red-400 mt-2">
                      Could not load Slack status. Try refreshing.
                    </p>
                  )}
                  {connected && slackStatus?.slack_team_id && (
                    <p className="text-xs text-muted mt-2 font-mono">
                      Workspace {slackStatus.slack_team_id}
                    </p>
                  )}
                  {connected && slackStatus?.updated_at && (
                    <p className="text-xs text-muted mt-1">
                      Last linked {new Date(slackStatus.updated_at).toLocaleString()}
                    </p>
                  )}
                </div>
              </div>
              <div className="flex flex-col items-end gap-2">
                {slackStatusLoading ? (
                  <Badge variant="default">Checking…</Badge>
                ) : connected ? (
                  <Badge variant="success">Connected</Badge>
                ) : (
                  <Badge variant="default">Not connected</Badge>
                )}
                <div className="flex flex-wrap gap-2 justify-end">
                  <Button
                    variant="primary"
                    size="sm"
                    type="button"
                    disabled={!preferences?.active_team || !canManageIntegrations || slackConnecting || slackDisconnecting}
                    loading={slackConnecting}
                    onClick={handleConnectSlack}
                  >
                    {connected ? 'Reconnect Slack' : 'Connect Slack'}
                  </Button>
                  {connected && (
                    <Button
                      variant="outline"
                      size="sm"
                      type="button"
                      disabled={!preferences?.active_team || !canManageIntegrations || slackConnecting || slackDisconnecting}
                      loading={slackDisconnecting}
                      onClick={confirmDisconnectSlack}
                    >
                      Disconnect
                    </Button>
                  )}
                </div>
              </div>
            </div>

            {connected && (
              <div className="flex flex-wrap items-end gap-2">
                <div className="flex-1 min-w-[220px]">
                  <label className="mb-1.5 block text-[13px] font-medium text-ink">
                    Escalation channel ID
                  </label>
                  <input
                    type="text"
                    className={inputClass}
                    placeholder="e.g. C01234ABCD (leave blank to use the account default)"
                    value={slackForm.escalation_channel_id}
                    onChange={(e) => setSlackForm((p) => ({ ...p, escalation_channel_id: e.target.value }))}
                  />
                </div>
                <Button
                  variant="primary"
                  size="sm"
                  type="button"
                  loading={slackSaving}
                  disabled={!canManageIntegrations}
                  onClick={handleSaveSlack}
                >
                  Save
                </Button>
              </div>
            )}

            <div className="rounded-xl border border-line bg-paper/60 p-4 space-y-2">
              <p className="type-eyebrow">
                Using Slack
              </p>
              <ul className="text-xs text-muted space-y-1.5 list-disc pl-4">
                <li>
                  In any channel or DM, run <code className="font-mono text-[11px]">/resolvemeq</code> to open a ticket
                  form.
                </li>
                <li>
                  Run <code className="font-mono text-[11px]">/resolvemeq status</code> to list your open tickets for
                  this workspace.
                </li>
                <li>Ticket updates, AI replies, and escalations are sent to users via Slack DM when connected.</li>
              </ul>
            </div>
          </div>
        </Card>
        <Card>
          <div className="p-5 space-y-4 sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="flex items-start gap-3">
                <div
                  className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 shadow-panel"
                  style={{ backgroundColor: '#464EB8' }}
                >
                  <MessageSquare className="w-5 h-5 text-white" aria-hidden />
                </div>
                <div>
                  <h4 className="text-[15px] font-semibold text-ink">Microsoft Teams</h4>
                  <p className="text-xs text-muted mt-0.5 max-w-md">
                    Add the ResolveMeQ bot to Teams and link it with a one-time code. Ticket updates and workflow
                    alerts are sent to connected users via Teams DM.
                  </p>
                  {teamsStatusLoading && (
                    <p className="text-xs text-muted mt-2">Checking connection…</p>
                  )}
                  {!teamsStatusLoading && teamsStatusError && (
                    <p className="text-xs text-red-600 dark:text-red-400 mt-2">
                      Could not load Teams status. Try refreshing.
                    </p>
                  )}
                  {teamsConnected && teamsStatus?.tenant_id && (
                    <p className="text-xs text-muted mt-2 font-mono">
                      Tenant {teamsStatus.tenant_id}
                    </p>
                  )}
                  {teamsConnected && teamsStatus?.updated_at && (
                    <p className="text-xs text-muted mt-1">
                      Last linked {new Date(teamsStatus.updated_at).toLocaleString()}
                    </p>
                  )}
                </div>
              </div>
              <div className="flex flex-col items-end gap-2">
                {teamsStatusLoading ? (
                  <Badge variant="default">Checking…</Badge>
                ) : teamsConnected ? (
                  <Badge variant="success">Connected</Badge>
                ) : (
                  <Badge variant="default">Not connected</Badge>
                )}
                <div className="flex flex-wrap gap-2 justify-end">
                  <Button
                    variant="primary"
                    size="sm"
                    type="button"
                    disabled={!preferences?.active_team || !canManageIntegrations || teamsLinking || teamsDisconnecting}
                    loading={teamsLinking}
                    onClick={handleConnectTeams}
                  >
                    {teamsConnected ? 'Generate new link code' : 'Connect Teams'}
                  </Button>
                  {teamsConnected && (
                    <Button
                      variant="outline"
                      size="sm"
                      type="button"
                      disabled={!preferences?.active_team || !canManageIntegrations || teamsLinking || teamsDisconnecting}
                      loading={teamsDisconnecting}
                      onClick={confirmDisconnectTeams}
                    >
                      Disconnect
                    </Button>
                  )}
                </div>
              </div>
            </div>

            {teamsLinkInfo?.code && (
              <div className="rounded-xl border border-cobalt/20 bg-cobalt/[0.05] p-4 space-y-2">
                <p className="type-eyebrow">
                  Link code (expires in ~15 minutes)
                </p>
                <p className="text-2xl font-mono font-bold text-cobalt dark:text-cobalt-soft tracking-widest">
                  {teamsLinkInfo.code}
                </p>
                <p className="text-xs text-muted whitespace-pre-line">
                  {teamsLinkInfo.instructions ||
                    'Add the ResolveMeQ bot to your Teams team, then message it: link CODE'}
                </p>
                <Button variant="outline" size="sm" type="button" onClick={() => loadTeamsStatus()}>
                  I linked Teams, refresh status
                </Button>
              </div>
            )}

            <div className="rounded-xl border border-line bg-paper/60 p-4 space-y-2">
              <p className="type-eyebrow">
                Using Teams
              </p>
              <ul className="text-xs text-muted space-y-1.5 list-disc pl-4">
                <li>Message the bot to open tickets and check status from Teams.</li>
                <li>AI replies, escalations, and workflow step alerts arrive in Teams DM when linked.</li>
                <li>Use the link code above once per workspace to attach your Teams tenant.</li>
              </ul>
            </div>
          </div>
        </Card>
        </section>

        <section id="directory" className="space-y-4 scroll-mt-24">
          <ConnectSectionHeader
            index="02"
            title="Tools the AI can act on"
            body="Directory reads for workflow checks, plus writes (password reset, unlock, onboard/offboard, groups; licenses on Google/M365). What may run without a person is set under Automation → Autonomy."
          />
        <Card>
          <div className="p-5 space-y-4 sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 shadow-panel bg-sky-700">
                  <Shield className="w-5 h-5 text-white" aria-hidden />
                </div>
                <div>
                  <h4 className="text-[15px] font-semibold text-ink">Okta</h4>
                  <p className="text-xs text-muted mt-0.5 max-w-md">
                    Checks (user exists, group membership) and writes (password reset, unlock, MFA
                    factor reset, onboard/offboard, group add/remove). License SKUs are not supported.
                    Requires an Okta OIDC app with redirect URI pointing to this API.
                  </p>
                  {oktaStatusLoading && (
                    <p className="text-xs text-muted mt-2">Checking connection…</p>
                  )}
                  {oktaStatus?.connected && oktaStatus?.okta_domain && (
                    <p className="text-xs text-muted mt-2 font-mono">{oktaStatus.okta_domain}.okta.com</p>
                  )}
                </div>
              </div>
              <div className="flex flex-col items-end gap-2">
                {oktaStatusLoading ? (
                  <Badge variant="default">Checking…</Badge>
                ) : oktaStatus?.connected ? (
                  <Badge variant="success">Connected</Badge>
                ) : (
                  <Badge variant="default">Not connected</Badge>
                )}
              </div>
            </div>
            {!oktaStatus?.connected && (
              <input
                type="text"
                className={inputClass}
                placeholder="Okta domain (e.g. dev-12345678)"
                value={oktaDomain}
                onChange={(e) => setOktaDomain(e.target.value)}
              />
            )}
            <div className="flex flex-wrap gap-2 justify-end">
              <Button
                variant="primary"
                size="sm"
                type="button"
                disabled={!preferences?.active_team || !canManageIntegrations || oktaConnecting || oktaDisconnecting}
                loading={oktaConnecting}
                onClick={handleConnectOkta}
              >
                {oktaStatus?.connected ? 'Reconnect Okta' : 'Connect Okta'}
              </Button>
              {oktaStatus?.connected && (
                <Button
                  variant="outline"
                  size="sm"
                  type="button"
                  disabled={oktaDisconnecting}
                  loading={oktaDisconnecting}
                  onClick={confirmDisconnectOkta}
                >
                  Disconnect
                </Button>
              )}
            </div>
          </div>
        </Card>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <Card>
            <div className="p-6 space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h4 className="text-[15px] font-semibold text-ink">Google Workspace</h4>
                  <p className="text-xs text-muted mt-0.5">
                    Checks plus writes: password reset, unsuspend, 2SV off, onboard/offboard,
                    groups, and license assign/revoke.
                  </p>
                  {googleStatus?.admin_email && (
                    <p className="text-xs text-muted mt-1 font-mono">{googleStatus.admin_email}</p>
                  )}
                </div>
                {googleLoading ? <Badge variant="warning">…</Badge> : googleStatus?.connected ? (
                  <Badge variant="success">Connected</Badge>
                ) : (
                  <Badge variant="default">Not connected</Badge>
                )}
              </div>
              <div className="flex gap-2 justify-end">
                <Button variant="primary" size="sm" type="button" loading={googleConnecting} disabled={googleDisconnecting || !preferences?.active_team || !canManageIntegrations} onClick={handleConnectGoogle}>
                  {googleStatus?.connected ? 'Reconnect' : 'Connect'}
                </Button>
                {googleStatus?.connected && (
                  <Button variant="outline" size="sm" type="button" loading={googleDisconnecting} disabled={googleConnecting} onClick={confirmDisconnectGoogle}>
                    Disconnect
                  </Button>
                )}
              </div>
            </div>
          </Card>

          <Card>
            <div className="p-6 space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h4 className="text-[15px] font-semibold text-ink">Microsoft 365</h4>
                  <p className="text-xs text-muted mt-0.5">
                    Checks plus writes: password reset, re-enable, session revoke (not MFA method
                    removal), onboard/offboard, groups, and license assign/revoke.
                  </p>
                  {microsoftStatus?.tenant_id && (
                    <p className="text-xs text-muted mt-1 font-mono">Tenant {microsoftStatus.tenant_id}</p>
                  )}
                </div>
                {microsoftLoading ? <Badge variant="warning">…</Badge> : microsoftStatus?.connected ? (
                  <Badge variant="success">Connected</Badge>
                ) : (
                  <Badge variant="default">Not connected</Badge>
                )}
              </div>
              <div className="flex gap-2 justify-end">
                <Button variant="primary" size="sm" type="button" loading={microsoftConnecting} disabled={microsoftDisconnecting || !preferences?.active_team || !canManageIntegrations} onClick={handleConnectMicrosoft}>
                  {microsoftStatus?.connected ? 'Reconnect' : 'Connect'}
                </Button>
                {microsoftStatus?.connected && (
                  <Button variant="outline" size="sm" type="button" loading={microsoftDisconnecting} disabled={microsoftConnecting} onClick={confirmDisconnectMicrosoft}>
                    Disconnect
                  </Button>
                )}
              </div>
            </div>
          </Card>
        </div>
        </section>

        <section id="ticketing" className="space-y-4 scroll-mt-24">
          <ConnectSectionHeader
            index="03"
            title="Ticketing and PSA"
            body="Keep requests in step with the system your technicians already use."
          />
        <Card>
          <div className="p-5 space-y-4 sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 shadow-panel bg-slate-800">
                  <Database className="w-5 h-5 text-white" aria-hidden />
                </div>
                <div>
                  <h4 className="text-[15px] font-semibold text-ink">
                    PSA ticket sync
                  </h4>
                  <p className="text-xs text-muted mt-0.5 max-w-md">
                    Two-way sync of tickets, notes, and status for MSP client workspaces.
                    ConnectWise Manage, Autotask, and NinjaOne are supported; HaloPSA is not yet.
                    NinjaOne CONDITION webhooks also open ResolveMeQ tickets from RMM alerts.
                  </p>
                  {psaStatus?.connection?.provider && (
                    <p className="text-xs text-muted mt-2 font-mono">
                      {psaStatus.connection.provider}
                      {psaStatus.connection.api_host
                        ? ` @ ${psaStatus.connection.api_host}`
                        : ''}
                      {psaStatus.connection.company_id
                        ? ` (${psaStatus.connection.company_id})`
                        : ''}
                    </p>
                  )}
                </div>
              </div>
              {psaLoading ? (
                <Badge variant="default">Checking…</Badge>
              ) : psaStatus?.connected ? (
                <Badge variant="success">Connected</Badge>
              ) : (
                <Badge variant="default">Not connected</Badge>
              )}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <select
                className={inputClass}
                value={psaForm.provider}
                disabled={Boolean(psaStatus?.connected)}
                onChange={(e) => {
                  const provider = e.target.value;
                  setPsaForm((p) => ({
                    ...p,
                    provider,
                    api_host:
                      provider === 'autotask'
                        ? ''
                        : provider === 'ninjaone'
                          ? p.api_host || 'app.ninjaone.com'
                          : p.api_host || 'api-na.myconnectwise.net',
                  }));
                }}
              >
                <option value="connectwise">ConnectWise Manage</option>
                <option value="autotask">Autotask</option>
                <option value="ninjaone">NinjaOne</option>
              </select>
              <input
                type="text"
                className={inputClass}
                placeholder={
                  psaForm.provider === 'autotask'
                    ? 'Zone host (optional, auto-discovered)'
                    : psaForm.provider === 'ninjaone'
                      ? 'Region host (app.ninjaone.com)'
                      : 'API host (api-na.myconnectwise.net)'
                }
                value={psaForm.api_host}
                onChange={(e) => setPsaForm((p) => ({ ...p, api_host: e.target.value }))}
              />
              {psaForm.provider !== 'autotask' && psaForm.provider !== 'ninjaone' && (
                <input
                  type="text"
                  className={inputClass}
                  placeholder="Company ID"
                  value={psaForm.company_id}
                  onChange={(e) => setPsaForm((p) => ({ ...p, company_id: e.target.value }))}
                />
              )}
              {psaForm.provider !== 'ninjaone' && (
                <input
                  type="password"
                  className={inputClass}
                  placeholder={
                    psaStatus?.connected
                      ? psaForm.provider === 'autotask'
                        ? 'Username (leave blank to keep)'
                        : 'Public key (leave blank to keep)'
                      : psaForm.provider === 'autotask'
                        ? 'API Username'
                        : 'Public key'
                  }
                  value={psaForm.public_key}
                  onChange={(e) => setPsaForm((p) => ({ ...p, public_key: e.target.value }))}
                  autoComplete="off"
                />
              )}
              {psaForm.provider === 'ninjaone' && (
                <input
                  type="text"
                  className={inputClass}
                  placeholder={
                    psaStatus?.connected
                      ? 'OAuth scopes (optional, leave blank to keep)'
                      : 'OAuth scopes (optional)'
                  }
                  value={psaForm.public_key}
                  onChange={(e) => setPsaForm((p) => ({ ...p, public_key: e.target.value }))}
                  autoComplete="off"
                />
              )}
              <input
                type="password"
                className={inputClass}
                placeholder={
                  psaStatus?.connected
                    ? psaForm.provider === 'autotask'
                      ? 'Secret (leave blank to keep)'
                      : psaForm.provider === 'ninjaone'
                        ? 'Client secret (leave blank to keep)'
                        : 'Private key (leave blank to keep)'
                    : psaForm.provider === 'autotask'
                      ? 'API Secret'
                      : psaForm.provider === 'ninjaone'
                        ? 'OAuth client secret'
                        : 'Private key'
                }
                value={psaForm.private_key}
                onChange={(e) => setPsaForm((p) => ({ ...p, private_key: e.target.value }))}
                autoComplete="off"
              />
              <input
                type="password"
                className={inputClass}
                placeholder={
                  psaStatus?.connected
                    ? psaForm.provider === 'autotask'
                      ? 'ApiIntegrationCode (leave blank to keep)'
                      : psaForm.provider === 'ninjaone'
                        ? 'OAuth client ID (leave blank to keep)'
                        : 'Client ID (leave blank to keep)'
                    : psaForm.provider === 'autotask'
                      ? 'ApiIntegrationCode'
                      : psaForm.provider === 'ninjaone'
                        ? 'OAuth client ID'
                        : 'Client ID'
                }
                value={psaForm.client_id}
                onChange={(e) => setPsaForm((p) => ({ ...p, client_id: e.target.value }))}
                autoComplete="off"
              />
              <input
                type="text"
                className={inputClass}
                placeholder={
                  psaForm.provider === 'autotask'
                    ? 'Default queue ID'
                    : psaForm.provider === 'ninjaone'
                      ? 'Ticket form ID'
                      : 'Default board ID'
                }
                value={psaForm.default_board_id}
                onChange={(e) => setPsaForm((p) => ({ ...p, default_board_id: e.target.value }))}
              />
              <input
                type="text"
                className={inputClass}
                placeholder={
                  psaForm.provider === 'ninjaone'
                    ? 'NinjaOne organization ID for this workspace'
                    : 'PSA company ID for this workspace'
                }
                value={psaForm.psa_company_id}
                onChange={(e) => setPsaForm((p) => ({ ...p, psa_company_id: e.target.value }))}
              />
              <input
                type="text"
                className={inputClass}
                placeholder={
                  psaForm.provider === 'autotask'
                    ? 'Autotask status ID for open'
                    : psaForm.provider === 'ninjaone'
                      ? 'NinjaOne status ID for open'
                      : 'CW status ID for open'
                }
                value={psaForm.map_status_open}
                onChange={(e) => setPsaForm((p) => ({ ...p, map_status_open: e.target.value }))}
              />
              <input
                type="text"
                className={inputClass}
                placeholder={
                  psaForm.provider === 'autotask'
                    ? 'Autotask status ID for resolved'
                    : psaForm.provider === 'ninjaone'
                      ? 'NinjaOne status ID for resolved'
                      : 'CW status ID for resolved'
                }
                value={psaForm.map_status_resolved}
                onChange={(e) => setPsaForm((p) => ({ ...p, map_status_resolved: e.target.value }))}
              />
            </div>
            <div className="flex flex-wrap gap-4 text-sm text-ink">
              <label className="inline-flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={psaForm.sync_on_create}
                  onChange={(e) => setPsaForm((p) => ({ ...p, sync_on_create: e.target.checked }))}
                />
                Sync on create
              </label>
              <label className="inline-flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={psaForm.sync_on_escalate}
                  onChange={(e) => setPsaForm((p) => ({ ...p, sync_on_escalate: e.target.checked }))}
                />
                Sync on escalate
              </label>
            </div>
            <div className="flex flex-wrap gap-2 justify-end">
              <Button
                variant="primary"
                size="sm"
                type="button"
                loading={psaSaving}
                disabled={psaDisconnecting || !preferences?.active_team || !canManageIntegrations}
                onClick={handleSavePsa}
              >
                {psaStatus?.connected
                  ? 'Save PSA settings'
                  : psaForm.provider === 'ninjaone'
                    ? 'Connect NinjaOne'
                    : psaForm.provider === 'autotask'
                      ? 'Connect Autotask'
                      : 'Connect ConnectWise'}
              </Button>
              {psaStatus?.connected && (
                <Button
                  variant="outline"
                  size="sm"
                  type="button"
                  loading={psaDisconnecting}
                  disabled={psaSaving}
                  onClick={confirmDisconnectPsa}
                >
                  Disconnect
                </Button>
              )}
            </div>
          </div>
        </Card>
        <Card>
          <div className="p-5 space-y-4 sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 shadow-panel bg-indigo-600">
                  <ExternalLink className="w-5 h-5 text-white" aria-hidden />
                </div>
                <div>
                  <h4 className="text-[15px] font-semibold text-ink">Jira Cloud</h4>
                  <p className="text-xs text-muted mt-0.5 max-w-md">
                    Create a Jira issue when tickets escalate and transition it when resolved.
                    Uses API token auth (Atlassian account email + token).
                  </p>
                  {jiraStatus?.installation?.site_url && (
                    <p className="text-xs text-muted mt-2 font-mono">
                      {jiraStatus.installation.project_key} @ {jiraStatus.installation.site_url}
                    </p>
                  )}
                </div>
              </div>
              {jiraLoading ? (
                <Badge variant="default">Checking…</Badge>
              ) : jiraStatus?.connected ? (
                <Badge variant="success">Connected</Badge>
              ) : (
                <Badge variant="default">Not connected</Badge>
              )}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="url"
                className={inputClass}
                placeholder="https://your-org.atlassian.net"
                value={jiraForm.site_url}
                onChange={(e) => setJiraForm((p) => ({ ...p, site_url: e.target.value }))}
              />
              <input
                type="text"
                className={inputClass}
                placeholder="Project key (e.g. SUP)"
                value={jiraForm.project_key}
                onChange={(e) => setJiraForm((p) => ({ ...p, project_key: e.target.value }))}
              />
              <input
                type="email"
                className={inputClass}
                placeholder="Atlassian account email"
                value={jiraForm.user_email}
                onChange={(e) => setJiraForm((p) => ({ ...p, user_email: e.target.value }))}
              />
              <input
                type="password"
                className={inputClass}
                placeholder={jiraStatus?.connected ? 'API token (leave blank to keep)' : 'API token'}
                value={jiraForm.api_token}
                onChange={(e) => setJiraForm((p) => ({ ...p, api_token: e.target.value }))}
                autoComplete="off"
              />
              <input
                type="text"
                className={inputClass}
                placeholder="Resolve transition name (e.g. Done)"
                value={jiraForm.resolve_transition}
                onChange={(e) => setJiraForm((p) => ({ ...p, resolve_transition: e.target.value }))}
              />
            </div>
            <div className="flex flex-wrap gap-4 text-sm text-ink">
              <label className="inline-flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={jiraForm.sync_on_escalate}
                  onChange={(e) => setJiraForm((p) => ({ ...p, sync_on_escalate: e.target.checked }))}
                />
                Sync on escalate
              </label>
              <label className="inline-flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={jiraForm.sync_on_resolve}
                  onChange={(e) => setJiraForm((p) => ({ ...p, sync_on_resolve: e.target.checked }))}
                />
                Sync on resolve
              </label>
            </div>
            <div className="flex flex-wrap gap-2 justify-end">
              <Button
                variant="primary"
                size="sm"
                type="button"
                loading={jiraSaving}
                disabled={jiraDisconnecting || !preferences?.active_team || !canManageIntegrations}
                onClick={handleSaveJira}
              >
                {jiraStatus?.connected ? 'Save Jira settings' : 'Connect Jira'}
              </Button>
              {jiraStatus?.connected && (
                <Button
                  variant="outline"
                  size="sm"
                  type="button"
                  loading={jiraDisconnecting}
                  disabled={jiraSaving}
                  onClick={confirmDisconnectJira}
                >
                  Disconnect
                </Button>
              )}
            </div>
          </div>
        </Card>
        </section>

        <section id="developers" className="space-y-4 scroll-mt-24">
          <ConnectSectionHeader
            index="04"
            title="Developers"
            body="API keys for partners and webhooks that notify your own systems."
          />
        <Card>
          <div className="p-5 space-y-4 sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 shadow-panel bg-cobalt">
                  <Key className="w-5 h-5 text-white" aria-hidden />
                </div>
                <div>
                  <h4 className="text-[15px] font-semibold text-ink">Partner API</h4>
                  <p className="text-xs text-muted mt-0.5 max-w-md">
                    Issue API keys for external intake (Make, n8n, custom portals). Base URL: <code className="text-xs">/api/public/v1/</code>
                  </p>
                  {!canManagePartnerApi && preferences?.active_team && (
                    <p className="text-xs text-amber-700 dark:text-amber-300 mt-2">
                      View only. Ask your workspace owner for Partner API permission to create or revoke keys.
                    </p>
                  )}
                  <a
                    href="https://github.com/ResolveMeQ/ResolveMeQ/blob/main/docs/PUBLIC_API.md"
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-xs text-cobalt dark:text-cobalt-soft mt-2"
                  >
                    API docs <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              </div>
              {partnerKeysLoading && <Badge variant="warning">Loading…</Badge>}
            </div>
            {partnerKeySecret && (
              <div className="rounded-lg border border-amber-200 dark:border-amber-900/50 bg-amber-50/70 dark:bg-amber-950/20 p-3">
                <p className="text-xs font-semibold text-amber-900 dark:text-amber-200 mb-1">Copy this key now</p>
                <p className="font-mono text-xs break-all">{partnerKeySecret}</p>
                <Button variant="outline" size="sm" type="button" className="mt-2" onClick={() => setPartnerKeySecret(null)}>
                  Dismiss
                </Button>
              </div>
            )}
            {canManagePartnerApi && (
            <div className="flex flex-wrap gap-2">
              <input
                type="text"
                className={inputClass}
                placeholder="Key name (e.g. Make.com intake)"
                value={partnerKeyName}
                onChange={(e) => setPartnerKeyName(e.target.value)}
              />
              <Button variant="primary" size="sm" type="button" loading={partnerKeySaving} onClick={handleCreatePartnerKey}>
                Create key
              </Button>
            </div>
            )}
            {partnerKeys.length > 0 ? (
              <ul className="space-y-2 text-sm">
                {partnerKeys.map((k) => (
                  <li key={k.id} className="flex flex-wrap items-center justify-between gap-2 py-2 border-b border-line">
                    <div>
                      <p className="font-medium text-ink">{k.name}</p>
                      <p className="text-xs text-muted font-mono">{k.key_prefix}… · {k.is_active ? 'active' : 'revoked'}</p>
                    </div>
                    {k.is_active && canManagePartnerApi && (
                      <Button variant="outline" size="sm" type="button" onClick={() => handleRevokePartnerKey(k.id)}>
                        Revoke
                      </Button>
                    )}
                  </li>
                ))}
              </ul>
            ) : (
              !partnerKeysLoading && (
                <p className="text-xs text-muted">No partner API keys yet.</p>
              )
            )}
          </div>
        </Card>
        <Card>
          <div className="p-5 space-y-4 sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 shadow-panel bg-emerald-600">
                  <Webhook className="w-5 h-5 text-white" aria-hidden />
                </div>
                <div>
                  <h4 className="text-[15px] font-semibold text-ink">Outbound webhooks</h4>
                  <p className="text-xs text-muted mt-0.5 max-w-md">
                    HMAC-signed POSTs to Make, n8n, or your own endpoint when tickets and workflows change.
                    Verify with headers <code className="font-mono text-[11px]">X-ResolveMeq-Signature</code> and{' '}
                    <code className="font-mono text-[11px]">X-ResolveMeq-Timestamp</code>.
                  </p>
                </div>
              </div>
              {webhooksLoading && <Badge variant="warning">Loading…</Badge>}
            </div>

            {webhookSecret && (
              <div className="rounded-lg border border-amber-200 dark:border-amber-900/50 bg-amber-50/80 dark:bg-amber-950/30 p-4">
                <p className="type-eyebrow text-amber-700 dark:text-amber-300">
                  Signing secret (copy now)
                </p>
                <p className="text-sm font-mono break-all mt-1 text-amber-950 dark:text-amber-100">{webhookSecret}</p>
                <Button variant="outline" size="sm" type="button" className="mt-2" onClick={() => setWebhookSecret(null)}>
                  Dismiss
                </Button>
              </div>
            )}

            {webhookCanManage && (
              <div className="rounded-lg border border-line p-4 space-y-3">
                <p className="type-eyebrow">
                  Add endpoint
                </p>
                <input
                  type="text"
                  className={inputClass}
                  placeholder="Name (optional)"
                  value={webhookForm.name}
                  onChange={(e) => setWebhookForm((p) => ({ ...p, name: e.target.value }))}
                />
                <input
                  type="url"
                  className={inputClass}
                  placeholder="https://hooks.example.com/..."
                  value={webhookForm.url}
                  onChange={(e) => setWebhookForm((p) => ({ ...p, url: e.target.value }))}
                />
                <div className="flex flex-wrap gap-2">
                  {webhookEvents.map((ev) => (
                    <button
                      key={ev}
                      type="button"
                      onClick={() => toggleWebhookEvent(ev)}
                      className={cn(
                        'px-2 py-1 rounded text-xs border',
                        webhookForm.events.includes(ev)
                          ? 'border-cobalt/40 bg-cobalt/[0.08] text-cobalt dark:text-cobalt-soft'
                          : 'border-line text-muted'
                      )}
                    >
                      {ev}
                    </button>
                  ))}
                  <span className="text-xs text-muted self-center">Leave empty for all events</span>
                </div>
                <Button
                  variant="primary"
                  size="sm"
                  type="button"
                  disabled={!preferences?.active_team || !webhookCanManage || webhookSaving}
                  loading={webhookSaving}
                  onClick={handleCreateWebhook}
                >
                  Add webhook
                </Button>
              </div>
            )}

            {webhooks.length > 0 ? (
              <ul className="space-y-2">
                {webhooks.map((wh) => (
                  <li
                    key={wh.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-line p-3"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-ink truncate">
                        {wh.name || wh.url}
                      </p>
                      <p className="text-xs text-muted font-mono truncate">{wh.url}</p>
                      <p className="text-xs text-muted mt-0.5">
                        {(wh.events?.length ? wh.events.join(', ') : 'All events')}
                        {wh.is_active ? '' : ' · paused'}
                      </p>
                    </div>
                    {webhookCanManage && (
                      <div className="flex gap-2">
                        <Button variant="outline" size="sm" type="button" onClick={() => handleTestWebhook(wh.id)}>
                          Test
                        </Button>
                        <Button variant="outline" size="sm" type="button" onClick={() => confirmDeleteWebhook(wh.id)}>
                          Delete
                        </Button>
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            ) : (
              !webhooksLoading && (
                <p className="text-xs text-muted">No webhook endpoints yet.</p>
              )
            )}

            {webhookDeliveries.length > 0 && (
              <div className="rounded-xl border border-line bg-paper/60 p-4">
                <p className="type-eyebrow mb-2">
                  Recent deliveries
                </p>
                <ul className="text-xs text-muted space-y-1 max-h-32 overflow-y-auto">
                  {webhookDeliveries.slice(0, 8).map((d) => (
                    <li key={d.id} className="font-mono">
                      {d.event_type} → {d.status}
                      {d.response_code ? ` (${d.response_code})` : ''}
                      {d.error_message ? `: ${d.error_message}` : ''}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </Card>
        </section>
        </div>
      </div>
    );
  };


  const [workspacePermissions, setWorkspacePermissions] = useState(null);
  const [permissionsLoadError, setPermissionsLoadError] = useState(false);
  const loadWorkspacePermissions = useCallback(async (teamId) => {
    if (!teamId) {
      setWorkspacePermissions(null);
      setPermissionsLoadError(false);
      return;
    }
    try {
      const team = await api.teams.get(teamId);
      setWorkspacePermissions(team?.workspace_permissions || null);
      setPermissionsLoadError(false);
    } catch {
      setWorkspacePermissions(null);
      setPermissionsLoadError(true);
    }
  }, []);

  useEffect(() => {
    loadWorkspacePermissions(preferences?.active_team);
  }, [preferences?.active_team, loadWorkspacePermissions]);

  const canManageIntegrations = Boolean(workspacePermissions?.manage_integrations);
  const canManagePartnerApi = Boolean(workspacePermissions?.manage_partner_api);

  const inputClass = 'input-enterprise text-sm';

  if (loading && preferences === null) {
    return <SettingsPageSkeleton />;
  }

  return (
    <div className="space-y-6">
      <ConfirmModal
        open={!!confirmModal}
        onClose={() => setConfirmModal(null)}
        title={confirmModal?.title}
        description={confirmModal?.description}
        variant={confirmModal?.variant}
        confirmLabel={confirmModal?.confirmLabel}
        cancelLabel={confirmModal?.cancelLabel}
        onConfirm={confirmModal?.onConfirm}
      />
      <header>
        <p className="type-eyebrow">Integrations</p>
        <h1 className="type-title mt-2">Connect</h1>
        <p className="mt-2 max-w-xl text-[15px] text-muted">
          Where requests come in, and the tools the AI can act on.
        </p>
      </header>

      {renderIntegrations()}

      {toast && (
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 8 }}
          className={cn(
            'fixed bottom-6 left-1/2 z-[70] flex -translate-x-1/2 items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium shadow-float',
            toast.type === 'error' ? 'bg-red-600 text-white' : 'bg-ink text-paper'
          )}
        >
          {toast.message}
        </motion.div>
      )}
    </div>
  );
};

export default Connect;

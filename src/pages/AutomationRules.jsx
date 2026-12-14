import React, { useCallback, useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, Play, Trash2, Pencil, Copy, Zap } from 'lucide-react';
import { createPortal } from 'react-dom';
import { cn } from '../utils/cn';
import Card from '../components/ui/Card';
import WorkspaceRequiredBanner from '../components/WorkspaceRequiredBanner';
import Button from '../components/ui/Button';
import Badge from '../components/ui/Badge';
import { api } from '../services/api';

const CUSTOM_OPTION = '__custom__';

const EMPTY_FORM = {
  name: '',
  description: '',
  trigger: 'ticket.created',
  cron_expression: '',
  condition_field: 'category',
  condition_op: 'equals',
  condition_value: '',
  action_type: 'start_workflow',
  template_trigger_category: 'onboarding',
  template_id: '',
  notify_channel_id: '',
  notify_message: '',
  assign_user_id: '',
  set_field_name: '',
  set_field_value: '',
  webhook_url: '',
  priority: 100,
};

function ruleToForm(rule) {
  const cond = rule.conditions?.[0];
  const action = rule.actions?.[0] || {};
  return {
    name: rule.name || '',
    description: rule.description || '',
    trigger: rule.trigger || 'ticket.created',
    cron_expression: rule.cron_expression || '',
    condition_field: cond?.field || 'category',
    condition_op: cond?.op || 'equals',
    condition_value: cond?.value != null ? String(cond.value) : '',
    action_type: action.type || 'start_workflow',
    template_trigger_category: action.template_trigger_category || 'onboarding',
    template_id: action.template_id ? String(action.template_id) : '',
    notify_channel_id: action.channel_id || '',
    notify_message: action.message || '',
    assign_user_id: action.user_id ? String(action.user_id) : '',
    set_field_name: action.field || '',
    set_field_value: action.value != null ? String(action.value) : '',
    webhook_url: action.url || '',
    priority: rule.priority ?? 100,
  };
}

function formToPayload(form) {
  const conditionField = form.condition_field === CUSTOM_OPTION ? '' : form.condition_field.trim();
  const conditionValue = form.condition_value === CUSTOM_OPTION ? '' : form.condition_value.trim();
  const conditions = conditionValue
    ? [{
      field: conditionField || 'category',
      op: form.condition_op || 'equals',
      value: conditionValue,
    }]
    : [];

  const action = { type: form.action_type };
  switch (form.action_type) {
    case 'start_workflow':
      if (form.template_id.trim()) {
        action.template_id = form.template_id.trim();
      } else {
        action.template_trigger_category = form.template_trigger_category.trim();
      }
      break;
    case 'notify_slack':
      if (form.notify_channel_id.trim()) action.channel_id = form.notify_channel_id.trim();
      if (form.notify_message.trim()) action.message = form.notify_message.trim();
      break;
    case 'notify_teams':
      if (form.notify_message.trim()) action.message = form.notify_message.trim();
      break;
    case 'assign_ticket':
      action.user_id = form.assign_user_id.trim();
      break;
    case 'set_field':
      action.field = form.set_field_name.trim();
      action.value = form.set_field_value;
      break;
    case 'call_webhook':
      action.url = form.webhook_url.trim();
      break;
    default:
      break;
  }

  return {
    name: form.name.trim(),
    description: form.description.trim(),
    trigger: form.trigger,
    cron_expression: form.trigger === 'schedule.cron' ? form.cron_expression.trim() : '',
    conditions,
    actions: [action],
    priority: Number(form.priority) || 100,
  };
}

function actionSummary(rule, metadata) {
  const action = rule.actions?.[0];
  if (!action?.type) return '';
  const label = metadata?.actions?.find((a) => a.value === action.type)?.label || action.type;
  if (action.type === 'start_workflow') {
    const target = action.template_trigger_category || action.template_id;
    return target ? `${label} (${target})` : label;
  }
  return label;
}

function canDryRunRule(rule, canManage) {
  return Boolean(rule.can_edit || (rule.is_global && canManage));
}

function RuleCard({
  rule,
  metadata,
  editingRuleId,
  canManage,
  onEdit,
  onDuplicate,
  onToggle,
  onDryRun,
  onDelete,
}) {
  const trigger = metadata?.triggers?.find((t) => t.value === rule.trigger)?.label || rule.trigger;
  const cond = rule.conditions?.[0];
  return (
    <li
      className={cn(
        'flex flex-col gap-3 px-5 py-4 transition-colors sm:flex-row sm:items-center',
        editingRuleId === rule.id ? 'bg-cobalt/[0.05]' : 'hover:bg-ink/[0.02]'
      )}
    >
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <span
            aria-hidden
            className={cn('dot', rule.is_global ? 'bg-gray-400' : rule.is_active ? 'bg-emerald-500' : 'bg-amber-500')}
          />
          <p className="text-sm font-medium text-ink">{rule.name}</p>
          {rule.is_global && (
            <Badge variant="secondary" title="ResolveMeQ platform starter. Copy it to your workspace to edit.">
              Starter
            </Badge>
          )}
          {!rule.is_active && <Badge variant="warning">Paused</Badge>}
        </div>
        <p className="mt-1.5 flex flex-wrap items-center gap-x-1.5 gap-y-1 text-[13px] text-muted">
          <span className="font-mono text-[10px] font-medium uppercase tracking-[0.08em] text-muted/80">When</span>
          <span className="text-ink">{trigger}</span>
          {rule.trigger === 'schedule.cron' && rule.cron_expression && (
            <span className="font-mono text-[12px]">({rule.cron_expression})</span>
          )}
          {cond && (
            <>
              <span className="ml-1 font-mono text-[10px] font-medium uppercase tracking-[0.08em] text-muted/80">If</span>
              <span className="text-ink">
                {cond.field} {cond.op || 'equals'} {String(cond.value)}
              </span>
            </>
          )}
          <span className="ml-1 font-mono text-[10px] font-medium uppercase tracking-[0.08em] text-muted/80">Then</span>
          <span className="text-ink">{actionSummary(rule, metadata)}</span>
        </p>
        {rule.description && <p className="mt-1 text-[13px] text-muted/80">{rule.description}</p>}
      </div>
      <div className="flex shrink-0 flex-wrap items-center gap-1">
        {rule.is_global && canManage && (
          <Button variant="secondary" size="sm" className="gap-1.5" onClick={() => onDuplicate(rule)} title="Create an editable copy in your workspace">
            <Copy className="h-3.5 w-3.5" />
            Copy to workspace
          </Button>
        )}
        {canDryRunRule(rule, canManage) && (
          <button
            type="button"
            onClick={() => onDryRun(rule)}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-muted hover:bg-ink/[0.05] hover:text-ink"
            title="Dry run"
            aria-label="Dry run"
          >
            <Play className="h-4 w-4" />
          </button>
        )}
        {rule.can_edit && (
          <>
            <button
              type="button"
              onClick={() => onEdit(rule)}
              className="flex h-8 w-8 items-center justify-center rounded-lg text-muted hover:bg-ink/[0.05] hover:text-ink"
              title="Edit rule"
              aria-label="Edit rule"
            >
              <Pencil className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => onDelete(rule)}
              className="flex h-8 w-8 items-center justify-center rounded-lg text-muted hover:bg-red-500/10 hover:text-red-600"
              title="Delete"
              aria-label="Delete rule"
            >
              <Trash2 className="h-4 w-4" />
            </button>
            <button
              type="button"
              role="switch"
              aria-checked={Boolean(rule.is_active)}
              aria-label={rule.is_active ? 'Pause rule' : 'Turn rule on'}
              title={rule.is_active ? 'Pause rule' : 'Turn rule on'}
              onClick={() => onToggle(rule)}
              className={cn(
                'relative ml-1 inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors',
                rule.is_active ? 'bg-cobalt' : 'bg-ink/15'
              )}
            >
              <span
                className={cn(
                  'inline-block h-4 w-4 rounded-full bg-white shadow transition-transform',
                  rule.is_active ? 'translate-x-[18px]' : 'translate-x-0.5'
                )}
              />
            </button>
          </>
        )}
      </div>
    </li>
  );
}

const AutomationRules = ({ activeTeamId }) => {
  const [rules, setRules] = useState([]);
  const [logs, setLogs] = useState([]);
  const [metadata, setMetadata] = useState(null);
  const [canManage, setCanManage] = useState(false);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingRuleId, setEditingRuleId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [testResult, setTestResult] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const closeForm = () => {
    setShowForm(false);
    setEditingRuleId(null);
    setForm(EMPTY_FORM);
  };

  const openCreateForm = () => {
    setEditingRuleId(null);
    setForm(EMPTY_FORM);
    setShowForm(true);
    setError(null);
  };

  const openEditForm = (rule) => {
    setEditingRuleId(rule.id);
    setForm(ruleToForm(rule));
    setShowForm(true);
    setError(null);
  };

  const openDuplicateForm = (rule) => {
    const base = ruleToForm(rule);
    setEditingRuleId(null);
    setForm({
      ...base,
      name: `${rule.name} (my copy)`.slice(0, 200),
      description: rule.description || '',
    });
    setShowForm(true);
    setError(null);
  };

  const workspaceRules = rules.filter((r) => !r.is_global);
  const globalRules = rules.filter((r) => r.is_global);
  const showRuleForm = showForm && (editingRuleId != null || canManage);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    setRules([]);
    try {
      const [rulesRes, logsRes, metaRes] = await Promise.all([
        api.automation.listRules(activeTeamId),
        api.automation.logs().catch(() => ({ logs: [] })),
        api.automation.metadata(),
      ]);
      setRules(rulesRes?.rules || []);
      setCanManage(Boolean(rulesRes?.can_manage));
      setLogs(logsRes?.logs || []);
      setMetadata(metaRes);
    } catch (e) {
      setError(e?.message || 'Could not load automation rules.');
    } finally {
      setLoading(false);
    }
  }, [activeTeamId]);

  useEffect(() => {
    load();
  }, [load, activeTeamId]);

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    setSaving(true);
    setError(null);
    try {
      const payload = formToPayload(form);
      if (editingRuleId) {
        await api.automation.updateRule(editingRuleId, payload);
      } else {
        await api.automation.createRule({ ...payload, is_active: true });
      }
      closeForm();
      load();
    } catch (err) {
      setError(err?.message || `Could not ${editingRuleId ? 'update' : 'create'} rule.`);
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (rule) => {
    if (!rule.can_edit) return;
    try {
      await api.automation.updateRule(rule.id, { is_active: !rule.is_active });
      load();
    } catch (err) {
      setError(err?.message || 'Could not update rule.');
    }
  };

  const handleDelete = (rule) => {
    if (!rule.can_edit) return;
    setDeleteTarget(rule);
  };

  const confirmDelete = async () => {
    if (!deleteTarget?.can_edit) return;
    setDeleting(true);
    try {
      await api.automation.deleteRule(deleteTarget.id);
      if (editingRuleId === deleteTarget.id) closeForm();
      setDeleteTarget(null);
      load();
    } catch (err) {
      setError(err?.message || 'Could not delete rule.');
    } finally {
      setDeleting(false);
    }
  };

  const handleDryRun = async (rule) => {
    setTestResult(null);
    try {
      const res = await api.automation.dryRunRule(rule.id, {});
      setTestResult(res?.logs?.[0]?.message || 'Dry run completed.');
    } catch (err) {
      setTestResult(err?.message || 'Dry run failed.');
    }
  };

  const renderActionFields = () => {
    switch (form.action_type) {
      case 'start_workflow':
        return (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="mb-1.5 block text-[13px] font-medium text-ink">Template category</label>
              <input
                value={form.template_trigger_category}
                onChange={(e) => setForm((f) => ({ ...f, template_trigger_category: e.target.value }))}
                className="input-enterprise text-sm"
                placeholder="onboarding"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-[13px] font-medium text-ink">Or template ID</label>
              <input
                value={form.template_id}
                onChange={(e) => setForm((f) => ({ ...f, template_id: e.target.value }))}
                className="input-enterprise text-sm"
                placeholder="UUID (overrides category)"
              />
            </div>
          </div>
        );
      case 'notify_slack':
        return (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="mb-1.5 block text-[13px] font-medium text-ink">Slack channel ID (optional)</label>
              <input
                value={form.notify_channel_id}
                onChange={(e) => setForm((f) => ({ ...f, notify_channel_id: e.target.value }))}
                className="input-enterprise text-sm"
                placeholder="Uses ops channel if empty"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-[13px] font-medium text-ink">Message (optional)</label>
              <input
                value={form.notify_message}
                onChange={(e) => setForm((f) => ({ ...f, notify_message: e.target.value }))}
                className="input-enterprise text-sm"
                placeholder="Defaults to ticket summary"
              />
            </div>
          </div>
        );
      case 'notify_teams':
        return (
          <div>
            <label className="mb-1.5 block text-[13px] font-medium text-ink">Message (optional)</label>
            <input
              value={form.notify_message}
              onChange={(e) => setForm((f) => ({ ...f, notify_message: e.target.value }))}
              className="input-enterprise text-sm"
              placeholder="Defaults to ticket summary"
            />
          </div>
        );
      case 'assign_ticket':
        return (
          <div>
            <label className="mb-1.5 block text-[13px] font-medium text-ink">Assign to user ID</label>
            <input
              value={form.assign_user_id}
              onChange={(e) => setForm((f) => ({ ...f, assign_user_id: e.target.value }))}
              className="input-enterprise text-sm"
              required
            />
          </div>
        );
      case 'set_field':
        return (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="mb-1.5 block text-[13px] font-medium text-ink">Ticket field</label>
              <input
                value={form.set_field_name}
                onChange={(e) => setForm((f) => ({ ...f, set_field_name: e.target.value }))}
                className="input-enterprise text-sm"
                placeholder="status"
                required
              />
            </div>
            <div>
              <label className="mb-1.5 block text-[13px] font-medium text-ink">Value</label>
              <input
                value={form.set_field_value}
                onChange={(e) => setForm((f) => ({ ...f, set_field_value: e.target.value }))}
                className="input-enterprise text-sm"
              />
            </div>
          </div>
        );
      case 'call_webhook':
        return (
          <div>
            <label className="mb-1.5 block text-[13px] font-medium text-ink">Webhook URL</label>
            <input
              value={form.webhook_url}
              onChange={(e) => setForm((f) => ({ ...f, webhook_url: e.target.value }))}
              className="input-enterprise text-sm"
              placeholder="https://..."
              required
            />
          </div>
        );
      default:
        return null;
    }
  };

  const knownConditionFields = metadata?.condition_fields || [];
  const isCustomField = form.condition_field === CUSTOM_OPTION
    || (form.condition_field && !knownConditionFields.some((f) => f.value === form.condition_field));
  const selectedField = knownConditionFields.find((f) => f.value === form.condition_field);
  const valueChoices = selectedField?.choices || [];
  const isCustomValue = valueChoices.length === 0
    || form.condition_value === CUSTOM_OPTION
    || (form.condition_value && !valueChoices.some((c) => c.value === form.condition_value));

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted">
          {rules.length > 0
            ? `${workspaceRules.filter((r) => r.is_active).length} of ${workspaceRules.length} workspace rules on`
            : 'Rules run in priority order whenever their trigger fires.'}
        </p>
        {canManage && (
          <Button variant="primary" size="sm" className="gap-1.5" onClick={() => (showForm && !editingRuleId ? closeForm() : openCreateForm())}>
            <Plus className="h-4 w-4" />
            New rule
          </Button>
        )}
      </div>

      {error && (
        <div className="rounded-xl border border-red-500/25 bg-red-500/[0.06] px-4 py-3 text-sm text-ink" role="alert">
          {error}
        </div>
      )}

      {!activeTeamId && !loading && (
        <WorkspaceRequiredBanner title="Select a workspace to manage automation rules" />
      )}

      {activeTeamId && !canManage && !loading && (
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/[0.07] px-4 py-3 text-sm text-ink">
          View-only. Ask your workspace owner to grant <span className="font-medium">Playbooks &amp; automation rules</span> under Workspace → Teams &amp; clients → Assign roles.
        </div>
      )}

      {testResult && (
        <div className="rounded-xl border border-cobalt/20 bg-cobalt/[0.05] px-4 py-3 text-sm text-ink" role="status">
          <span className="type-eyebrow mr-2">Dry run</span>
          {testResult}
        </div>
      )}

      {showRuleForm && (
        <section className="panel p-5 ring-2 ring-cobalt/20">
          <h2 className="text-[15px] font-semibold text-ink">
            {editingRuleId ? 'Edit rule' : 'New rule'}
          </h2>
          <p className="mb-4 mt-0.5 text-[13px] text-muted">When something happens, and a field matches, do one thing.</p>
          <form onSubmit={handleSave} className="space-y-4">
            <div>
              <label className="mb-1.5 block text-[13px] font-medium text-ink">Name</label>
              <input
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                className="input-enterprise text-sm"
                placeholder="Auto-start onboarding"
                required
              />
            </div>
            <div>
              <label className="mb-1.5 block text-[13px] font-medium text-ink">Description (optional)</label>
              <input
                value={form.description}
                onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                className="input-enterprise text-sm"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="mb-1.5 block text-[13px] font-medium text-ink">When (trigger)</label>
                <select
                  value={form.trigger}
                  onChange={(e) => setForm((f) => ({ ...f, trigger: e.target.value }))}
                  className="input-enterprise text-sm"
                >
                  {(metadata?.triggers || []).map((t) => (
                    <option key={t.value} value={t.value}>{t.label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1.5 block text-[13px] font-medium text-ink">Priority</label>
                <input
                  type="number"
                  min={1}
                  value={form.priority}
                  onChange={(e) => setForm((f) => ({ ...f, priority: e.target.value }))}
                  className="input-enterprise text-sm"
                />
              </div>
            </div>
            {form.trigger === 'schedule.cron' && (
              <div>
                <label className="mb-1.5 block text-[13px] font-medium text-ink">Cron schedule (UTC)</label>
                <input
                  value={form.cron_expression}
                  onChange={(e) => setForm((f) => ({ ...f, cron_expression: e.target.value }))}
                  className="input-enterprise font-mono text-sm"
                  placeholder="0 9 * * 1"
                />
                <p className="text-[11px] text-muted mt-1.5">
                  5-field cron, UTC. Example: <span className="font-mono">0 9 * * 1</span> = every Monday at 09:00 UTC.
                </p>
              </div>
            )}
            <div>
              <label className="mb-1.5 block text-[13px] font-medium text-ink">If field matches (leave value empty = always)</label>
              <div className="flex flex-wrap gap-2">
                {isCustomField ? (
                  <div className="flex items-center gap-1">
                    <input
                      value={form.condition_field === CUSTOM_OPTION ? '' : form.condition_field}
                      onChange={(e) => setForm((f) => ({ ...f, condition_field: e.target.value }))}
                      className="input-enterprise !w-28 text-sm"
                      placeholder="custom_field"
                    />
                    <button
                      type="button"
                      onClick={() => setForm((f) => ({
                        ...f,
                        condition_field: knownConditionFields[0]?.value || 'category',
                        condition_value: '',
                      }))}
                      className="text-[11px] text-cobalt dark:text-cobalt-soft hover:underline whitespace-nowrap"
                    >
                      Pick from list
                    </button>
                  </div>
                ) : (
                  <select
                    value={form.condition_field}
                    onChange={(e) => setForm((f) => ({ ...f, condition_field: e.target.value, condition_value: '' }))}
                    className="input-enterprise !w-40 text-sm"
                  >
                    {knownConditionFields.map((f) => (
                      <option key={f.value} value={f.value}>{f.label}</option>
                    ))}
                    <option value={CUSTOM_OPTION}>Other (type manually)…</option>
                  </select>
                )}
                <select
                  value={form.condition_op}
                  onChange={(e) => setForm((f) => ({ ...f, condition_op: e.target.value }))}
                  className="input-enterprise !w-32 text-sm"
                >
                  {(metadata?.condition_ops || [{ value: 'equals', label: 'Equals' }]).map((op) => (
                    <option key={op.value} value={op.value}>{op.label}</option>
                  ))}
                </select>
                {isCustomValue ? (
                  <div className="flex items-center gap-1 flex-1 min-w-[8rem]">
                    <input
                      value={form.condition_value === CUSTOM_OPTION ? '' : form.condition_value}
                      onChange={(e) => setForm((f) => ({ ...f, condition_value: e.target.value }))}
                      className="input-enterprise flex-1 text-sm"
                      placeholder="onboarding"
                    />
                    {valueChoices.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setForm((f) => ({ ...f, condition_value: '' }))}
                        className="text-[11px] text-cobalt dark:text-cobalt-soft hover:underline whitespace-nowrap"
                      >
                        Pick from list
                      </button>
                    )}
                  </div>
                ) : (
                  <select
                    value={form.condition_value}
                    onChange={(e) => setForm((f) => ({ ...f, condition_value: e.target.value }))}
                    className="input-enterprise !w-auto min-w-[8rem] flex-1 text-sm"
                  >
                    <option value="">Any value (leave empty = always)</option>
                    {valueChoices.map((c) => (
                      <option key={c.value} value={c.value}>{c.label}</option>
                    ))}
                    <option value={CUSTOM_OPTION}>Other (type manually)…</option>
                  </select>
                )}
              </div>
            </div>
            <div>
              <label className="mb-1.5 block text-[13px] font-medium text-ink">Then (action)</label>
              <select
                value={form.action_type}
                onChange={(e) => setForm((f) => ({ ...f, action_type: e.target.value }))}
                className="input-enterprise text-sm"
              >
                {(metadata?.actions || []).map((a) => (
                  <option key={a.value} value={a.value}>{a.label}</option>
                ))}
              </select>
            </div>
            {renderActionFields()}
            <div className="flex justify-end gap-2 border-t border-line pt-4">
              <Button type="button" variant="ghost" size="sm" onClick={closeForm}>Cancel</Button>
              <Button type="submit" variant="primary" size="sm" loading={saving}>
                {editingRuleId ? 'Save changes' : 'Create rule'}
              </Button>
            </div>
          </form>
        </section>
      )}

      {loading ? (
        <div className="panel h-24 animate-pulse" />
      ) : rules.length === 0 ? (
        <div className="panel flex flex-col items-center px-6 py-14 text-center">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-cobalt/10 text-cobalt dark:text-cobalt-soft">
            <Zap className="h-5 w-5" />
          </span>
          <p className="mt-4 text-[15px] font-semibold text-ink">No rules yet</p>
          <p className="mt-1 max-w-sm text-sm text-muted">
            A rule does one thing when a request matches, such as starting a playbook or assigning it to someone.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {workspaceRules.length > 0 && (
            <section className="panel overflow-hidden">
              <div className="border-b border-line px-5 py-3.5">
                <h2 className="text-[15px] font-semibold text-ink">
                  Workspace rules <span className="font-mono text-[12px] font-normal text-muted">{workspaceRules.length}</span>
                </h2>
              </div>
              <ul className="divide-y divide-line">
                {workspaceRules.map((rule) => (
                  <RuleCard
                    key={rule.id}
                    rule={rule}
                    metadata={metadata}
                    editingRuleId={editingRuleId}
                    canManage={canManage}
                    onEdit={openEditForm}
                    onDuplicate={openDuplicateForm}
                    onToggle={toggleActive}
                    onDryRun={handleDryRun}
                    onDelete={handleDelete}
                  />
                ))}
              </ul>
            </section>
          )}
          {workspaceRules.length === 0 && canManage && globalRules.length > 0 && (
            <div className="panel px-6 py-8 text-center text-sm text-muted">
              No workspace rules yet. Copy a starter below, or create one with <span className="font-medium text-ink">New rule</span>.
            </div>
          )}
          {globalRules.length > 0 && (
            <section className="panel overflow-hidden">
              <div className="border-b border-line px-5 py-3.5">
                <h2 className="text-[15px] font-semibold text-ink">
                  Starters <span className="font-mono text-[12px] font-normal text-muted">{globalRules.length}</span>
                </h2>
                <p className="mt-0.5 text-[13px] text-muted">Ready-made rules from ResolveMeQ. Copy one to your workspace to change it.</p>
              </div>
              <ul className="divide-y divide-line">
                {globalRules.map((rule) => (
                  <RuleCard
                    key={rule.id}
                    rule={rule}
                    metadata={metadata}
                    editingRuleId={editingRuleId}
                    canManage={canManage}
                    onEdit={openEditForm}
                    onDuplicate={openDuplicateForm}
                    onToggle={toggleActive}
                    onDryRun={handleDryRun}
                    onDelete={handleDelete}
                  />
                ))}
              </ul>
            </section>
          )}
        </div>
      )}

      {logs.length > 0 && (
        <section className="panel overflow-hidden">
          <div className="border-b border-line px-5 py-3.5">
            <h2 className="text-[15px] font-semibold text-ink">Recent runs</h2>
          </div>
          <ul className="divide-y divide-line">
            {logs.slice(0, 10).map((log) => (
              <li key={log.id} className="flex items-start gap-3 px-5 py-2.5 text-[13px]">
                <span
                  aria-hidden
                  className={cn(
                    'dot mt-1.5',
                    log.status === 'success' ? 'bg-emerald-500' : log.status === 'failed' ? 'bg-red-500' : 'bg-gray-400'
                  )}
                />
                <div className="min-w-0 flex-1">
                  <span className="font-medium text-ink">{log.rule_name || log.trigger}</span>
                  {log.ticket_id ? <span className="font-mono text-[11px] text-muted"> · #{log.ticket_id}</span> : null}
                  {log.message ? <p className="truncate text-muted">{log.message}</p> : null}
                </div>
                <span className="shrink-0 font-mono text-[11px] uppercase text-muted">{log.status}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {createPortal(
      <AnimatePresence>
        {deleteTarget && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[60] flex items-center justify-center bg-ink/30 p-4 backdrop-blur-[2px] dark:bg-black/60"
          >
            <Card className="w-full max-w-sm p-6 shadow-float">
              <h3 className="text-lg font-semibold tracking-tight text-ink">Delete this rule?</h3>
              <p className="text-sm text-muted mt-2">
                &ldquo;{deleteTarget.name}&rdquo; will be removed and will stop running immediately.
              </p>
              <div className="flex justify-end gap-2 mt-6">
                <Button variant="ghost" size="sm" disabled={deleting} onClick={() => setDeleteTarget(null)}>
                  Cancel
                </Button>
                <Button variant="danger" size="sm" loading={deleting} onClick={confirmDelete}>
                  Delete
                </Button>
              </div>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>,
      document.body
      )}
    </div>
  );
};

export default AutomationRules;

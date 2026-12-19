import { useCallback, useEffect, useMemo, useState } from 'react'
import AppLayout from '../../Layout/AppLayout'
import {
  agentActionApi,
  agentWorkspaceApi,
  type AgentItem,
  type AgentOverviewData,
  type AgentRunItem,
  type AgentUser,
} from '../../api/agentApi'
import { toast } from '../../components/Toast'
import { AgentActionsPanel } from './AgentActionsPanel'
import { AgentAvatar, chatCss, useAgentChat } from './chatShared'
import ChatOption1 from './ChatOption1'
import { scheduleText } from '../schedule'
import { formatTime } from '../../Settings/formatTime'
import EmptyState from '../../components/EmptyState'

type WorkspaceTab = 'overview' | 'ask' | 'actions' | 'automation' | 'history' | 'settings'

const NAVY = 'var(--c-text)'
const BLUE = 'var(--c-main)'
const ORANGE = 'var(--c-accent)'
const ICE = 'var(--c-tint-2)'
const BORDER = 'rgba(var(--c-text-rgb), 0.12)'
const MUTED = 'rgba(var(--c-text-rgb), 0.62)'

const MODE_LABEL: Record<string, string> = {
  on_demand: 'On demand mode',
  autonomous: 'Autonomous mode',
  hybrid: 'Hybrid mode',
}

const CAP_LABELS: Record<string, string> = {
  retrieve_information: 'Retrieve information',
  analyse_data: 'Analyse data',
  identify_risks: 'Identify risks',
  forecast_outcomes: 'Forecast outcomes',
  recommend_actions: 'Recommend actions',
  generate_reports: 'Generate reports',
  execute_tasks: 'Execute tasks',
  automate_workflows: 'Automate workflows',
  monitor_alert: 'Monitor & alert',
  follow_up_escalate: 'Follow-up & escalate',
}

const capabilityName = (agent: AgentItem, id: string) =>
  CAP_LABELS[id] || agent.customCapabilities?.find((c) => c.key === id)?.name || id

const fmtDate = (iso?: string | null) => {
  if (!iso) return ''
  return new Date(iso).toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function AgentChat() {
  const agentId = useMemo(() => new URLSearchParams(window.location.search).get('id'), [])
  const [tab, setTab] = useState<WorkspaceTab>('overview')
  const [overview, setOverview] = useState<AgentOverviewData | null>(null)
  const [runs, setRuns] = useState<AgentRunItem[]>([])
  const [loadingOverview, setLoadingOverview] = useState(true)
  const [running, setRunning] = useState(false)
  const [resolving, setResolving] = useState('')

  // Automation rule form
  const [assignees, setAssignees] = useState<AgentUser[]>([])
  const [ruleName, setRuleName] = useState('')
  const [ruleCondition, setRuleCondition] = useState('')
  const [ruleAction, setRuleAction] = useState('')
  const [ruleAssignedTo, setRuleAssignedTo] = useState('')
  const [assignMenuOpen, setAssignMenuOpen] = useState(false)
  const [savingRule, setSavingRule] = useState(false)

  const chat = useAgentChat(agentId)

  const loadOverview = useCallback(async () => {
    if (!agentId) return
    try {
      const data = await agentWorkspaceApi.overview(agentId)
      setOverview(data)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to load agent workspace')
    } finally {
      setLoadingOverview(false)
    }
  }, [agentId])

  const loadRuns = useCallback(async () => {
    if (!agentId) return
    try {
      setRuns(await agentWorkspaceApi.listRuns(agentId))
    } catch {
      // ignore
    }
  }, [agentId])

  useEffect(() => {
    loadOverview()
    loadRuns()
    if (agentId) {
      agentActionApi.assignees(agentId).then(setAssignees).catch(() => {})
    }
  }, [loadOverview, loadRuns, agentId])

  const agent: AgentItem | null = overview?.agent || null
  const stats = overview?.stats
  // Older agents without any capability can use all of them
  const can = (id: string) => !agent?.capabilities?.length || agent.capabilities.includes(id)
  const nextRunAt = agent?.isActive ? agent.schedule?.nextRunAt : null
  // Why the rules of this agent do not work by themselves, or an empty list when they do
  const ruleProblems = !agent
    ? []
    : [
        !can('automate_workflows') && 'These rules are not used: turn on the "Automate workflows" capability in Settings.',
        !agent.isActive && 'This agent is inactive, so it does not run by itself.',
        agent.isActive && !nextRunAt && 'The rules are only checked when someone clicks Run Agent. To check them by themselves, set "Run automatically" in Settings.',
        overview?.emailReady === false && 'Emails cannot be sent yet: SMTP_USER and SMTP_PASS are missing on the server.',
      ].filter((text): text is string => Boolean(text))

  const handleRunAgent = async () => {
    if (!agentId || running) return
    setRunning(true)
    try {
      const run = await agentWorkspaceApi.run(agentId)
      toast.success(run.status === 'success' ? 'Agent run completed' : 'Agent run finished with errors')
      await Promise.all([loadOverview(), loadRuns()])
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to run agent')
    } finally {
      setRunning(false)
    }
  }

  const resolveApproval = async (runId: string, approvalId: string, decision: 'approve' | 'reject') => {
    if (!agentId) return
    setResolving(approvalId)
    try {
      const updated = await agentWorkspaceApi.resolveApproval(agentId, runId, approvalId, decision)
      setRuns((list) => list.map((r) => (r.id === updated.id ? updated : r)))
      toast.success(decision === 'approve' ? 'Approved and done' : 'Rejected')
      void loadOverview()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save your decision')
      void loadRuns()
    } finally {
      setResolving('')
    }
  }

  const handleAddRule = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!agentId || !ruleName.trim() || !ruleCondition.trim() || !ruleAction.trim()) return
    setSavingRule(true)
    try {
      const updatedAgent = await agentWorkspaceApi.addRule(agentId, {
        name: ruleName.trim(),
        condition: ruleCondition.trim(),
        action: ruleAction.trim(),
        assignedTo: ruleAssignedTo || null,
      })
      setOverview((prev) => (prev ? { ...prev, agent: updatedAgent } : prev))
      setRuleName('')
      setRuleCondition('')
      setRuleAction('')
      setRuleAssignedTo('')
      toast.success('Automation rule added')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to add rule')
    } finally {
      setSavingRule(false)
    }
  }

  const handleToggleRule = async (ruleId: string) => {
    if (!agentId) return
    try {
      const updatedAgent = await agentWorkspaceApi.toggleRule(agentId, ruleId)
      setOverview((prev) => (prev ? { ...prev, agent: updatedAgent } : prev))
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to update rule')
    }
  }

  const handleDeleteRule = async (ruleId: string) => {
    if (!agentId) return
    try {
      const updatedAgent = await agentWorkspaceApi.deleteRule(agentId, ruleId)
      setOverview((prev) => (prev ? { ...prev, agent: updatedAgent } : prev))
      toast.success('Automation rule removed')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to delete rule')
    }
  }

  const TABS: { key: WorkspaceTab; label: string; badge?: number }[] = [
    { key: 'overview', label: 'Overview' },
    { key: 'ask', label: 'Ask Agent' },
    { key: 'actions', label: 'Actions', badge: stats?.pendingActions },
    { key: 'automation', label: 'Automation', badge: agent?.automationRules?.length },
    { key: 'history', label: 'Run History', badge: stats?.totalRuns },
    { key: 'settings', label: 'Settings' },
  ]

  return (
    <AppLayout title={agent ? agent.name : 'Agent Workspace'}>
      <style>{chatCss}</style>
      <div style={{ display: 'flex', flexDirection: 'column', height: 'calc(100vh - 68px)', minHeight: 0, backgroundColor: 'var(--c-card)' }}>
        {/* Top Workspace Header (Single Line: Agent info left, Tabs right) */}
        <div style={{ padding: '12px 24px', borderBottom: `1px solid ${BORDER}`, backgroundColor: 'var(--c-card)', flexShrink: 0, display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
            <button
              type="button"
              onClick={() => window.location.assign('/intelligent-hub')}
              title="Back to Intelligent Hub"
              style={{
                height: 32,
                padding: '0 10px',
                borderRadius: 8,
                border: `1px solid ${BORDER}`,
                backgroundColor: 'var(--c-card)',
                color: NAVY,
                fontSize: 12,
                fontWeight: 600,
                cursor: 'pointer',
                flexShrink: 0,
              }}
            >
              ← Hub
            </button>
            <AgentAvatar size={34} radius={9} />
            <div style={{ minWidth: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <h2 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: NAVY }}>
                  {agent?.name || (loadingOverview ? 'Loading...' : 'Agent')}
                </h2>
                {agent && (
                  <span
                    style={{
                      padding: '2px 8px',
                      borderRadius: 999,
                      fontSize: 11,
                      fontWeight: 700,
                      backgroundColor: agent.isActive ? 'rgba(22,163,74,0.12)' : 'rgba(var(--c-text-rgb),0.08)',
                      color: agent.isActive ? '#15803D' : MUTED,
                    }}
                  >
                    {agent.isActive ? 'Active' : 'Inactive'}
                  </span>
                )}
                {agent?.executionMode && (
                  <span style={{ fontSize: 11, color: MUTED }}>
                    {MODE_LABEL[agent.executionMode] || agent.executionMode}
                  </span>
                )}
              </div>
              {agent?.description && (
                <p style={{ margin: '1px 0 0', fontSize: 11, color: MUTED, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: 360 }}>
                  {agent.description}
                </p>
              )}
            </div>
          </div>

          {/* 6 Tabs (same line) */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, overflowX: 'auto' }}>
            {TABS.map((t) => {
              const active = tab === t.key
              return (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => setTab(t.key)}
                  style={{
                    height: 32,
                    padding: '0 14px',
                    borderRadius: 999,
                    border: active ? 'none' : `1px solid ${BORDER}`,
                    backgroundColor: active ? 'var(--c-button)' : 'var(--c-card)',
                    color: active ? 'var(--c-button-ink)' : NAVY,
                    fontSize: 12,
                    fontWeight: 600,
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                    whiteSpace: 'nowrap',
                  }}
                >
                  <span>{t.label}</span>
                  {typeof t.badge === 'number' && t.badge > 0 && (
                    <span
                      style={{
                        padding: '1px 6px',
                        borderRadius: 999,
                        fontSize: 10,
                        backgroundColor: active ? ORANGE : ICE,
                        color: active ? '#FFFFFF' : NAVY,
                      }}
                    >
                      {t.badge}
                    </span>
                  )}
                </button>
              )
            })}
          </div>
        </div>

        {/* Tab Body */}
        <div style={{ flex: 1, minHeight: 0, overflowY: tab === 'ask' ? 'hidden' : 'auto' }}>
          {tab === 'overview' && (
            <div style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 18, width: '100%' }}>
              {/* 4 Real KPI Cards (Overview tab only) */}
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                {[
                  { label: 'Sources Connected', value: stats?.sourcesCount ?? 0, sub: 'Folders, APIs & Connectors', accent: BLUE, bg: 'rgba(var(--c-main-rgb),0.08)', icon: '🔗' },
                  { label: 'Agent Chats', value: stats?.totalChats ?? 0, sub: 'Conversations started', accent: NAVY, bg: 'rgba(var(--c-text-rgb),0.08)', icon: '💬' },
                  { label: 'Pending Actions', value: stats?.pendingActions ?? 0, sub: 'Awaiting review', accent: ORANGE, bg: 'rgba(var(--c-accent-rgb),0.1)', icon: '⏳' },
                  { label: 'Actions Completed', value: stats?.completedActions ?? 0, sub: 'Reviewed & closed', accent: '#15803D', bg: 'rgba(22,163,74,0.1)', icon: '✅' },
                ].map((kpi) => (
                  <div
                    key={kpi.label}
                    style={{
                      padding: '16px 18px',
                      borderRadius: 12,
                      border: `1px solid ${BORDER}`,
                      borderTop: `3px solid ${kpi.accent}`,
                      backgroundColor: 'var(--c-card)',
                      boxShadow: '0 4px 14px rgba(var(--c-dark-rgb), 0.04)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 6,
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <span style={{ fontSize: 12, fontWeight: 600, color: MUTED }}>{kpi.label}</span>
                      <span style={{ width: 28, height: 28, borderRadius: 8, backgroundColor: kpi.bg, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14 }}>
                        {kpi.icon}
                      </span>
                    </div>
                    <div style={{ fontSize: 26, fontWeight: 700, color: kpi.accent, lineHeight: 1.1 }}>{kpi.value}</div>
                    <div style={{ fontSize: 11, color: MUTED }}>{kpi.sub}</div>
                  </div>
                ))}
              </div>

              {/* 2-Column Main Overview Grid */}
              <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
                {/* Left 2 Columns: Objective + Latest Assessment */}
                <div className="flex flex-col gap-5 lg:col-span-2">
                  {/* Objective */}
                  <div style={{ padding: 20, borderRadius: 12, border: `1px solid ${BORDER}`, borderLeft: `4px solid ${BLUE}`, backgroundColor: 'var(--c-card)', boxShadow: '0 4px 14px rgba(var(--c-dark-rgb), 0.04)' }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
                      <span style={{ fontSize: 12, fontWeight: 700, color: NAVY, textTransform: 'uppercase', letterSpacing: 0.5 }}>
                        Agent Objective & Instructions
                      </span>
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                        {agent?.executionMode && (
                          <span style={{ padding: '2px 9px', borderRadius: 999, backgroundColor: 'var(--c-tint)', color: BLUE, fontSize: 11, fontWeight: 600 }}>
                            {MODE_LABEL[agent.executionMode] || agent.executionMode}
                          </span>
                        )}
                        <span style={{ padding: '2px 9px', borderRadius: 999, backgroundColor: ICE, color: NAVY, fontSize: 11, fontWeight: 600 }}>
                          {agent?.requireHumanApproval !== false ? 'Human Approval ON' : 'Auto-Execute'}
                        </span>
                      </div>
                    </div>
                    <div style={{ fontSize: 13, color: NAVY, marginTop: 10, lineHeight: 1.6, whiteSpace: 'pre-wrap' }}>
                      {agent?.instructions || agent?.description || 'No instructions configured.'}
                    </div>
                  </div>

                  {/* Latest Run Findings */}
                  <div style={{ padding: 20, borderRadius: 12, border: `1px solid ${BORDER}`, backgroundColor: 'var(--c-card)', boxShadow: '0 4px 14px rgba(var(--c-dark-rgb), 0.04)' }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 12 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span style={{ fontSize: 14, fontWeight: 700, color: NAVY }}>Latest Run Assessment</span>
                        {overview?.latestRun && (
                          <span
                            style={{
                              padding: '2px 8px',
                              borderRadius: 999,
                              fontSize: 10,
                              fontWeight: 700,
                              backgroundColor: overview.latestRun.status === 'success' ? 'rgba(22,163,74,0.12)' : 'rgba(220,38,38,0.12)',
                              color: overview.latestRun.status === 'success' ? '#15803D' : '#DC2626',
                            }}
                          >
                            {overview.latestRun.status === 'success' ? 'Success' : 'Error'}
                          </span>
                        )}
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        {overview?.latestRun && (
                          <span style={{ fontSize: 11, color: MUTED }}>
                            {fmtDate(overview.latestRun.createdAt)} · {overview.latestRun.durationMs} ms
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() => setTab('history')}
                          style={{ border: 'none', background: 'transparent', color: BLUE, fontSize: 12, fontWeight: 600, cursor: 'pointer' }}
                        >
                          Run History →
                        </button>
                      </div>
                    </div>
                    {overview?.latestRun ? (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                        {overview.latestRun.steps?.length > 0 && (
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                            {overview.latestRun.steps.map((s, i) => (
                              <span
                                key={i}
                                style={{ padding: '3px 9px', borderRadius: 999, backgroundColor: ICE, border: `1px solid ${BORDER}`, fontSize: 11, fontWeight: 600, color: NAVY }}
                              >
                                {s.icon} {s.label}
                              </span>
                            ))}
                          </div>
                        )}
                        <div style={{ padding: 14, borderRadius: 10, backgroundColor: ICE, fontSize: 13, color: NAVY, lineHeight: 1.6, whiteSpace: 'pre-wrap' }}>
                          {overview.latestRun.summary}
                        </div>
                      </div>
                    ) : (
                      <div style={{ padding: 18, borderRadius: 10, backgroundColor: ICE, fontSize: 13, color: MUTED }}>
                        No runs recorded yet. Open <strong>Run History</strong> and click <strong>▶ Run Agent</strong>, or chat in <strong>Ask Agent</strong>.
                      </div>
                    )}
                  </div>
                </div>

                {/* Right Column: Sources, Capabilities & Recent Actions */}
                <div className="flex flex-col gap-5">
                  {/* Knowledge Sources Snapshot */}
                  <div style={{ padding: 18, borderRadius: 12, border: `1px solid ${BORDER}`, backgroundColor: 'var(--c-card)', boxShadow: '0 4px 14px rgba(var(--c-dark-rgb), 0.04)' }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
                      <span style={{ fontSize: 14, fontWeight: 700, color: NAVY }}>Knowledge Sources</span>
                      <button
                        type="button"
                        onClick={() => setTab('settings')}
                        style={{ border: 'none', background: 'transparent', color: BLUE, fontSize: 12, fontWeight: 600, cursor: 'pointer' }}
                      >
                        Manage →
                      </button>
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                      {(agent?.folders || []).map((f) => (
                        <span key={f.id} style={{ padding: '4px 10px', borderRadius: 8, backgroundColor: 'var(--c-tint)', color: BLUE, fontSize: 12, fontWeight: 600 }}>
                          📁 {f.name}
                        </span>
                      ))}
                      {(agent?.customApis || []).map((a) => (
                        <span key={a.id} style={{ padding: '4px 10px', borderRadius: 8, backgroundColor: 'rgba(var(--c-accent-rgb),0.1)', color: ORANGE, fontSize: 12, fontWeight: 600 }}>
                          🔌 {a.name}
                        </span>
                      ))}
                      {(agent?.connectors || []).map((c) => (
                        <span key={c} style={{ padding: '4px 10px', borderRadius: 8, backgroundColor: ICE, color: NAVY, fontSize: 12, fontWeight: 600 }}>
                          🔗 {c.replace('google_', 'Google ')}
                        </span>
                      ))}
                      {(stats?.sourcesCount ?? 0) === 0 && (
                        <span style={{ fontSize: 12, color: MUTED }}>No sources attached.</span>
                      )}
                    </div>
                  </div>

                  {/* Capabilities */}
                  <div style={{ padding: 18, borderRadius: 12, border: `1px solid ${BORDER}`, backgroundColor: 'var(--c-card)', boxShadow: '0 4px 14px rgba(var(--c-dark-rgb), 0.04)' }}>
                    <div style={{ fontSize: 14, fontWeight: 700, color: NAVY, marginBottom: 10 }}>Enabled Capabilities</div>
                    {agent?.capabilities?.length ? (
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                        {agent.capabilities.map((c) => (
                          <span key={c} style={{ padding: '4px 10px', borderRadius: 999, backgroundColor: ICE, border: `1px solid ${BORDER}`, color: NAVY, fontSize: 11, fontWeight: 600 }}>
                            ✓ {capabilityName(agent, c)}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <span style={{ fontSize: 12, color: MUTED }}>Default Q&A capabilities</span>
                    )}
                  </div>

                  {/* Recent Actions */}
                  <div style={{ padding: 18, borderRadius: 12, border: `1px solid ${BORDER}`, backgroundColor: 'var(--c-card)', boxShadow: '0 4px 14px rgba(var(--c-dark-rgb), 0.04)' }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
                      <span style={{ fontSize: 14, fontWeight: 700, color: NAVY }}>Recent Actions</span>
                      <button
                        type="button"
                        onClick={() => setTab('actions')}
                        style={{ border: 'none', background: 'transparent', color: BLUE, fontSize: 12, fontWeight: 600, cursor: 'pointer' }}
                      >
                        View all →
                      </button>
                    </div>
                    {overview?.recentActions?.length ? (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                        {overview.recentActions.map((a) => (
                          <div
                            key={a.id}
                            onClick={() => setTab('actions')}
                            style={{
                              padding: '10px 12px',
                              borderRadius: 8,
                              border: `1px solid ${BORDER}`,
                              backgroundColor: ICE,
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              gap: 8,
                              cursor: 'pointer',
                            }}
                          >
                            <div style={{ minWidth: 0 }}>
                              <div style={{ fontSize: 12, fontWeight: 600, color: NAVY, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{a.title}</div>
                              <div style={{ fontSize: 11, color: MUTED }}>
                                {a.assignedByName} → {a.assignedToName}
                              </div>
                            </div>
                            <span
                              style={{
                                padding: '2px 8px',
                                borderRadius: 999,
                                fontSize: 10,
                                fontWeight: 700,
                                backgroundColor: a.status === 'completed' ? 'rgba(22,163,74,0.12)' : 'rgba(var(--c-accent-rgb),0.14)',
                                color: a.status === 'completed' ? '#15803D' : ORANGE,
                                flexShrink: 0,
                              }}
                            >
                              {a.status === 'completed' ? 'Completed' : 'Pending'}
                            </span>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div style={{ fontSize: 12, color: MUTED }}>No actions assigned yet.</div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {tab === 'ask' && (
            <div style={{ height: '100%', minHeight: 0 }}>
              <ChatOption1 chat={chat} agent={agent} agentName={agent?.name || 'Agent'} />
            </div>
          )}

          {tab === 'actions' && (
            <AgentActionsPanel
              agentId={agent?.id}
              agentName={agent?.name || 'Agent'}
              onBack={() => setTab('overview')}
              onCountChange={loadOverview}
            />
          )}

          {tab === 'automation' && (
            <div style={{ minHeight: '100%', boxSizing: 'border-box', padding: 24, display: 'flex', flexDirection: 'column', gap: 18, width: '100%' }}>
              <div>
                <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: NAVY }}>Automation Rules</h3>
                <p style={{ margin: '4px 0 0', fontSize: 12, color: MUTED }}>
                  Checked at every run. When a condition is met, the task is assigned. Without a person to assign to, the creator gets an email.
                </p>
                {nextRunAt && (
                  <p style={{ margin: '6px 0 0', fontSize: 12, fontWeight: 600, color: NAVY }}>
                    {agent?.schedule && scheduleText(agent.schedule)}. Next run: {formatTime(nextRunAt)}
                  </p>
                )}
              </div>
              {ruleProblems.length > 0 && (
                <div role="note" style={{ padding: '10px 14px', borderRadius: 8, border: '1px solid rgba(180, 83, 9, 0.35)', backgroundColor: 'rgba(245, 158, 11, 0.1)', color: '#B45309', fontSize: 13, lineHeight: 1.6 }}>
                  {ruleProblems.map((text) => (
                    <div key={text}>{text}</div>
                  ))}
                </div>
              )}

              {agent?.canManage && (
                <form
                  onSubmit={handleAddRule}
                  style={{
                    padding: 16,
                    borderRadius: 12,
                    border: `1px solid ${BORDER}`,
                    backgroundColor: ICE,
                    display: 'grid',
                    gap: 10,
                  }}
                >
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    <input
                      value={ruleName}
                      onChange={(e) => setRuleName(e.target.value)}
                      required
                      placeholder="Rule name (e.g. Heavy Rain Alert)"
                      style={{ height: 36, padding: '0 10px', borderRadius: 8, border: `1px solid ${BORDER}`, backgroundColor: 'var(--c-card)', color: NAVY, fontSize: 13, outline: 'none' }}
                    />
                    <input
                      value={ruleCondition}
                      onChange={(e) => setRuleCondition(e.target.value)}
                      required
                      placeholder="Condition (e.g. Rainfall > 20mm)"
                      style={{ height: 36, padding: '0 10px', borderRadius: 8, border: `1px solid ${BORDER}`, backgroundColor: 'var(--c-card)', color: NAVY, fontSize: 13, outline: 'none' }}
                    />
                    <input
                      value={ruleAction}
                      onChange={(e) => setRuleAction(e.target.value)}
                      required
                      placeholder="Action (e.g. Propose drainage inspection)"
                      style={{ height: 36, padding: '0 10px', borderRadius: 8, border: `1px solid ${BORDER}`, backgroundColor: 'var(--c-card)', color: NAVY, fontSize: 13, outline: 'none' }}
                    />
                    <div style={{ position: 'relative' }}>
                      <button
                        type="button"
                        onClick={() => setAssignMenuOpen((v) => !v)}
                        style={{
                          width: '100%',
                          height: 36,
                          padding: '0 10px',
                          borderRadius: 8,
                          border: `1px solid ${assignMenuOpen ? BLUE : BORDER}`,
                          backgroundColor: 'var(--c-card)',
                          color: ruleAssignedTo ? NAVY : MUTED,
                          fontSize: 13,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: 8,
                          cursor: 'pointer',
                        }}
                      >
                        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {ruleAssignedTo
                            ? assignees.find((u) => u.id === ruleAssignedTo)?.userName ||
                              assignees.find((u) => u.id === ruleAssignedTo)?.email ||
                              'Assign To'
                            : 'Assign To (Optional)'}
                        </span>
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                          <path d="m6 9 6 6 6-6" />
                        </svg>
                      </button>
                      {assignMenuOpen && (
                        <div
                          style={{
                            position: 'absolute',
                            top: 40,
                            left: 0,
                            right: 0,
                            zIndex: 30,
                            maxHeight: 200,
                            overflowY: 'auto',
                            borderRadius: 8,
                            border: `1px solid ${BORDER}`,
                            backgroundColor: 'var(--c-card)',
                            boxShadow: '0 12px 28px rgba(var(--c-dark-rgb), 0.14)',
                            padding: 4,
                          }}
                        >
                          <button
                            type="button"
                            onClick={() => {
                              setRuleAssignedTo('')
                              setAssignMenuOpen(false)
                            }}
                            style={{
                              width: '100%',
                              padding: '7px 10px',
                              border: 'none',
                              borderRadius: 6,
                              backgroundColor: !ruleAssignedTo ? 'var(--c-tint)' : 'transparent',
                              color: !ruleAssignedTo ? BLUE : MUTED,
                              fontSize: 12,
                              fontWeight: !ruleAssignedTo ? 600 : 500,
                              textAlign: 'left',
                              cursor: 'pointer',
                            }}
                          >
                            No Assignee (Optional)
                          </button>
                          {assignees.map((u) => {
                            const selected = ruleAssignedTo === u.id
                            return (
                              <button
                                key={u.id}
                                type="button"
                                onClick={() => {
                                  setRuleAssignedTo(u.id)
                                  setAssignMenuOpen(false)
                                }}
                                style={{
                                  width: '100%',
                                  padding: '7px 10px',
                                  border: 'none',
                                  borderRadius: 6,
                                  backgroundColor: selected ? 'var(--c-tint)' : 'transparent',
                                  color: selected ? BLUE : NAVY,
                                  fontSize: 12,
                                  fontWeight: selected ? 600 : 500,
                                  textAlign: 'left',
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'space-between',
                                  cursor: 'pointer',
                                }}
                              >
                                <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                  {u.userName || u.email}
                                </span>
                                {selected && <span>✓</span>}
                              </button>
                            )
                          })}
                        </div>
                      )}
                    </div>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                    <button
                      type="submit"
                      disabled={savingRule}
                      style={{ height: 34, padding: '0 16px', borderRadius: 8, border: 'none', backgroundColor: BLUE, color: 'var(--c-button-ink)', fontSize: 12, fontWeight: 600, cursor: 'pointer' }}
                    >
                      {savingRule ? 'Adding...' : '+ Add Rule'}
                    </button>
                  </div>
                </form>
              )}

              {!agent?.automationRules?.length ? (
                <EmptyState>No automation rules configured yet.</EmptyState>
              ) : (
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                  {agent.automationRules.map((rule) => (
                    <div
                      key={rule.id}
                      style={{
                        padding: 16,
                        borderRadius: 12,
                        border: `1px solid ${BORDER}`,
                        backgroundColor: 'var(--c-card)',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 8,
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
                        <span style={{ fontSize: 14, fontWeight: 700, color: NAVY }}>{rule.name}</span>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <button
                            type="button"
                            disabled={!agent.canManage}
                            onClick={() => handleToggleRule(rule.id)}
                            style={{
                              padding: '3px 10px',
                              borderRadius: 999,
                              border: 'none',
                              backgroundColor: rule.enabled ? 'rgba(22,163,74,0.12)' : 'rgba(var(--c-text-rgb),0.08)',
                              color: rule.enabled ? '#15803D' : MUTED,
                              fontSize: 11,
                              fontWeight: 700,
                              cursor: agent.canManage ? 'pointer' : 'default',
                            }}
                          >
                            {rule.enabled ? 'Enabled' : 'Disabled'}
                          </button>
                          {agent.canManage && (
                            <button
                              type="button"
                              onClick={() => handleDeleteRule(rule.id)}
                              style={{ padding: '3px 8px', borderRadius: 6, border: '1px solid rgba(220,38,38,0.3)', backgroundColor: 'var(--c-card)', color: '#DC2626', fontSize: 11, fontWeight: 600, cursor: 'pointer' }}
                            >
                              Delete
                            </button>
                          )}
                        </div>
                      </div>
                      <div style={{ fontSize: 12, color: MUTED }}>Condition: <strong style={{ color: NAVY }}>{rule.condition}</strong></div>
                      <div style={{ fontSize: 12, color: MUTED }}>Action: <strong style={{ color: NAVY }}>{rule.action}</strong></div>
                      {rule.assignedTo && (
                        <div style={{ fontSize: 12, color: MUTED }}>
                          Assign To: <strong style={{ color: BLUE }}>{rule.assignedTo.userName || rule.assignedTo.email}</strong>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === 'history' && (
            <div style={{ minHeight: '100%', boxSizing: 'border-box', padding: 24, display: 'flex', flexDirection: 'column', gap: 14, width: '100%' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
                <div>
                  <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: NAVY }}>Run History</h3>
                  <p style={{ margin: '2px 0 0', fontSize: 12, color: MUTED }}>
                    Execution logs and live assessments across all connected sources.
                  </p>
                </div>
                <button
                  type="button"
                  disabled={running || !agent}
                  onClick={handleRunAgent}
                  style={{
                    height: 36,
                    padding: '0 16px',
                    borderRadius: 8,
                    border: 'none',
                    backgroundColor: BLUE,
                    color: 'var(--c-button-ink)',
                    fontSize: 13,
                    fontWeight: 600,
                    cursor: running ? 'not-allowed' : 'pointer',
                    opacity: running ? 0.75 : 1,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                  }}
                >
                  <span>▶</span>
                  <span>{running ? 'Running Agent...' : 'Run Agent'}</span>
                </button>
              </div>
              {runs.length === 0 ? (
                <EmptyState>
                  No execution logs yet. Click <strong>▶ Run Agent</strong> to trigger the first run.
                </EmptyState>
              ) : (
                runs.map((r) => (
                  <div
                    key={r.id}
                    style={{
                      padding: 16,
                      borderRadius: 12,
                      border: `1px solid ${BORDER}`,
                      backgroundColor: 'var(--c-card)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 8,
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span
                          style={{
                            padding: '2px 8px',
                            borderRadius: 999,
                            fontSize: 11,
                            fontWeight: 700,
                            backgroundColor: r.status === 'success' ? 'rgba(22,163,74,0.12)' : 'rgba(220,38,38,0.12)',
                            color: r.status === 'success' ? '#15803D' : '#DC2626',
                          }}
                        >
                          {r.status === 'success' ? 'Success' : 'Error'}
                        </span>
                        <span style={{ fontSize: 12, color: MUTED }}>
                          {r.trigger === 'schedule' ? 'Automatic run for' : 'Triggered by'} <strong style={{ color: NAVY }}>{r.triggeredBy?.userName || r.triggeredBy?.email || 'User'}</strong> · {r.durationMs} ms
                        </span>
                      </div>
                      <span style={{ fontSize: 11, color: MUTED }}>{fmtDate(r.createdAt)}</span>
                    </div>
                    {r.steps?.length > 0 && (
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                        {r.steps.map((s, i) => (
                          <span key={i} title={s.detail} style={{ padding: '2px 8px', borderRadius: 999, backgroundColor: ICE, border: `1px solid ${BORDER}`, fontSize: 11, fontWeight: 600, color: NAVY }}>
                            {s.icon} {s.label}
                          </span>
                        ))}
                      </div>
                    )}
                    <div style={{ fontSize: 13, color: NAVY, lineHeight: 1.55, whiteSpace: 'pre-wrap' }}>{r.summary}</div>
                    {r.approvals?.map((a) => (
                      <div key={a.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10, padding: '10px 12px', borderRadius: 8, border: `1px solid ${BORDER}`, backgroundColor: ICE, fontSize: 13, color: NAVY }}>
                        <span style={{ flex: '1 1 260px', minWidth: 0, overflowWrap: 'anywhere' }}>{a.summary}</span>
                        {a.status === 'pending' && agent?.canManage ? (
                          <span style={{ display: 'flex', gap: 8 }}>
                            <button type="button" disabled={Boolean(resolving)} onClick={() => resolveApproval(r.id, a.id, 'approve')} style={{ height: 30, padding: '0 12px', borderRadius: 6, border: 0, backgroundColor: '#15803D', color: '#FFFFFF', fontSize: 12, fontWeight: 600, cursor: 'pointer', opacity: resolving ? 0.6 : 1 }}>
                              Approve
                            </button>
                            <button type="button" disabled={Boolean(resolving)} onClick={() => resolveApproval(r.id, a.id, 'reject')} style={{ height: 30, padding: '0 12px', borderRadius: 6, border: '1px solid rgba(220, 38, 38, 0.35)', backgroundColor: 'var(--c-card)', color: '#C62828', fontSize: 12, fontWeight: 600, cursor: 'pointer', opacity: resolving ? 0.6 : 1 }}>
                              Reject
                            </button>
                          </span>
                        ) : (
                          <strong style={{ fontSize: 12, color: a.status === 'approved' ? '#15803D' : a.status === 'rejected' ? '#C62828' : '#B45309' }}>
                            {a.status === 'approved' ? 'Approved' : a.status === 'rejected' ? 'Rejected' : 'Waiting for approval'}
                          </strong>
                        )}
                      </div>
                    ))}
                  </div>
                ))
              )}
            </div>
          )}

          {tab === 'settings' && agent && (
            <div style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 16, width: '100%' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: NAVY }}>Agent Configuration</h3>
                {agent.canManage && (
                  <button
                    type="button"
                    onClick={() => window.location.assign(`/intelligent-hub/create?id=${agent.id}`)}
                    style={{ height: 34, padding: '0 14px', borderRadius: 8, border: 'none', backgroundColor: BLUE, color: 'var(--c-button-ink)', fontSize: 12, fontWeight: 600, cursor: 'pointer' }}
                  >
                    Edit Agent Settings
                  </button>
                )}
              </div>

              <div style={{ padding: 16, borderRadius: 12, border: `1px solid ${BORDER}`, backgroundColor: ICE, display: 'flex', flexDirection: 'column', gap: 10, fontSize: 13 }}>
                <div><strong>Owner:</strong> {agent.ownerName || '-'}</div>
                <div><strong>Execution Mode:</strong> {MODE_LABEL[agent.executionMode || 'hybrid'] || agent.executionMode}</div>
                <div><strong>Run automatically:</strong> {agent.schedule && nextRunAt ? `${scheduleText(agent.schedule)}. Next run: ${formatTime(nextRunAt)}` : 'Off'}</div>
                <div><strong>Human Approval:</strong> {agent.requireHumanApproval !== false ? 'Required for sensitive actions' : 'Auto-execute'}</div>
                <div><strong>Connectors:</strong> {agent.connectors.length ? agent.connectors.join(', ') : 'None'}</div>
                <div><strong>Document Folders:</strong> {agent.folders?.length ? agent.folders.map((f) => f.name).join(', ') : 'None'}</div>
                <div><strong>Custom APIs:</strong> {agent.customApis.length ? agent.customApis.map((a) => a.name).join(', ') : 'None'}</div>
                <div>
                  <strong>Capabilities:</strong>{' '}
                  {agent.capabilities?.length ? agent.capabilities.map((c) => capabilityName(agent, c)).join(', ') : 'All'}
                </div>
                <div>
                  <strong>Shared With:</strong>{' '}
                  {agent.allowedUsers.length ? agent.allowedUsers.map((u) => u.userName || u.email).join(', ') : 'Creator & Superadmins only'}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </AppLayout>
  )
}

export default AgentChat

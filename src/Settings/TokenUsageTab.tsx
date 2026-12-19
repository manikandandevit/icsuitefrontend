import { useEffect, useState } from 'react'
import { agentApi, type AgentItem } from '../api/agentApi'
import { toast } from '../components/Toast'
import AgentUserUsage from './AgentUserUsage'
import { formatTime } from './formatTime'
import EmptyState from '../components/EmptyState'

const NAVY = 'var(--c-text)'

const css = `
.tu-row { transition: border-color .15s, box-shadow .15s; }
.tu-row:hover, .tu-row:focus-visible { border-color: var(--c-main-ink) !important; box-shadow: 0 4px 14px rgba(var(--c-dark-rgb), 0.1); outline: none; }
`

// Token totals per agent. Click an agent to see who used it.
function TokenUsageTab() {
  const [agents, setAgents] = useState<AgentItem[]>([])
  const [loading, setLoading] = useState(true)
  const [openId, setOpenId] = useState('')

  useEffect(() => {
    agentApi
      .list()
      .then(setAgents)
      .catch((err) => toast.error(err instanceof Error ? err.message : 'Failed to load token usage'))
      .finally(() => setLoading(false))
  }, [])

  const openAgent = agents.find((a) => a.id === openId)
  if (openAgent) return <AgentUserUsage agent={openAgent} onBack={() => setOpenId('')} />

  const totalAllTokens = agents.reduce((sum, a) => sum + (a.tokenUsage?.totalTokens || 0), 0)
  const totalPrompt = agents.reduce((s, a) => s + (a.tokenUsage?.promptTokens || 0), 0)
  const totalCompletion = agents.reduce((s, a) => s + (a.tokenUsage?.completionTokens || 0), 0)
  const sortedAgents = [...agents].sort(
    (a, b) => (b.tokenUsage?.totalTokens || 0) - (a.tokenUsage?.totalTokens || 0)
  )
  const topAgent = sortedAgents[0]
  const topPct =
    totalAllTokens > 0 && topAgent
      ? Math.round(((topAgent.tokenUsage?.totalTokens || 0) / totalAllTokens) * 100)
      : 0
  const promptPct = totalAllTokens > 0 ? Math.round((totalPrompt / totalAllTokens) * 100) : 0

  return (
    <div
      style={{
        flex: 1,
        display: 'flex',
        flexDirection: 'column',
        gap: 20,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
        <div>
          <h3 style={{ margin: 0, fontSize: 17, fontWeight: 700, color: NAVY }}>Agent Token Usage</h3>
          <p style={{ margin: '4px 0 0', fontSize: 12, color: 'rgba(var(--c-text-rgb), 0.65)' }}>
            Cumulative AI tokens consumed across chats and automated runs.
          </p>
        </div>
        <span
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
            padding: '6px 14px',
            borderRadius: 999,
            fontSize: 12,
            fontWeight: 700,
            color: 'var(--c-main-ink)',
            backgroundColor: 'rgba(var(--c-main-rgb), 0.08)',
            border: '1px solid rgba(var(--c-main-rgb), 0.2)',
          }}
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
          </svg>
          {totalAllTokens.toLocaleString()} Total Tokens
        </span>
      </div>

      {/* 3 KPI Summary Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 14 }}>
        <div
          style={{
            padding: '16px 18px',
            borderRadius: 6,
            background: 'linear-gradient(135deg, var(--c-dark) 0%, var(--c-dark-2) 100%)',
            color: '#FFFFFF',
            display: 'flex',
            flexDirection: 'column',
            gap: 6,
          }}
        >
          <span style={{ fontSize: 11, fontWeight: 600, textTransform: 'uppercase', letterSpacing: 0.5, opacity: 0.8 }}>
            Cumulative Consumption
          </span>
          <span style={{ fontSize: 24, fontWeight: 800, letterSpacing: -0.5 }}>
            {totalAllTokens.toLocaleString()}
          </span>
          <span style={{ fontSize: 12, opacity: 0.78 }}>
            Across {agents.length} {agents.length === 1 ? 'agent' : 'agents'}
          </span>
        </div>

        <div
          style={{
            padding: '16px 18px',
            borderRadius: 6,
            border: '1px solid rgba(var(--c-text-rgb), 0.12)',
            backgroundColor: 'var(--c-tint-2)',
            display: 'flex',
            flexDirection: 'column',
            gap: 8,
          }}
        >
          <span style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: 0.5, color: 'rgba(var(--c-text-rgb), 0.6)' }}>
            Input vs Output
          </span>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, fontWeight: 700, color: NAVY }}>
            <span>In: {totalPrompt.toLocaleString()}</span>
            <span style={{ color: 'var(--c-main-ink)' }}>Out: {totalCompletion.toLocaleString()}</span>
          </div>
          <div style={{ height: 7, borderRadius: 999, backgroundColor: 'rgba(var(--c-main-rgb), 0.18)', overflow: 'hidden' }}>
            <div style={{ width: `${promptPct}%`, height: '100%', backgroundColor: 'var(--c-dark)', borderRadius: 999 }} />
          </div>
        </div>

        <div
          style={{
            padding: '16px 18px',
            borderRadius: 6,
            border: '1px solid rgba(var(--c-text-rgb), 0.12)',
            backgroundColor: 'var(--c-tint-2)',
            display: 'flex',
            flexDirection: 'column',
            gap: 6,
          }}
        >
          <span style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: 0.5, color: 'rgba(var(--c-text-rgb), 0.6)' }}>
            Top Agent
          </span>
          <span style={{ fontSize: 16, fontWeight: 700, color: NAVY, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            {topAgent && (topAgent.tokenUsage?.totalTokens || 0) > 0 ? topAgent.name : 'No usage yet'}
          </span>
          <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--c-main-ink)' }}>
            {topAgent && totalAllTokens > 0
              ? `${(topAgent.tokenUsage?.totalTokens || 0).toLocaleString()} tokens (${topPct}% share)`
              : 'Run an agent to track usage'}
          </span>
        </div>
      </div>

      <style>{css}</style>
      {/* Agent Breakdown */}
      {agents.length === 0 ? (
        <EmptyState>{loading ? 'Loading token usage...' : 'No agents created yet.'}</EmptyState>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {sortedAgents.map((a) => {
            const u = a.tokenUsage
            const total = u?.totalTokens || 0
            const sharePct = totalAllTokens > 0 ? Math.round((total / totalAllTokens) * 100) : 0
            return (
              <button
                key={a.id}
                type="button"
                className="tu-row"
                onClick={() => setOpenId(a.id)}
                aria-label={`${a.name}: view usage by user`}
                style={{
                  width: '100%',
                  textAlign: 'left',
                  cursor: 'pointer',
                  padding: '14px 16px',
                  borderRadius: 6,
                  border: '1px solid rgba(var(--c-text-rgb), 0.11)',
                  backgroundColor: 'var(--c-card)',
                  display: 'grid',
                  gridTemplateColumns: 'minmax(180px, 1.5fr) minmax(160px, 1.2fr) minmax(160px, 1fr) 110px',
                  alignItems: 'center',
                  gap: 14,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                  <div
                    style={{
                      width: 34,
                      height: 34,
                      borderRadius: 6,
                      backgroundColor: 'rgba(var(--c-main-rgb), 0.09)',
                      color: 'var(--c-main-ink)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: 13,
                      fontWeight: 800,
                      flexShrink: 0,
                    }}
                  >
                    {a.name.slice(0, 2).toUpperCase()}
                  </div>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: 14, fontWeight: 700, color: NAVY, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {a.name}
                    </div>
                    <div style={{ fontSize: 11, color: 'rgba(var(--c-text-rgb), 0.6)' }}>
                      Input {(u?.promptTokens || 0).toLocaleString()} · Output {(u?.completionTokens || 0).toLocaleString()}
                    </div>
                  </div>
                </div>

                <div>
                  {u?.lastProvider ? (
                    <span
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 6,
                        padding: '4px 10px',
                        borderRadius: 999,
                        fontSize: 11,
                        fontWeight: 600,
                        color: NAVY,
                        backgroundColor: 'rgba(var(--c-text-rgb), 0.06)',
                      }}
                    >
                      <span style={{ width: 6, height: 6, borderRadius: '50%', backgroundColor: '#16A34A' }} />
                      {u.lastProvider.toUpperCase()} · {u.lastModel || '—'}
                    </span>
                  ) : (
                    <span style={{ fontSize: 12, color: 'rgba(var(--c-text-rgb), 0.45)' }}>Not run yet</span>
                  )}
                  {u?.lastUsedAt && (
                    <div style={{ marginTop: 4, fontSize: 11, color: 'rgba(var(--c-text-rgb), 0.6)' }}>Last used {formatTime(u.lastUsedAt)}</div>
                  )}
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <div style={{ flex: 1, height: 6, borderRadius: 999, backgroundColor: 'rgba(var(--c-text-rgb), 0.08)', overflow: 'hidden' }}>
                    <div
                      style={{
                        width: `${sharePct}%`,
                        height: '100%',
                        background: 'linear-gradient(90deg, var(--c-main), var(--c-main-light))',
                        borderRadius: 999,
                      }}
                    />
                  </div>
                  <span style={{ fontSize: 11, fontWeight: 600, color: 'rgba(var(--c-text-rgb), 0.65)', width: 32, textAlign: 'right' }}>
                    {sharePct}%
                  </span>
                </div>

                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontSize: 15, fontWeight: 800, color: NAVY }}>{total.toLocaleString()}</div>
                  <div style={{ fontSize: 10, fontWeight: 600, color: 'rgba(var(--c-text-rgb), 0.55)', textTransform: 'uppercase' }}>
                    tokens
                  </div>
                </div>
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}

export default TokenUsageTab

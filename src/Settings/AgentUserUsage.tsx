import { useEffect, useState, type CSSProperties } from 'react'
import { agentApi, type AgentItem, type AgentUserTokens } from '../api/agentApi'
import { formatTime } from './formatTime'

const NAVY = 'var(--c-dark)'
const MUTED = 'rgba(var(--c-dark-rgb), 0.65)'
const cell: CSSProperties = { padding: '12px 16px', textAlign: 'left' }
const number: CSSProperties = { ...cell, textAlign: 'right', fontVariantNumeric: 'tabular-nums' }

// One agent: its input and output tokens, then the same per user
function AgentUserUsage({ agent, onBack }: { agent: AgentItem; onBack: () => void }) {
  const [users, setUsers] = useState<AgentUserTokens[]>([])
  const [earlierUsedAt, setEarlierUsedAt] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    agentApi
      .tokenUsage(agent.id)
      .then((res) => {
        setUsers(res.users)
        setEarlierUsedAt(res.earlierUsedAt)
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load user usage'))
      .finally(() => setLoading(false))
  }, [agent.id])

  const input = agent.tokenUsage?.promptTokens || 0
  const output = agent.tokenUsage?.completionTokens || 0
  const total = agent.tokenUsage?.totalTokens || 0

  // Tokens used before usage was saved per user cannot be linked to anyone
  const sum = (key: 'promptTokens' | 'completionTokens' | 'totalTokens') => users.reduce((s, u) => s + u[key], 0)
  const earlier = agent.canManage ? total - sum('totalTokens') : 0
  const rows = [
    ...users,
    ...(earlier > 0
      ? [
          {
            id: 'earlier',
            userName: 'Earlier usage',
            email: 'User not recorded',
            promptTokens: Math.max(0, input - sum('promptTokens')),
            completionTokens: Math.max(0, output - sum('completionTokens')),
            totalTokens: earlier,
            lastUsedAt: earlierUsedAt,
          },
        ]
      : []),
  ]

  const message = loading ? 'Loading user usage...' : error || (rows.length === 0 ? 'No one has used this agent yet.' : '')

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
        <button
          type="button"
          onClick={onBack}
          aria-label="Back to all agents"
          style={{ width: 38, height: 38, flexShrink: 0, borderRadius: 6, border: '1px solid rgba(var(--c-dark-rgb), 0.18)', backgroundColor: '#FFFFFF', color: NAVY, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
        >
          <svg viewBox="0 0 24 24" width={18} height={18} fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M15 18l-6-6 6-6" />
          </svg>
        </button>
        <div style={{ minWidth: 0 }}>
          <h3 style={{ margin: 0, fontSize: 17, fontWeight: 700, color: NAVY, wordBreak: 'break-word' }}>{agent.name}</h3>
          <p style={{ margin: '2px 0 0', fontSize: 12, color: MUTED }}>
            {agent.tokenUsage?.lastProvider ? `${agent.tokenUsage.lastProvider.toUpperCase()} · ${agent.tokenUsage.lastModel}` : 'Not run yet'}
          </p>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 14 }}>
        {[
          { label: 'Input tokens', value: input },
          { label: 'Output tokens', value: output },
          { label: 'Total tokens', value: total, strong: true },
        ].map((c) => (
          <div
            key={c.label}
            style={{
              padding: '16px 18px',
              borderRadius: 6,
              border: '1px solid rgba(var(--c-dark-rgb), 0.12)',
              backgroundColor: c.strong ? NAVY : 'var(--c-tint-2)',
              color: c.strong ? '#FFFFFF' : NAVY,
              display: 'flex',
              flexDirection: 'column',
              gap: 4,
            }}
          >
            <span style={{ fontSize: 12, fontWeight: 600, opacity: 0.8 }}>{c.label}</span>
            <span style={{ fontSize: 24, fontWeight: 800 }}>{c.value.toLocaleString()}</span>
          </div>
        ))}
      </div>

      <div>
        <h4 style={{ margin: '0 0 10px', fontSize: 14, fontWeight: 700, color: NAVY }}>Usage by user</h4>
        {message ? (
          <div role="status" style={{ padding: 20, borderRadius: 6, border: '1px dashed rgba(var(--c-dark-rgb), 0.22)', fontSize: 13, textAlign: 'center', color: error ? '#C62828' : MUTED }}>
            {message}
          </div>
        ) : (
          <div style={{ overflowX: 'auto', border: '1px solid rgba(var(--c-dark-rgb), 0.14)', borderRadius: 6 }}>
            <table style={{ width: '100%', minWidth: 640, borderCollapse: 'collapse', fontSize: 13, color: NAVY }}>
              <thead>
                <tr style={{ backgroundColor: 'var(--c-tint-2)', fontSize: 12 }}>
                  <th scope="col" style={cell}>User</th>
                  <th scope="col" style={number}>Input</th>
                  <th scope="col" style={number}>Output</th>
                  <th scope="col" style={number}>Total</th>
                  <th scope="col" style={cell}>Last used</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((u) => (
                  <tr key={u.id} style={{ borderTop: '1px solid rgba(var(--c-dark-rgb), 0.1)' }}>
                    <td style={cell}>
                      <div style={{ fontWeight: 700 }}>{u.userName}</div>
                      <div style={{ fontSize: 12, color: MUTED }}>{u.email}</div>
                    </td>
                    <td style={number}>{u.promptTokens.toLocaleString()}</td>
                    <td style={number}>{u.completionTokens.toLocaleString()}</td>
                    <td style={{ ...number, fontWeight: 800 }}>{u.totalTokens.toLocaleString()}</td>
                    <td style={{ ...cell, color: MUTED, whiteSpace: 'nowrap' }}>
                      {u.lastUsedAt ? formatTime(u.lastUsedAt) : '-'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}

export default AgentUserUsage

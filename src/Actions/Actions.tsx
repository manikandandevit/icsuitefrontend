import { useEffect, useMemo, useState, type CSSProperties } from 'react'
import AppLayout from '../Layout/AppLayout'
import { agentActionApi, type AgentActionRow, type AgentUser } from '../api/agentApi'
import Dropdown from '../components/Dropdown'
import DueDate from '../components/DueDate'
import EmptyState from '../components/EmptyState'
import { StatCards, StatIcon } from '../IntelligentHub/HubStats'
import { formatTime } from '../Settings/formatTime'
import ActionDetails, { KIND_LABELS, StatusLabel } from './ActionDetails'

const NAVY = 'var(--c-text)'
const MUTED = 'rgba(var(--c-text-rgb), 0.65)'
const BORDER = '1px solid rgba(var(--c-text-rgb), 0.14)'
const PAGE_SIZE = 8
const ALL = 'all'

const cell: CSSProperties = { padding: '12px 14px', textAlign: 'left', verticalAlign: 'middle' }
const button: CSSProperties = { height: 30, padding: '0 12px', borderRadius: 6, fontSize: 12, fontWeight: 600, cursor: 'pointer', whiteSpace: 'nowrap' }

const ICONS = {
  robot: 'M12 3v3M5 9a3 3 0 0 1 3-3h8a3 3 0 0 1 3 3v7a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3V9ZM9.5 12h.01M14.5 12h.01M9.5 15.5h5',
  list: 'M9 5h11M9 12h11M9 19h11M4 5h.01M4 12h.01M4 19h.01',
  clock: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM12 7v5l3 2',
  check: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM8 12.5l2.5 2.5L16 9.5',
}

const STATUSES = [
  { value: ALL, label: 'All status' },
  { value: 'pending', label: 'Pending' },
  { value: 'completed', label: 'Completed' },
]

const nameOf = (user: AgentUser | null) => user?.userName || user?.email || 'Deleted user'

// Work assigned in all agents. This page is only for reading.
function Actions() {
  const [agents, setAgents] = useState<{ id: string; name: string }[]>([])
  const [actions, setActions] = useState<AgentActionRow[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [agentId, setAgentId] = useState(ALL)
  const [userId, setUserId] = useState(ALL)
  const [status, setStatus] = useState(ALL)
  const [page, setPage] = useState(1)
  const [opened, setOpened] = useState<AgentActionRow | null>(null)

  useEffect(() => {
    agentActionApi
      .listAll()
      .then((data) => {
        setAgents(data.agents)
        setActions(data.actions)
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load actions'))
      .finally(() => setLoading(false))
  }, [])

  const agentOptions = [{ value: ALL, label: 'All agents' }, ...agents.map((a) => ({ value: a.id, label: a.name }))]
  // Everyone who assigned work or has work assigned to them
  const userOptions = useMemo(() => {
    const users = new Map(actions.flatMap((a) => [a.assignedBy, a.assignedTo].flatMap((u) => (u ? [[u.id, nameOf(u)] as const] : []))))
    const sorted = [...users].sort((a, b) => a[1].localeCompare(b[1]))
    return [{ value: ALL, label: 'All users' }, ...sorted.map(([value, label]) => ({ value, label }))]
  }, [actions])

  // The cards follow the agent and user filter
  const inScope = actions.filter((a) => (agentId === ALL || a.agentId === agentId) && (userId === ALL || a.assignedTo?.id === userId || a.assignedBy?.id === userId))
  const pending = inScope.filter((a) => a.status === 'pending').length
  const stats = [
    { label: 'Total Agents', value: agents.length, hint: 'Agents you can see', accent: 'var(--c-dark-2)', icon: <StatIcon d={ICONS.robot} color="var(--c-dark-2)" /> },
    { label: 'Total Actions', value: inScope.length, hint: 'Assigned work', accent: 'var(--c-main)', icon: <StatIcon d={ICONS.list} color="var(--c-main)" /> },
    { label: 'Pending', value: pending, hint: 'Not done yet', accent: '#D97706', icon: <StatIcon d={ICONS.clock} color="#B45309" /> },
    { label: 'Completed', value: inScope.length - pending, hint: 'Done', accent: '#2E7D32', icon: <StatIcon d={ICONS.check} color="#2E7D32" /> },
  ]

  const words = search.trim().toLowerCase()
  const shown = inScope.filter(
    (a) => (status === ALL || a.status === status) && [a.title, KIND_LABELS[a.kind], a.agentName, nameOf(a.assignedTo), nameOf(a.assignedBy)].some((t) => t.toLowerCase().includes(words)),
  )
  const totalPages = Math.max(1, Math.ceil(shown.length / PAGE_SIZE))
  const rows = shown.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)
  const message = loading
    ? 'Loading actions...'
    : error || (actions.length === 0 ? 'No actions yet. Work assigned in agents appears here.' : shown.length === 0 ? 'No actions match your search or filter.' : '')

  const filtered = search.trim() !== '' || agentId !== ALL || userId !== ALL || status !== ALL
  const clearFilters = () => {
    setSearch('')
    setAgentId(ALL)
    setUserId(ALL)
    setStatus(ALL)
    setPage(1)
  }

  // A new search or filter starts on the first page
  const change = (set: (value: string) => void) => (value: string) => {
    set(value)
    setPage(1)
  }

  return (
    <AppLayout title="Actions">
      <div style={{ minHeight: '100%', boxSizing: 'border-box', padding: 24, display: 'flex', flexDirection: 'column', gap: 16 }}>
        <StatCards stats={stats} />

        {/* Fills the rest of the page, so the pagination stays at the bottom */}
        <section aria-label="Actions" style={{ flex: '1 0 auto', display: 'flex', flexDirection: 'column', border: BORDER, borderRadius: 6, backgroundColor: 'var(--c-card)', overflow: 'hidden' }}>
          <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 10, padding: '12px 14px' }}>
            <label className="c-field" style={{ display: 'flex', alignItems: 'center', gap: 8, width: 280, maxWidth: '100%', marginRight: 'auto', height: 38, padding: '0 12px', boxSizing: 'border-box', borderRadius: 6, border: '1px solid rgba(var(--c-text-rgb), 0.22)', backgroundColor: 'var(--c-card)' }}>
              <svg viewBox="0 0 24 24" width={17} height={17} fill="none" stroke="rgba(var(--c-text-rgb), 0.55)" strokeWidth={2} strokeLinecap="round" aria-hidden="true">
                <circle cx="11" cy="11" r="7" />
                <path d="m20 20-3.5-3.5" />
              </svg>
              <input
                type="search"
                value={search}
                onChange={(e) => change(setSearch)(e.target.value)}
                placeholder="Search action, agent or user"
                aria-label="Search actions"
                style={{ flex: 1, minWidth: 0, border: 0, outline: 'none', fontSize: 13, color: NAVY, background: 'transparent' }}
              />
            </label>
            <Dropdown label="Filter by agent" value={agentId} options={agentOptions} onChange={change(setAgentId)} style={{ width: 200 }} />
            <Dropdown label="Filter by user" value={userId} options={userOptions} onChange={change(setUserId)} style={{ width: 170 }} />
            <Dropdown label="Filter by status" value={status} options={STATUSES} onChange={change(setStatus)} style={{ width: 140 }} />
            {filtered && (
              <button type="button" onClick={clearFilters} style={{ ...button, height: 38, border: 0, background: 'transparent', color: 'var(--c-main)' }}>
                Clear
              </button>
            )}
          </div>

          <div style={{ flexShrink: 0, overflowX: 'auto', marginBottom: -1, borderBottom: BORDER }}>
            <table style={{ width: '100%', minWidth: 980, borderCollapse: 'collapse', fontSize: 13, color: NAVY }}>
              <thead>
                <tr style={{ borderTop: BORDER, backgroundColor: 'var(--c-tint-2)' }}>
                  {['Action', 'Agent', 'Assigned by', 'Assigned to', 'Assigned on', 'Status', 'View'].map((h) => (
                    <th key={h} scope="col" style={{ ...cell, fontSize: 12, fontWeight: 600, color: MUTED, whiteSpace: 'nowrap' }}>
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((a) => {
                  const [date, time] = formatTime(a.createdAt).split(', ')
                  return (
                    <tr key={a.id} style={{ borderTop: BORDER }}>
                      <td style={{ ...cell, maxWidth: 260, fontWeight: 600 }}>
                        <div title={a.title} style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {a.title}
                        </div>
                        <div style={{ fontSize: 12, fontWeight: 500, color: MUTED }}>{KIND_LABELS[a.kind]}</div>
                      </td>
                      <td style={{ ...cell, overflowWrap: 'anywhere' }}>{a.agentName}</td>
                      <td style={cell}>{nameOf(a.assignedBy)}</td>
                      <td style={cell}>{nameOf(a.assignedTo)}</td>
                      <td style={{ ...cell, whiteSpace: 'nowrap' }}>
                        {date}
                        <div style={{ fontSize: 12, color: MUTED }}>{time}</div>
                      </td>
                      <td style={cell}>
                        <StatusLabel status={a.status} />
                        {a.kind === 'work' && a.dueAt && a.status === 'pending' && (
                          <div style={{ marginTop: 4 }}>
                            <DueDate dueAt={a.dueAt} />
                          </div>
                        )}
                      </td>
                      <td style={cell}>
                        <button type="button" onClick={() => setOpened(a)} aria-label={`View ${a.title}`} style={{ ...button, border: BORDER, backgroundColor: 'var(--c-card)', color: NAVY }}>
                          View
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>

          {message ? (
            <EmptyState error={Boolean(error)}>{message}</EmptyState>
          ) : (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10, marginTop: 'auto', padding: '10px 14px', borderTop: BORDER, fontSize: 13, color: MUTED }}>
              <span>
                Page <strong>{page}</strong> of <strong>{totalPages}</strong> ({shown.length} {shown.length === 1 ? 'action' : 'actions'})
              </span>
              <div style={{ display: 'flex', gap: 8 }}>
                <button type="button" disabled={page <= 1} onClick={() => setPage(page - 1)} style={{ ...button, border: BORDER, backgroundColor: 'var(--c-card)', color: NAVY, cursor: page <= 1 ? 'not-allowed' : 'pointer', opacity: page <= 1 ? 0.45 : 1 }}>
                  Previous
                </button>
                <button type="button" disabled={page >= totalPages} onClick={() => setPage(page + 1)} style={{ ...button, border: 0, backgroundColor: 'var(--c-button)', color: 'var(--c-button-ink)', cursor: page >= totalPages ? 'not-allowed' : 'pointer', opacity: page >= totalPages ? 0.45 : 1 }}>
                  Next
                </button>
              </div>
            </div>
          )}
        </section>
      </div>

      {opened && <ActionDetails action={opened} onClose={() => setOpened(null)} />}
    </AppLayout>
  )
}

export default Actions

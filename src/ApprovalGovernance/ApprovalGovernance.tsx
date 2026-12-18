import { useCallback, useEffect, useState, type CSSProperties } from 'react'
import AppLayout from '../Layout/AppLayout'
import { viewAgentUrl, type AgentApproval, type AgentItem } from '../api/agentApi'
import { getStoredUser, hasPermission, type AuthUser } from '../api/authApi'
import { approvalApi, type Approver } from '../api/approvalApi'
import Dropdown from '../components/Dropdown'
import { toast } from '../components/Toast'
import { StatCards, StatIcon } from '../IntelligentHub/HubStats'
import { formatTime } from '../Settings/formatTime'
import ApprovalStage, { ApprovalLabel, LABELS, labelOf } from './ApprovalStage'
import ReviewDrawer from './ReviewDrawer'
import ApproversBanner from './ApproversBanner'

const NAVY = 'var(--c-dark)'
const MUTED = 'rgba(var(--c-dark-rgb), 0.65)'
const BORDER = '1px solid rgba(var(--c-dark-rgb), 0.14)'
const REFRESH_MS = 15000
const PAGE_SIZE = 8

const cell: CSSProperties = { padding: '12px 14px', textAlign: 'left', verticalAlign: 'middle' }
const button: CSSProperties = { height: 30, padding: '0 12px', borderRadius: 6, fontSize: 12, fontWeight: 600, cursor: 'pointer', whiteSpace: 'nowrap' }

// Review: this person has to write now (the approver asks, the creator answers).
// Pending: asked, not answered yet. View Answer: read what was written.
// A creator who is not a superadmin has nothing to open after answering.
function reviewButtonOf({ approval, ownerId }: AgentItem, user: AuthUser | null) {
  if (approval.review?.canSend) return { text: 'Review', style: { border: '1px solid var(--c-main)', backgroundColor: '#FFFFFF', color: 'var(--c-main-ink)' } }
  if (!approval.review?.count || (ownerId === user?.id && user.typeofUser !== 'superadmin')) return null
  if (approval.status === 'pending' && approval.review.state === 'asked') {
    return { text: 'Pending', style: { border: '1px solid rgba(180, 83, 9, 0.4)', backgroundColor: 'rgba(245, 158, 11, 0.12)', color: '#B45309' } }
  }
  return { text: 'View Answer', style: { border: '1px solid var(--c-main)', backgroundColor: 'var(--c-main)', color: '#FFFFFF' } }
}

const MINE = 'Waiting for you'
const FILTERS = ['All', MINE, ...LABELS].map((f) => ({ value: f, label: f }))

const ICONS = {
  robot: 'M12 3v3M5 9a3 3 0 0 1 3-3h8a3 3 0 0 1 3 3v7a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3V9ZM9.5 12h.01M14.5 12h.01M9.5 15.5h5',
  clock: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM12 7v5l3 2',
  cross: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM9 9l6 6M15 9l-6 6',
  check: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM8 12.5l2.5 2.5L16 9.5',
}

// The approvers on top, then every agent on its way through them
function ApprovalGovernance() {
  const user = getStoredUser()
  const can = (action: 'move' | 'approve' | 'reject') => hasPermission(user, 'approval_governance', action)
  const [approvers, setApprovers] = useState<Approver[]>([])
  const [agents, setAgents] = useState<AgentItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [busyId, setBusyId] = useState('')
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('All')
  const [page, setPage] = useState(1)
  const [reviewing, setReviewing] = useState<AgentItem | null>(null)

  const load = useCallback(async () => {
    try {
      const [flow, list] = await Promise.all([approvalApi.getFlow(), approvalApi.listAgents()])
      setApprovers(flow.approvers)
      setAgents(list)
      setError('')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load approvals')
    } finally {
      setLoading(false)
    }
  }, [])

  // Other approvers work at the same time, so keep the page fresh while it is open
  useEffect(() => {
    void load()
    const timer = window.setInterval(() => {
      if (!document.hidden) void load()
    }, REFRESH_MS)
    return () => window.clearInterval(timer)
  }, [load])

  const decide = async (agent: AgentItem, decision: 'approve' | 'reject') => {
    if (decision === 'reject' && !window.confirm(`Reject "${agent.name}"? It cannot be opened, and it is deleted automatically after 24 hours.`)) return
    setBusyId(agent.id)
    try {
      const updated = await approvalApi[decision](agent.id, agent.approval.stage)
      setAgents((list) => list.map((a) => (a.id === updated.id ? updated : a)))
      const { stage, steps, status } = updated.approval
      if (status === 'rejected') toast.success(`${agent.name} is rejected`)
      else toast.success(stage ? `${agent.name} moved to ${steps[stage - 1].name}` : `${agent.name} is approved`)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save your decision')
      void load()
    } finally {
      setBusyId('')
    }
  }

  const count = (status: AgentApproval['status']) => agents.filter((a) => a.approval.status === status).length
  const stats = [
    { label: 'Total Agents', value: agents.length, hint: 'Sent for approval', accent: 'var(--c-dark-2)', icon: <StatIcon size={19} d={ICONS.robot} color="var(--c-dark-2)" /> },
    { label: 'Pending', value: count('pending'), hint: 'Approval in progress', accent: '#D97706', icon: <StatIcon size={19} d={ICONS.clock} color="#B45309" /> },
    { label: 'Approved', value: count('approved'), hint: 'Ready to open', accent: '#2E7D32', icon: <StatIcon size={19} d={ICONS.check} color="#2E7D32" /> },
    { label: 'Rejected', value: count('rejected'), hint: 'Deleted after 24 hours', accent: '#C62828', icon: <StatIcon size={19} d={ICONS.cross} color="#C62828" /> },
  ]
  const words = search.trim().toLowerCase()
  const shown = agents.filter((a) => {
    if (filter === MINE ? !a.approval.isMyTurn : filter !== 'All' && labelOf(a.approval).text !== filter) return false
    return [a.name, a.ownerName, ...a.approval.steps.map((s) => s.name)].some((t) => t.toLowerCase().includes(words))
  })
  // The list can get shorter while the page is open, so never stay behind the last page
  const totalPages = Math.max(1, Math.ceil(shown.length / PAGE_SIZE))
  const current = Math.min(page, totalPages)
  const rows = shown.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE)
  const message = loading
    ? 'Loading agents...'
    : agents.length === 0
      ? error || 'No agents to approve yet. A new agent appears here as soon as it is created.'
      : shown.length === 0
        ? 'No agents match your search or filter.'
        : ''

  return (
    <AppLayout title="Approval & Governance">
      <div style={{ minHeight: '100%', boxSizing: 'border-box', padding: 24, display: 'flex', flexDirection: 'column', gap: 14 }}>
        {/* Half banner, half cards. One below the other when there is no room. */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(420px, 100%), 1fr))', gap: 12 }}>
          <ApproversBanner approvers={approvers} note={loading ? 'Loading...' : error || 'No approvers yet. Add them in Teams & Permission, Approvers Flow. Until then new agents open without approval.'} />
          <StatCards stats={stats} small />
        </div>

        {/* Fills the rest of the page, so the pagination stays at the bottom */}
        <section aria-label="Agents" style={{ flex: '1 0 auto', display: 'flex', flexDirection: 'column', border: BORDER, borderRadius: 6, backgroundColor: '#FFFFFF', overflow: 'hidden' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, padding: '12px 14px' }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, width: 300, maxWidth: '100%', height: 38, padding: '0 12px', boxSizing: 'border-box', borderRadius: 6, border: '1px solid rgba(var(--c-dark-rgb), 0.22)', backgroundColor: '#FFFFFF' }}>
              <svg viewBox="0 0 24 24" width={17} height={17} fill="none" stroke="rgba(var(--c-dark-rgb), 0.55)" strokeWidth={2} strokeLinecap="round" aria-hidden="true">
                <circle cx="11" cy="11" r="7" />
                <path d="m20 20-3.5-3.5" />
              </svg>
              <input
                type="search"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value)
                  setPage(1)
                }}
                placeholder="Search agent, creator or approver"
                aria-label="Search agents"
                style={{ flex: 1, minWidth: 0, border: 0, outline: 'none', fontSize: 13, color: NAVY, background: 'transparent' }}
              />
            </label>
            <Dropdown label="Filter by status" value={filter} options={FILTERS} onChange={(f) => {
                setFilter(f)
                setPage(1)
              }} style={{ width: 180 }} />
          </div>

          {message ? (
            <div role="status" style={{ padding: '44px 20px', borderTop: BORDER, textAlign: 'center', fontSize: 14, color: error ? '#C62828' : MUTED }}>
              {message}
            </div>
          ) : (
            <div style={{ flexShrink: 0, overflowX: 'auto', marginBottom: -1, borderBottom: BORDER }}>
              <table style={{ width: '100%', minWidth: 1060, borderCollapse: 'collapse', fontSize: 13, color: NAVY }}>
                <thead>
                  <tr style={{ borderTop: BORDER, backgroundColor: 'var(--c-tint-2)' }}>
                    {['Agent', 'Created by', 'Created on', 'Stage', 'Status', 'Action'].map((h) => (
                      <th key={h} scope="col" style={{ ...cell, fontSize: 12, fontWeight: 600, color: MUTED, whiteSpace: 'nowrap' }}>
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.map((a) => {
                    const { stage, steps, isMyTurn, deleteAt } = a.approval
                    const isLast = stage === steps.length
                    const [createdOn, createdAt] = formatTime(a.createdAt).split(', ')
                    const reviewButton = reviewButtonOf(a, user)
                    return (
                      <tr key={a.id} style={{ borderTop: BORDER }}>
                        <td style={{ ...cell, minWidth: 150, fontWeight: 600, overflowWrap: 'anywhere' }}>{a.name}</td>
                        <td style={cell}>{a.ownerName || '-'}</td>
                        <td style={{ ...cell, whiteSpace: 'nowrap' }}>
                          {createdOn}
                          <div style={{ fontSize: 12, color: MUTED }}>{createdAt}</div>
                        </td>
                        <td style={{ ...cell, minWidth: 200 }}>
                          <ApprovalStage approval={a.approval} />
                        </td>
                        <td style={cell}>
                          <ApprovalLabel approval={a.approval} />
                          {deleteAt && <div style={{ marginTop: 6, fontSize: 11, color: MUTED, whiteSpace: 'nowrap' }}>Deletes {formatTime(deleteAt)}</div>}
                        </td>
                        <td style={cell}>
                          <div style={{ display: 'flex', gap: 6 }}>
                            <button type="button" onClick={() => window.location.assign(viewAgentUrl(a.id, 'approval'))} aria-label={`View ${a.name}`} style={{ ...button, border: BORDER, backgroundColor: '#FFFFFF', color: NAVY }}>
                              View
                            </button>
                            {reviewButton && (
                              <button type="button" onClick={() => setReviewing(a)} aria-label={`${reviewButton.text}: ${a.name}`} style={{ ...button, ...reviewButton.style }}>
                                {reviewButton.text}
                              </button>
                            )}
                            {isMyTurn && can(isLast ? 'approve' : 'move') && (
                              <button type="button" disabled={Boolean(busyId)} onClick={() => decide(a, 'approve')} style={{ ...button, border: 0, backgroundColor: '#15803D', color: '#FFFFFF', opacity: busyId ? 0.6 : 1 }}>
                                {isLast ? 'Done' : 'Move'}
                              </button>
                            )}
                            {isMyTurn && can('reject') && (
                              <button type="button" disabled={Boolean(busyId)} onClick={() => decide(a, 'reject')} style={{ ...button, border: '1px solid rgba(220, 38, 38, 0.35)', backgroundColor: '#FFFFFF', color: '#C62828', opacity: busyId ? 0.6 : 1 }}>
                                Reject
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}

          {!message && (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10, marginTop: 'auto', padding: '10px 14px', borderTop: BORDER, fontSize: 13, color: MUTED }}>
              <span>
                Page <strong>{current}</strong> of <strong>{totalPages}</strong> ({shown.length} {shown.length === 1 ? 'agent' : 'agents'})
              </span>
              <div style={{ display: 'flex', gap: 8 }}>
                <button type="button" disabled={current <= 1} onClick={() => setPage(current - 1)} style={{ ...button, border: BORDER, backgroundColor: '#FFFFFF', color: NAVY, cursor: current <= 1 ? 'not-allowed' : 'pointer', opacity: current <= 1 ? 0.45 : 1 }}>
                  Previous
                </button>
                <button type="button" disabled={current >= totalPages} onClick={() => setPage(current + 1)} style={{ ...button, border: 0, backgroundColor: NAVY, color: '#FFFFFF', cursor: current >= totalPages ? 'not-allowed' : 'pointer', opacity: current >= totalPages ? 0.45 : 1 }}>
                  Next
                </button>
              </div>
            </div>
          )}
        </section>
      </div>

      {reviewing && <ReviewDrawer agentId={reviewing.id} agentName={reviewing.name} onClose={() => setReviewing(null)} onSent={load} />}
    </AppLayout>
  )
}

export default ApprovalGovernance

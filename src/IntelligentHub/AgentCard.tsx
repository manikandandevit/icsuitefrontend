import type { ReactNode } from 'react'
import type { AgentItem } from '../api/agentApi'
import { apiIcon, connectorIcon, connectorLabel, docIcon } from './sourceMeta'
import AiIcon from './AiIcon'
import ApprovalStage from '../ApprovalGovernance/ApprovalStage'
import { formatTime } from '../Settings/formatTime'

const BROWN = 'var(--c-text)'
const MUTED = 'rgba(var(--c-text-rgb), 0.6)'
const BORDER = 'rgba(var(--c-text-rgb), 0.15)'

export const agentCardCss = `
@keyframes ag-card { from { opacity: 0; transform: translateY(14px); } to { opacity: 1; transform: none; } }
.ag-card { opacity: 0; animation: ag-card .45s cubic-bezier(.2,.7,.2,1) forwards; transition: transform .2s, box-shadow .2s; }
.ag-card:hover { transform: translateY(-2px); box-shadow: 0 10px 24px rgba(var(--c-dark-rgb), .12) !important; }
.ag-icon-btn { transition: background-color .15s, color .15s; }
.ag-icon-btn:hover { background-color: rgba(var(--c-main-rgb), 0.15) !important; color: ${BROWN} !important; }
.ag-icon-btn.ag-danger:hover { background-color: rgba(198, 40, 40, 0.1) !important; color: #C62828 !important; }
.ag-status { transition: filter .15s, transform .15s; }
.ag-status:hover:not(:disabled) { filter: brightness(0.95); transform: scale(1.04); }
@keyframes ag-twinkle { 0%, 100% { opacity: 1; transform: scale(1); } 50% { opacity: .35; transform: scale(.6); } }
.ag-twinkle { transform-box: fill-box; transform-origin: center; animation: ag-twinkle 2.4s ease-in-out infinite; }
.ag-twinkle-2 { animation-delay: 1.2s; }
.ag-open { transition: filter .15s, transform .15s; }
.ag-open:hover:not(:disabled) { filter: brightness(1.1); transform: translateY(-1px); }
@media (prefers-reduced-motion: reduce) { .ag-card { animation: none; opacity: 1; } .ag-twinkle { animation: none; } }
`

export type SourceChip = { key: string; label: string; icon: ReactNode }

export function agentSources(agent: AgentItem): SourceChip[] {
  return [
    ...agent.connectors.map((id) => ({ key: `c-${id}`, label: connectorLabel(id), icon: connectorIcon(id, 14) })),
    ...(agent.folders || []).map((f) => ({ key: `f-${f.id}`, label: f.name, icon: docIcon(14) })),
    ...agent.documents.map((d) => ({ key: `d-${d.id}`, label: d.title, icon: docIcon(14) })),
    ...agent.customApis.map((a) => ({ key: `a-${a.id}`, label: a.name, icon: apiIcon(14) })),
  ]
}

// Only the kinds of sources, the View screen has the names
function SourceLine({ agent }: { agent: AgentItem }) {
  const kinds = [
    agent.connectors.length > 0 && 'Connector',
    agent.documents.length + (agent.folders?.length ?? 0) > 0 && 'Document',
    agent.customApis.length > 0 && 'API',
  ].filter(Boolean)
  return (
    <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 6 }}>
      {kinds.length === 0 && <span style={{ fontSize: 12, color: MUTED }}>No sources</span>}
      {kinds.map((k) => (
        <span key={String(k)} style={{ padding: '2px 8px', borderRadius: 4, fontSize: 12, fontWeight: 600, color: BROWN, backgroundColor: 'rgba(var(--c-text-rgb), 0.06)' }}>
          {k}
        </span>
      ))}
    </div>
  )
}

const icons = {
  edit: 'M4 20h4L19 9l-4-4L4 16v4ZM14 6l4 4',
  delete: 'M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3',
  view: 'M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12ZM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z',
}

function IconButton({ label, path, onClick, danger }: { label: string; path: string; onClick: () => void; danger?: boolean }) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      onClick={onClick}
      className={`ag-icon-btn${danger ? ' ag-danger' : ''}`}
      style={{
        width: 30,
        height: 30,
        borderRadius: 6,
        border: `1px solid ${BORDER}`,
        backgroundColor: 'var(--c-card)',
        color: MUTED,
        cursor: 'pointer',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 0,
      }}
    >
      <svg viewBox="0 0 24 24" width={16} height={16} fill="none" stroke="currentColor" strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d={path} />
      </svg>
    </button>
  )
}

type Props = {
  agent: AgentItem
  index: number
  onEdit: () => void
  onDelete: () => void
  onView: () => void
  onReview: () => void
  onOpen: () => void
  onToggleStatus: () => void
  toggling?: boolean
}

function AgentCard({ agent, index, onEdit, onDelete, onView, onReview, onOpen, onToggleStatus, toggling }: Props) {
  const rejected = agent.approval?.status === 'rejected'
  // Until it is approved an agent can only be viewed
  const locked = rejected || agent.approval?.status === 'pending'
  const canChange = agent.canManage && !locked

  const access = agent.canManage
    ? agent.allowedUsers.length
      ? `Shared with ${agent.allowedUsers.length} user${agent.allowedUsers.length === 1 ? '' : 's'}`
      : 'Only you & superadmin'
    : `Shared by ${agent.ownerName || 'admin'}`
  const tokens = agent.tokenUsage?.totalTokens || 0

  return (
    <div
      className="ag-card"
      style={{
        animationDelay: `${0.05 + index * 0.06}s`,
        display: 'flex',
        flexDirection: 'column',
        gap: 10,
        padding: 14,
        borderRadius: 8,
        backgroundColor: 'var(--c-card)',
        border: `1px solid ${BORDER}`,
        boxShadow: '0 1px 4px rgba(var(--c-dark-rgb), 0.05)',
        minWidth: 0,
      }}
    >
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <span
          style={{
            width: 36,
            height: 36,
            flexShrink: 0,
            borderRadius: 8,
            backgroundColor: 'var(--c-dark)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <AiIcon size={22} />
        </span>
        <div style={{ minWidth: 0, flex: 1 }}>
          <div title={agent.name} style={{ fontSize: 15, fontWeight: 700, color: BROWN, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {agent.name}
          </div>
          <div style={{ fontSize: 12, color: MUTED, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{access}</div>
        </div>
        {!locked && (
          <button
            type="button"
            role="switch"
            aria-checked={agent.isActive}
            aria-label={agent.isActive ? 'Active' : 'Inactive'}
            onClick={onToggleStatus}
            disabled={toggling || !canChange}
            title={agent.isActive ? 'Active. Click to make inactive' : 'Inactive. Click to make active'}
            className="ag-status"
            style={{
              position: 'relative',
              flexShrink: 0,
              width: 36,
              height: 20,
              padding: 0,
              border: 0,
              borderRadius: 999,
              backgroundColor: agent.isActive ? '#2E7D32' : 'rgba(var(--c-text-rgb), 0.25)',
              cursor: !canChange ? 'default' : toggling ? 'wait' : 'pointer',
              opacity: toggling ? 0.6 : 1,
            }}
          >
            <span style={{ position: 'absolute', top: 3, left: agent.isActive ? 19 : 3, width: 14, height: 14, borderRadius: '50%', backgroundColor: '#FFFFFF', transition: 'left .2s' }} />
          </button>
        )}
      </div>

      {agent.description && (
        <p title={agent.description} style={{ margin: 0, fontSize: 13, color: MUTED, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{agent.description}</p>
      )}

      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
        <SourceLine agent={agent} />
        <span
          title={agent.tokenUsage?.lastProvider ? `${agent.tokenUsage.lastProvider.toUpperCase()} · ${agent.tokenUsage.lastModel}` : 'Total AI tokens used'}
          style={{ flexShrink: 0, fontSize: 12, fontWeight: 500, color: MUTED, whiteSpace: 'nowrap' }}
        >
          {tokens.toLocaleString()} tokens
        </span>
      </div>

      {/* Not approved: show the stage, and when a rejected agent goes away */}
      {locked && (
        <div
          title={agent.approval.deleteAt ? `Deletes on ${formatTime(agent.approval.deleteAt)}` : undefined}
          style={{ padding: '8px 10px', borderRadius: 6, backgroundColor: 'rgba(var(--c-text-rgb), 0.035)' }}
        >
          <ApprovalStage approval={agent.approval} withLabel />
        </div>
      )}

      {/* Actions */}
      <div style={{ marginTop: 'auto', display: 'flex', alignItems: 'center', gap: 6, paddingTop: 10, borderTop: `1px solid ${BORDER}` }}>
        <IconButton label="View" path={icons.view} onClick={onView} />
        {canChange && <IconButton label="Edit" path={icons.edit} onClick={onEdit} />}
        {canChange && <IconButton label="Delete" path={icons.delete} onClick={onDelete} danger />}
        {/* Only while the creator has a question to answer */}
        {locked && agent.approval.review?.canSend === 'answer' && (
          <button
            type="button"
            onClick={onReview}
            aria-label={`Review ${agent.name}`}
            title="The approver asked a question"
            className="ag-open"
            style={{ marginLeft: 'auto', height: 30, padding: '0 14px', borderRadius: 6, fontSize: 12, fontWeight: 600, cursor: 'pointer', border: 0, backgroundColor: 'var(--c-main)', color: 'var(--c-button-ink)' }}
          >
            Review
          </button>
        )}
        {!locked && (
          <button
            type="button"
            onClick={onOpen}
            disabled={!agent.isActive}
            title={agent.isActive ? undefined : 'Activate this agent to open it'}
            className="ag-open"
            style={{
              height: 30,
              padding: '0 14px',
              marginLeft: 'auto',
              borderRadius: 6,
              border: 'none',
              fontSize: 12,
              fontWeight: 600,
              whiteSpace: 'nowrap',
              cursor: agent.isActive ? 'pointer' : 'not-allowed',
              color: 'var(--c-button-ink)',
              backgroundColor: agent.isActive ? 'var(--c-button)' : 'rgba(var(--c-text-rgb), 0.3)',
            }}
          >
            Open Agent
          </button>
        )}
      </div>
    </div>
  )
}

export default AgentCard

import type { ReactNode } from 'react'
import type { AgentItem } from '../api/agentApi'
import { apiIcon, connectorIcon, connectorLabel, docIcon } from './sourceMeta'
import AiIcon from './AiIcon'

const BROWN = '#0B1F4D'
const MUTED = 'rgba(11, 31, 77, 0.6)'
const BORDER = 'rgba(11, 31, 77, 0.15)'

export const agentCardCss = `
@keyframes ag-card { from { opacity: 0; transform: translateY(14px); } to { opacity: 1; transform: none; } }
@keyframes ag-marquee { from { transform: translateX(0); } to { transform: translateX(-50%); } }
.ag-card { opacity: 0; animation: ag-card .45s cubic-bezier(.2,.7,.2,1) forwards; transition: transform .2s, box-shadow .2s; }
.ag-card:hover { transform: translateY(-3px); box-shadow: 0 12px 24px rgba(11, 31, 77, .12) !important; }
.ag-track { display: flex; gap: 8px; width: max-content; animation: ag-marquee var(--ag-speed, 18s) linear infinite; }
.ag-marquee:hover .ag-track { animation-play-state: paused; }
.ag-icon-btn { transition: background-color .15s, color .15s; }
.ag-icon-btn:hover { background-color: rgba(0, 71, 255, 0.15) !important; color: ${BROWN} !important; }
.ag-icon-btn.ag-danger:hover { background-color: rgba(198, 40, 40, 0.1) !important; color: #C62828 !important; }
.ag-status { transition: filter .15s, transform .15s; }
.ag-status:hover:not(:disabled) { filter: brightness(0.95); transform: scale(1.04); }
@keyframes ag-twinkle { 0%, 100% { opacity: 1; transform: scale(1); } 50% { opacity: .35; transform: scale(.6); } }
.ag-twinkle { transform-box: fill-box; transform-origin: center; animation: ag-twinkle 2.4s ease-in-out infinite; }
.ag-twinkle-2 { animation-delay: 1.2s; }
.ag-open { transition: filter .15s, transform .15s; }
.ag-open:hover:not(:disabled) { filter: brightness(1.1); transform: translateY(-1px); }
@media (prefers-reduced-motion: reduce) { .ag-card { animation: none; opacity: 1; } .ag-track { animation: none; flex-wrap: wrap; width: auto; } .ag-twinkle { animation: none; } }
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

export function SourceTag({ chip }: { chip: SourceChip }) {
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 6,
        padding: '4px 10px',
        borderRadius: 999,
        fontSize: 12,
        fontWeight: 500,
        whiteSpace: 'nowrap',
        color: BROWN,
        backgroundColor: 'rgba(0, 71, 255, 0.12)',
        border: '1px solid rgba(0, 71, 255, 0.3)',
      }}
    >
      {chip.icon}
      {chip.label}
    </span>
  )
}

// Endless scrolling strip of the agent's knowledge sources
function SourceMarquee({ chips }: { chips: SourceChip[] }) {
  if (chips.length === 0) return <span style={{ fontSize: 12, color: MUTED }}>No sources</span>
  // Few chips: no need to scroll
  if (chips.length < 3) {
    return (
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        {chips.map((c) => (
          <SourceTag key={c.key} chip={c} />
        ))}
      </div>
    )
  }
  return (
    <div
      className="ag-marquee"
      style={{
        overflow: 'hidden',
        maskImage: 'linear-gradient(90deg, transparent, #000 8%, #000 92%, transparent)',
        WebkitMaskImage: 'linear-gradient(90deg, transparent, #000 8%, #000 92%, transparent)',
      }}
    >
      <div className="ag-track" style={{ ['--ag-speed' as string]: `${Math.max(10, chips.length * 4)}s` }}>
        {[...chips, ...chips].map((c, i) => (
          <SourceTag key={`${c.key}-${i}`} chip={c} />
        ))}
      </div>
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
        width: 34,
        height: 34,
        borderRadius: 6,
        border: `1px solid ${BORDER}`,
        backgroundColor: '#FFFFFF',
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
  onOpen: () => void
  onToggleStatus: () => void
  toggling?: boolean
}

function AgentCard({ agent, index, onEdit, onDelete, onView, onOpen, onToggleStatus, toggling }: Props) {
  const chips = agentSources(agent)

  return (
    <div
      className="ag-card"
      style={{
        animationDelay: `${0.05 + index * 0.06}s`,
        display: 'flex',
        flexDirection: 'column',
        gap: 14,
        padding: 18,
        borderRadius: 6,
        backgroundColor: '#FFFFFF',
        border: `1px solid ${BORDER}`,
        boxShadow: '0 2px 8px rgba(11, 31, 77, 0.06)',
        minWidth: 0,
      }}
    >
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <span
          className="ag-avatar"
          style={{
            width: 44,
            height: 44,
            flexShrink: 0,
            borderRadius: 12,
            backgroundImage: 'linear-gradient(135deg, #0B1F4D 0%, #1E3A8A 100%)',
            boxShadow: '0 6px 14px rgba(11, 31, 77, 0.3)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <AiIcon size={26} />
        </span>
        <div style={{ display: 'flex', flexDirection: 'column', minWidth: 0, flex: 1 }}>
          <span style={{ fontSize: 15, fontWeight: 700, color: BROWN, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {agent.name}
          </span>
          <span style={{ fontSize: 12, color: MUTED }}>
            {chips.length} knowledge source{chips.length === 1 ? '' : 's'}
            {' · '}
            {agent.canManage
              ? agent.allowedUsers.length
                ? `Shared with ${agent.allowedUsers.length} user${agent.allowedUsers.length === 1 ? '' : 's'}`
                : 'Only you & superadmin'
              : `Shared by ${agent.ownerName || 'admin'}`}
          </span>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={agent.isActive}
          onClick={onToggleStatus}
          disabled={toggling || !agent.canManage}
          title={agent.isActive ? 'Click to make inactive' : 'Click to make active'}
          className="ag-status"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
            padding: '4px 10px',
            borderRadius: 999,
            fontSize: 11,
            fontWeight: 600,
            cursor: !agent.canManage ? 'default' : toggling ? 'wait' : 'pointer',
            opacity: toggling ? 0.6 : 1,
            border: `1px solid ${agent.isActive ? 'rgba(46, 125, 50, 0.3)' : 'rgba(11, 31, 77, 0.2)'}`,
            color: agent.isActive ? '#2E7D32' : MUTED,
            backgroundColor: agent.isActive ? 'rgba(46, 125, 50, 0.1)' : 'rgba(11, 31, 77, 0.07)',
          }}
        >
          <span
            style={{
              position: 'relative',
              width: 26,
              height: 14,
              borderRadius: 999,
              backgroundColor: agent.isActive ? '#2E7D32' : '#BDBDBD',
              transition: 'background-color .2s',
            }}
          >
            <span
              style={{
                position: 'absolute',
                top: 2,
                left: agent.isActive ? 14 : 2,
                width: 10,
                height: 10,
                borderRadius: '50%',
                backgroundColor: '#FFFFFF',
                transition: 'left .2s',
              }}
            />
          </span>
          {agent.isActive ? 'Active' : 'Inactive'}
        </button>
      </div>

      {agent.description && (
        <p
          style={{
            margin: 0,
            fontSize: 13,
            lineHeight: 1.5,
            color: MUTED,
            display: '-webkit-box',
            WebkitLineClamp: 2,
            WebkitBoxOrient: 'vertical',
            overflow: 'hidden',
          }}
        >
          {agent.description}
        </p>
      )}

      {/* Connected sources, running strip */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
          <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: 0.4, textTransform: 'uppercase', color: MUTED }}>Connected Sources</span>
          <span
            title={
              agent.tokenUsage?.lastProvider
                ? `${agent.tokenUsage.lastProvider.toUpperCase()} · ${agent.tokenUsage.lastModel}`
                : 'Total AI tokens used'
            }
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 5,
              padding: '3px 9px',
              borderRadius: 999,
              fontSize: 11,
              fontWeight: 700,
              color: '#0047FF',
              backgroundColor: 'rgba(0, 71, 255, 0.08)',
              border: '1px solid rgba(0, 71, 255, 0.2)',
            }}
          >
            <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
            </svg>
            {(agent.tokenUsage?.totalTokens || 0).toLocaleString()} tokens
          </span>
        </div>
        <SourceMarquee chips={chips} />
      </div>

      {/* Actions */}
      <div style={{ marginTop: 'auto', display: 'flex', alignItems: 'center', gap: 8, paddingTop: 12, borderTop: `1px solid ${BORDER}` }}>
        {agent.canManage && <IconButton label="Edit" path={icons.edit} onClick={onEdit} />}
        {agent.canManage && <IconButton label="Delete" path={icons.delete} onClick={onDelete} danger />}
        <IconButton label="View" path={icons.view} onClick={onView} />
        <button
          type="button"
          onClick={onOpen}
          disabled={!agent.isActive}
          title={agent.isActive ? undefined : 'Activate this agent to open it'}
          className="ag-open"
          style={{
            marginLeft: 'auto',
            height: 34,
            padding: '0 14px',
            borderRadius: 6,
            border: 'none',
            fontSize: 13,
            fontWeight: 600,
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
            cursor: agent.isActive ? 'pointer' : 'not-allowed',
            color: '#FFFFFF',
            backgroundColor: agent.isActive ? BROWN : 'rgba(11, 31, 77, 0.3)',
          }}
        >
          Open Agent
          <svg viewBox="0 0 24 24" width={14} height={14} fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" aria-hidden="true">
            <path d="M7 17 17 7M9 7h8v8" />
          </svg>
        </button>
      </div>
    </div>
  )
}

export default AgentCard

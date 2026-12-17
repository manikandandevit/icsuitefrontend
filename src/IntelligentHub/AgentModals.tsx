import { useEffect, type ReactNode } from 'react'
import type { AgentItem } from '../api/agentApi'
import { SourceTag, agentSources } from './AgentCard'

const BROWN = '#0B1F4D'
const MUTED = 'rgba(11, 31, 77, 0.6)'
const BORDER = 'rgba(11, 31, 77, 0.15)'

const css = `
@keyframes am-fade { from { opacity: 0; } to { opacity: 1; } }
@keyframes am-pop { from { opacity: 0; transform: translateY(12px) scale(.98); } to { opacity: 1; transform: none; } }
.am-back { animation: am-fade .2s ease-out; }
.am-box { animation: am-pop .25s cubic-bezier(.2,.7,.2,1); }
`

function Modal({ title, onClose, width = 560, children, footer }: { title: string; onClose: () => void; width?: number; children: ReactNode; footer?: ReactNode }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <div
      className="am-back"
      onClick={onClose}
      style={{ position: 'fixed', inset: 0, zIndex: 60, backgroundColor: 'rgba(30, 18, 15, 0.45)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}
    >
      <style>{css}</style>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="am-box"
        onClick={(e) => e.stopPropagation()}
        style={{ width, maxWidth: '100%', maxHeight: '85vh', display: 'flex', flexDirection: 'column', borderRadius: 8, backgroundColor: '#FFFFFF', boxShadow: '0 20px 50px rgba(0,0,0,.3)', overflow: 'hidden' }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '16px 20px', borderBottom: `1px solid ${BORDER}` }}>
          <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: BROWN }}>{title}</h3>
          <button type="button" onClick={onClose} aria-label="Close" style={{ border: 'none', background: 'transparent', fontSize: 22, lineHeight: 1, color: MUTED, cursor: 'pointer' }}>
            ×
          </button>
        </div>
        <div style={{ padding: 20, overflowY: 'auto' }}>{children}</div>
        {footer && <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, padding: '14px 20px', borderTop: `1px solid ${BORDER}` }}>{footer}</div>}
      </div>
    </div>
  )
}

const btn = { height: 38, padding: '0 18px', borderRadius: 6, fontSize: 14, fontWeight: 600, cursor: 'pointer' } as const

export function ViewAgentModal({ agent, onClose, onEdit }: { agent: AgentItem; onClose: () => void; onEdit: () => void }) {
  const chips = agentSources(agent)
  const row = (label: string, value: ReactNode) => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6, paddingBottom: 14, marginBottom: 14, borderBottom: `1px solid ${BORDER}` }}>
      <span style={{ fontSize: 12, fontWeight: 600, color: MUTED }}>{label}</span>
      <div style={{ fontSize: 14, color: BROWN, whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>{value}</div>
    </div>
  )

  return (
    <Modal
      title={agent.name}
      onClose={onClose}
      width={620}
      footer={
        <>
          <button type="button" onClick={onClose} style={{ ...btn, border: `1px solid ${BORDER}`, backgroundColor: '#FFFFFF', color: BROWN }}>
            Close
          </button>
          {agent.canManage && (
            <button type="button" onClick={onEdit} style={{ ...btn, border: 'none', backgroundColor: BROWN, color: '#FFFFFF' }}>
              Edit Agent
            </button>
          )}
        </>
      }
    >
      {row('Status', <span style={{ fontWeight: 600, color: agent.isActive ? '#2E7D32' : MUTED }}>{agent.isActive ? 'Active' : 'Inactive'}</span>)}
      {row(
        'Platform',
        agent.platform === 'vanden' ? 'Vanden AI Platform' : agent.platform === 'isafety' ? 'iSafety' : 'Agriculture Agent',
      )}
      {row('Description', agent.description || '-')}
      {row('Instructions', agent.instructions || '-')}
      {agent.purpose && row('Purpose', agent.purpose)}
      {agent.control && row('Control', agent.control)}
      {row(
        'AI Provider & Model',
        agent.aiConfig?.provider
          ? `${agent.aiConfig.provider.toUpperCase()} · ${agent.aiConfig.model || 'Default model'}`
          : 'Global Settings (Default)',
      )}
      {row('Token Usage', `${(agent.tokenUsage?.totalTokens || 0).toLocaleString()} tokens`)}
      {row(
        `Knowledge Sources (${chips.length})`,
        chips.length ? (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {chips.map((c) => (
              <SourceTag key={c.key} chip={c} />
            ))}
          </div>
        ) : (
          '-'
        ),
      )}
      {row(
        'Who can view',
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          {['Superadmin (always)', ...(agent.ownerName ? [`${agent.ownerName} (creator)`] : []), ...(agent.allowedUsers || []).map((u) => u.userName)].map((n) => (
            <span key={n} style={{ padding: '4px 10px', borderRadius: 999, fontSize: 12, fontWeight: 500, color: BROWN, backgroundColor: 'rgba(0, 71, 255,.12)', border: '1px solid rgba(0, 71, 255,.3)', textTransform: 'capitalize' }}>{n}</span>
          ))}
        </div>,
      )}
      <span style={{ fontSize: 12, color: MUTED }}>
        Created {new Date(agent.createdAt).toLocaleString()} · Updated {new Date(agent.updatedAt).toLocaleString()}
      </span>
    </Modal>
  )
}

export function DeleteAgentModal({ agent, busy, onCancel, onConfirm }: { agent: AgentItem; busy: boolean; onCancel: () => void; onConfirm: () => void }) {
  return (
    <Modal
      title="Delete agent"
      onClose={onCancel}
      width={440}
      footer={
        <>
          <button type="button" onClick={onCancel} style={{ ...btn, border: `1px solid ${BORDER}`, backgroundColor: '#FFFFFF', color: BROWN }}>
            Cancel
          </button>
          <button type="button" onClick={onConfirm} disabled={busy} style={{ ...btn, border: 'none', backgroundColor: '#C62828', color: '#FFFFFF', opacity: busy ? 0.7 : 1 }}>
            {busy ? 'Deleting...' : 'Delete'}
          </button>
        </>
      }
    >
      <p style={{ margin: 0, fontSize: 14, lineHeight: 1.6, color: BROWN }}>
        Delete <strong>{agent.name}</strong>? This can't be undone. Your knowledge sources are not affected.
      </p>
    </Modal>
  )
}

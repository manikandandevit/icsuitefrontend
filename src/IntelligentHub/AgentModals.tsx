import { useEffect, type ReactNode } from 'react'
import type { AgentItem } from '../api/agentApi'

const BROWN = 'var(--c-text)'
const MUTED = 'rgba(var(--c-text-rgb), 0.6)'
const BORDER = 'rgba(var(--c-text-rgb), 0.15)'

const css = `
@keyframes am-fade { from { opacity: 0; } to { opacity: 1; } }
@keyframes am-pop { from { opacity: 0; transform: translateY(12px) scale(.98); } to { opacity: 1; transform: none; } }
.am-back { animation: am-fade .2s ease-out; }
.am-box { animation: am-pop .25s cubic-bezier(.2,.7,.2,1); }
`

export function Modal({ title, onClose, width = 560, children, footer }: { title: string; onClose: () => void; width?: number; children: ReactNode; footer?: ReactNode }) {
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
        style={{ width, maxWidth: '100%', maxHeight: '85vh', display: 'flex', flexDirection: 'column', borderRadius: 8, backgroundColor: 'var(--c-card)', boxShadow: '0 20px 50px rgba(0,0,0,.3)', overflow: 'hidden' }}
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

export function DeleteAgentModal({ agent, busy, onCancel, onConfirm }: { agent: AgentItem; busy: boolean; onCancel: () => void; onConfirm: () => void }) {
  return (
    <Modal
      title="Delete agent"
      onClose={onCancel}
      width={440}
      footer={
        <>
          <button type="button" onClick={onCancel} style={{ ...btn, border: `1px solid ${BORDER}`, backgroundColor: 'var(--c-card)', color: BROWN }}>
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

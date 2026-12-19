import { useEffect, type ReactNode } from 'react'

type Props = {
  open: boolean
  title: string
  subtitle?: string
  onClose: () => void
  onSave: () => void
  saveLabel?: string
  saveDisabled?: boolean
  children: ReactNode
}

const css = `
@keyframes ks-drawer-in { from { transform: translateX(100%); } to { transform: none; } }
@keyframes ks-fade-in { from { opacity: 0; } to { opacity: 1; } }
@media (prefers-reduced-motion: reduce) { .ks-drawer, .ks-overlay { animation: none !important; } }
`

// Right-side drawer with a dark overlay, header, scrollable body and Cancel / Save footer
function Drawer({ open, title, subtitle, onClose, onSave, saveLabel = 'Save', saveDisabled, children }: Props) {
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open) return null

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 100 }}>
      <style>{css}</style>
      <div
        className="ks-overlay"
        onClick={onClose}
        style={{ position: 'absolute', inset: 0, backgroundColor: 'rgba(30, 18, 15, 0.45)', animation: 'ks-fade-in 0.2s ease-out' }}
      />
      <aside
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="ks-drawer"
        style={{
          position: 'absolute',
          top: 0,
          right: 0,
          height: '100%',
          width: 'min(520px, 100%)',
          backgroundColor: 'var(--c-card)',
          boxShadow: '-12px 0 30px rgba(0, 0, 0, 0.25)',
          display: 'flex',
          flexDirection: 'column',
          animation: 'ks-drawer-in 0.28s cubic-bezier(.2,.7,.2,1)',
        }}
      >
        {/* Header */}
        <div
          style={{
            padding: '18px 22px',
            backgroundColor: 'var(--c-dark)',
            color: '#FFFFFF',
            display: 'flex',
            alignItems: 'flex-start',
            justifyContent: 'space-between',
            gap: 12,
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <h2 style={{ margin: 0, fontSize: 17, fontWeight: 700 }}>{title}</h2>
            {subtitle && <span style={{ fontSize: 12, color: 'rgba(255, 255, 255, 0.7)' }}>{subtitle}</span>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            style={{
              width: 30,
              height: 30,
              border: 0,
              borderRadius: 4,
              cursor: 'pointer',
              color: '#FFFFFF',
              backgroundColor: 'rgba(255, 255, 255, 0.12)',
              fontSize: 18,
              lineHeight: 1,
            }}
          >
            ×
          </button>
        </div>

        {/* Body */}
        <div style={{ flex: 1, overflowY: 'auto', padding: 22 }}>{children}</div>

        {/* Footer */}
        <div
          style={{
            padding: '14px 22px',
            borderTop: '1px solid rgba(var(--c-text-rgb), 0.12)',
            display: 'flex',
            justifyContent: 'flex-end',
            gap: 10,
          }}
        >
          <button
            type="button"
            onClick={onClose}
            style={{
              height: 40,
              padding: '0 18px',
              borderRadius: 4,
              border: '1px solid rgba(var(--c-text-rgb), 0.3)',
              backgroundColor: 'var(--c-card)',
              color: 'var(--c-text)',
              fontSize: 14,
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onSave}
            disabled={saveDisabled}
            style={{
              height: 40,
              padding: '0 22px',
              borderRadius: 4,
              border: 0,
              backgroundColor: 'var(--c-button)',
              color: 'var(--c-button-ink)',
              fontSize: 14,
              fontWeight: 600,
              cursor: saveDisabled ? 'not-allowed' : 'pointer',
              opacity: saveDisabled ? 0.5 : 1,
            }}
          >
            {saveLabel}
          </button>
        </div>
      </aside>
    </div>
  )
}

export default Drawer

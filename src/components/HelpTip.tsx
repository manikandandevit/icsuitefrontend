import { useEffect, useId, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'

export type HelpSection = { heading: string; items: { name?: string; text: ReactNode }[] }
export type HelpContent = { title: string; intro?: string; sections: HelpSection[] }

const css = `
.ht-icon { display: inline-flex; align-items: center; justify-content: center; width: 16px; height: 16px; border-radius: 50%; border: 1.5px solid rgba(var(--c-text-rgb), 0.4); color: rgba(var(--c-text-rgb), 0.6); font-size: 10px; font-weight: 700; line-height: 1; cursor: help; transition: color .15s, border-color .15s; }
.ht-icon:hover, .ht-icon:focus-visible, .ht-icon[aria-expanded="true"] { outline: none; color: var(--c-main); border-color: var(--c-main); }
.ht-back { animation: ht-fade .15s ease-out; }
.ht-card { animation: ht-pop .18s cubic-bezier(.2,.7,.2,1); scrollbar-width: thin; }
@keyframes ht-fade { from { opacity: 0; } to { opacity: 1; } }
@keyframes ht-pop { from { opacity: 0; transform: translateY(8px) scale(.98); } to { opacity: 1; transform: none; } }
@media (prefers-reduced-motion: reduce) { .ht-back, .ht-card { animation: none; } }
`

// Small "?" next to a heading. Hovering shows a card in the middle of the screen, clicking keeps it open.
// It is a span, not a button, so it still works inside a disabled (view only) form.
function HelpTip({ title, intro, sections }: HelpContent) {
  const [hover, setHover] = useState(false)
  const [pinned, setPinned] = useState(false)
  const id = useId()
  const open = hover || pinned

  useEffect(() => {
    if (!pinned) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setPinned(false)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [pinned])

  return (
    <>
      <style>{css}</style>
      <span
        role="button"
        tabIndex={0}
        className="ht-icon"
        aria-label={`Help: ${title}`}
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        onMouseEnter={() => setHover(true)}
        onMouseLeave={() => setHover(false)}
        onClick={(e) => {
          e.preventDefault()
          setPinned((p) => !p)
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault()
            setPinned((p) => !p)
          }
        }}
      >
        ?
      </span>
      {open &&
        createPortal(
          <div
            className="ht-back"
            onClick={() => setPinned(false)}
            style={{
              position: 'fixed',
              inset: 0,
              zIndex: 80,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: 16,
              backgroundColor: pinned ? 'rgba(30, 18, 15, 0.35)' : 'transparent',
              // While only hovering, the mouse goes through, so moving off the "?" closes it
              pointerEvents: pinned ? 'auto' : 'none',
            }}
          >
            <div
              id={id}
              role="dialog"
              aria-label={title}
              className="ht-card"
              onClick={(e) => e.stopPropagation()}
              style={{
                width: 640,
                maxWidth: '100%',
                maxHeight: '80vh',
                overflowY: 'auto',
                boxSizing: 'border-box',
                borderRadius: 10,
                backgroundColor: 'var(--c-card)',
                border: '1px solid rgba(var(--c-text-rgb), 0.12)',
                boxShadow: '0 24px 60px rgba(var(--c-dark-rgb), 0.28)',
                color: 'var(--c-text)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12, padding: '18px 22px 14px', borderBottom: '1px solid rgba(var(--c-text-rgb), 0.1)' }}>
                <div>
                  <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700 }}>{title}</h3>
                  {intro && <p style={{ margin: '4px 0 0', fontSize: 13, lineHeight: 1.5, color: 'rgba(var(--c-text-rgb), 0.65)' }}>{intro}</p>}
                </div>
                {pinned ? (
                  <button type="button" onClick={() => setPinned(false)} aria-label="Close" style={{ border: 0, background: 'transparent', fontSize: 22, lineHeight: 1, color: 'rgba(var(--c-text-rgb), 0.6)', cursor: 'pointer' }}>
                    ×
                  </button>
                ) : (
                  <span style={{ flexShrink: 0, fontSize: 11, color: 'rgba(var(--c-text-rgb), 0.5)' }}>Click ? to keep open</span>
                )}
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 18, padding: '16px 22px 20px' }}>
                {sections.map((section) => (
                  <section key={section.heading}>
                    <h4 style={{ margin: '0 0 8px', fontSize: 11, fontWeight: 700, letterSpacing: 0.4, textTransform: 'uppercase', color: 'var(--c-main)' }}>{section.heading}</h4>
                    <dl style={{ margin: 0, display: 'grid', gap: 8 }}>
                      {section.items.map((item, i) => (
                        <div key={item.name || i} style={{ display: item.name ? 'grid' : 'block', gridTemplateColumns: '170px 1fr', gap: 12, fontSize: 13, lineHeight: 1.5 }}>
                          {item.name && <dt style={{ fontWeight: 600 }}>{item.name}</dt>}
                          <dd style={{ margin: 0, color: 'rgba(var(--c-text-rgb), 0.8)' }}>{item.text}</dd>
                        </div>
                      ))}
                    </dl>
                  </section>
                ))}
              </div>
            </div>
          </div>,
          document.body,
        )}
    </>
  )
}

export default HelpTip

import { useEffect, useId, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react'
import { createPortal } from 'react-dom'

export type DropdownOption = { value: string; label: string; hint?: string }

type Props = {
  label: string
  value: string
  options: DropdownOption[]
  onChange: (value: string) => void
  placeholder?: string
  disabled?: boolean
  style?: CSSProperties
}

const NAVY = 'var(--c-text)'
const MAX_LIST = 264

const css = `
.dd-btn { transition: border-color .15s, box-shadow .15s; }
.dd-btn:hover:not(:disabled) { border-color: rgba(var(--c-text-rgb), 0.45) !important; }
.dd-btn:focus-visible, .dd-btn[aria-expanded="true"] { outline: none; border-color: var(--c-main) !important; box-shadow: 0 0 0 3px rgba(var(--c-main-rgb), 0.15); }
.dd-list { scrollbar-width: thin; animation: dd-in .12s ease-out; }
@keyframes dd-in { from { opacity: 0; transform: translateY(-4px); } to { opacity: 1; transform: none; } }
@media (prefers-reduced-motion: reduce) { .dd-list { animation: none; } }
`

// Select box in the app's own design. The list is drawn on top of the page, so no card can cut it off.
function Dropdown({ label, value, options, onChange, placeholder = 'Select', disabled, style }: Props) {
  const [place, setPlace] = useState<CSSProperties | null>(null)
  const [active, setActive] = useState(0)
  const button = useRef<HTMLButtonElement>(null)
  const list = useRef<HTMLUListElement>(null)
  const id = useId()
  const open = place !== null
  const selected = options.find((o) => o.value === value)

  // Below the button, or above it when there is more room
  const position = () => {
    if (!button.current) return
    const r = button.current.getBoundingClientRect()
    const below = window.innerHeight - r.bottom - 12
    const up = below < Math.min(MAX_LIST, options.length * 38 + 12) && r.top > below
    setPlace({
      left: r.left,
      width: r.width,
      maxHeight: Math.min(MAX_LIST, up ? r.top - 12 : below),
      ...(up ? { bottom: window.innerHeight - r.top + 4 } : { top: r.bottom + 4 }),
    })
  }
  const show = () => {
    setActive(Math.max(0, options.findIndex((o) => o.value === value)))
    position()
  }
  const close = () => setPlace(null)
  const pick = (next: string) => {
    onChange(next)
    close()
    button.current?.focus()
  }

  useEffect(() => {
    if (!open) return
    const onOutside = (e: Event) => {
      const target = e.target as Node
      if (!list.current?.contains(target) && !button.current?.contains(target)) close()
    }
    document.addEventListener('mousedown', onOutside)
    // The list follows its button when the page behind it scrolls
    const onScroll = (e: Event) => {
      if (e.target !== list.current) position()
    }
    document.addEventListener('scroll', onScroll, true)
    window.addEventListener('resize', close)
    return () => {
      document.removeEventListener('mousedown', onOutside)
      document.removeEventListener('scroll', onScroll, true)
      window.removeEventListener('resize', close)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])

  useEffect(() => {
    if (open) list.current?.children[active]?.scrollIntoView({ block: 'nearest' })
  }, [open, active])

  const onKeyDown = (e: KeyboardEvent) => {
    if (!open) {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault()
        show()
      }
      return
    }
    if (e.key === 'Escape' || e.key === 'Tab') close()
    else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      const step = e.key === 'ArrowDown' ? 1 : -1
      setActive((i) => Math.min(options.length - 1, Math.max(0, i + step)))
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      if (options[active]) pick(options[active].value)
    }
  }

  return (
    <>
      <style>{css}</style>
      <button
        ref={button}
        type="button"
        role="combobox"
        aria-label={label}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        aria-activedescendant={open ? `${id}-${active}` : undefined}
        disabled={disabled}
        onClick={() => (open ? close() : show())}
        onKeyDown={onKeyDown}
        className="dd-btn"
        style={{
          height: 38,
          padding: '0 10px 0 12px',
          borderRadius: 6,
          border: '1px solid rgba(var(--c-text-rgb), 0.22)',
          backgroundColor: 'var(--c-card)',
          color: selected ? NAVY : 'rgba(var(--c-text-rgb), 0.55)',
          fontSize: 13,
          fontWeight: 600,
          textAlign: 'left',
          cursor: disabled ? 'not-allowed' : 'pointer',
          opacity: disabled ? 0.6 : 1,
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 8,
          ...style,
        }}
      >
        <span style={{ minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {selected?.label ?? placeholder}
          {selected?.hint && <span style={{ marginLeft: 8, fontWeight: 500, color: 'rgba(var(--c-text-rgb), 0.6)' }}>{selected.hint}</span>}
        </span>
        <svg viewBox="0 0 24 24" width={16} height={16} fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ flexShrink: 0, opacity: 0.7, transition: 'transform .15s', transform: open ? 'rotate(180deg)' : undefined }}>
          <path d="m6 9 6 6 6-6" />
        </svg>
      </button>

      {place &&
        createPortal(
          <ul
            ref={list}
            id={id}
            role="listbox"
            aria-label={label}
            className="dd-list"
            style={{ ...place, position: 'fixed', zIndex: 70, margin: 0, padding: 6, boxSizing: 'border-box', overflowY: 'auto', listStyle: 'none', borderRadius: 8, backgroundColor: 'var(--c-card)', border: '1px solid rgba(var(--c-text-rgb), 0.12)', boxShadow: '0 12px 28px rgba(var(--c-dark-rgb), 0.18)' }}
          >
            {options.length === 0 && <li style={{ padding: '9px 10px', fontSize: 13, color: 'rgba(var(--c-text-rgb), 0.6)' }}>No more users to select</li>}
            {options.map((o, i) => {
              const on = o.value === value
              return (
                <li
                  key={o.value}
                  id={`${id}-${i}`}
                  role="option"
                  aria-selected={on}
                  onMouseEnter={() => setActive(i)}
                  onClick={() => pick(o.value)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    padding: '9px 10px',
                    borderRadius: 6,
                    cursor: 'pointer',
                    fontSize: 13,
                    fontWeight: on ? 700 : 500,
                    color: on ? 'var(--c-main-ink)' : NAVY,
                    backgroundColor: on ? 'rgba(var(--c-main-rgb), 0.1)' : i === active ? 'rgba(var(--c-text-rgb), 0.06)' : 'transparent',
                  }}
                >
                  <span style={{ minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{o.label}</span>
                  {o.hint && <span style={{ fontSize: 12, fontWeight: 500, color: 'rgba(var(--c-text-rgb), 0.6)', whiteSpace: 'nowrap' }}>{o.hint}</span>}
                  {on && (
                    <svg viewBox="0 0 24 24" width={15} height={15} fill="none" stroke="currentColor" strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ marginLeft: 'auto', flexShrink: 0 }}>
                      <path d="m5 12 5 5 9-10" />
                    </svg>
                  )}
                </li>
              )
            })}
          </ul>,
          document.body,
        )}
    </>
  )
}

export default Dropdown

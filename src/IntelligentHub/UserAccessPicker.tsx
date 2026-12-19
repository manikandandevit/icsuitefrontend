import { useEffect, useRef, useState, type ReactNode } from 'react'
import type { AgentUser } from '../api/agentApi'

const BROWN = 'var(--c-text)'
const ORANGE = 'var(--c-accent)'
const MUTED = 'rgba(var(--c-text-rgb), 0.6)'
const BORDER = 'rgba(var(--c-text-rgb), 0.15)'

const LockIcon = () => (
  <svg viewBox="0 0 24 24" width={13} height={13} fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" aria-hidden="true">
    <rect x="5" y="11" width="14" height="10" rx="2" />
    <path d="M8 11V8a4 4 0 0 1 8 0v3" />
  </svg>
)

const Avatar = ({ user, size = 26 }: { user: AgentUser; size?: number }) =>
  user.profileImage ? (
    <img src={user.profileImage} alt="" style={{ width: size, height: size, borderRadius: '50%', objectFit: 'cover', flexShrink: 0 }} />
  ) : (
    <span style={{ width: size, height: size, flexShrink: 0, borderRadius: '50%', backgroundColor: 'var(--c-main)', color: 'var(--c-button-ink)', fontSize: size * 0.42, fontWeight: 700, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', textTransform: 'uppercase' }}>
      {user.userName.slice(0, 1)}
    </span>
  )

type Props = {
  users: AgentUser[]
  selected: string[]
  onChange: (ids: string[]) => void
  readOnly?: boolean
}

// Multi-select of users who can see the agent. Superadmin is always included and can't be removed.
function UserAccessPicker({ users, selected, onChange, readOnly }: Props) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const boxRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const close = (e: MouseEvent) => {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [open])

  const picked = users.filter((u) => selected.includes(u.id))
  const q = query.trim().toLowerCase()
  const matches = users.filter((u) => !q || u.userName.toLowerCase().includes(q) || u.email.toLowerCase().includes(q))
  const toggle = (id: string) => onChange(selected.includes(id) ? selected.filter((x) => x !== id) : [...selected, id])
  const allPicked = users.length > 0 && picked.length === users.length

  const chip = (content: ReactNode, key: string, locked?: boolean, onRemove?: () => void) => (
    <span
      key={key}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 6,
        padding: '4px 10px 4px 4px',
        borderRadius: 999,
        fontSize: 13,
        fontWeight: 500,
        color: locked ? '#FFFFFF' : BROWN,
        backgroundColor: locked ? 'var(--c-dark)' : 'rgba(var(--c-main-rgb), 0.12)',
        border: locked ? 'none' : '1px solid rgba(var(--c-main-rgb), 0.35)',
      }}
    >
      {content}
      {onRemove && !readOnly && (
        <button type="button" onClick={onRemove} aria-label="Remove" style={{ border: 'none', background: 'transparent', cursor: 'pointer', color: MUTED, padding: 0, fontSize: 16, lineHeight: 1 }}>
          ×
        </button>
      )}
    </span>
  )

  return (
    <div ref={boxRef} style={{ position: 'relative', display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
        {chip(
          <>
            <span style={{ width: 26, height: 26, borderRadius: '50%', backgroundColor: ORANGE, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
              <LockIcon />
            </span>
            Superadmin <span style={{ fontSize: 11, opacity: 0.75 }}>· always included</span>
          </>,
          'superadmin',
          true,
        )}
        {picked.map((u) =>
          chip(
            <>
              <Avatar user={u} />
              {u.userName}
            </>,
            u.id,
            false,
            () => toggle(u.id),
          ),
        )}
      </div>

      {!readOnly && (
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 10,
            height: 42,
            padding: '0 12px',
            borderRadius: 6,
            border: `1px solid ${open ? ORANGE : BORDER}`,
            backgroundColor: 'var(--c-card)',
            color: picked.length ? BROWN : MUTED,
            fontSize: 14,
            cursor: 'pointer',
            boxShadow: open ? '0 0 0 3px rgba(var(--c-accent-soft-rgb),.15)' : 'none',
          }}
        >
          {picked.length ? `${picked.length} user${picked.length === 1 ? '' : 's'} selected` : 'Select users who can view this agent'}
          <svg viewBox="0 0 24 24" width={16} height={16} fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" aria-hidden="true" style={{ transform: open ? 'rotate(180deg)' : 'none', transition: 'transform .2s' }}>
            <path d="m6 9 6 6 6-6" />
          </svg>
        </button>
      )}

      {open && !readOnly && (
        <div
          className="ca-in"
          style={{ borderRadius: 8, border: `1px solid ${BORDER}`, backgroundColor: 'var(--c-card)', boxShadow: '0 14px 34px rgba(var(--c-dark-rgb),.18)', overflow: 'hidden' }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: 10, borderBottom: `1px solid ${BORDER}` }}>
            <input
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by name or email"
              style={{ flex: 1, minWidth: 0, height: 34, padding: '0 10px', borderRadius: 6, border: `1px solid ${BORDER}`, outline: 'none', fontSize: 13, color: BROWN }}
            />
            <button
              type="button"
              onClick={() => onChange(allPicked ? [] : users.map((u) => u.id))}
              style={{ border: 'none', background: 'transparent', color: ORANGE, fontWeight: 600, fontSize: 12, cursor: 'pointer', whiteSpace: 'nowrap' }}
            >
              {allPicked ? 'Clear all' : 'Select all'}
            </button>
          </div>
          <div style={{ maxHeight: 240, overflowY: 'auto', padding: 6 }}>
            {matches.length === 0 && <div style={{ padding: 12, fontSize: 13, color: MUTED }}>{users.length ? 'No users match.' : 'No other users yet.'}</div>}
            {matches.map((u) => {
              const on = selected.includes(u.id)
              return (
                <label
                  key={u.id}
                  className="ca-row"
                  style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 10px', borderRadius: 6, cursor: 'pointer', backgroundColor: on ? 'rgba(var(--c-accent-soft-rgb),.06)' : 'transparent' }}
                >
                  <input type="checkbox" checked={on} onChange={() => toggle(u.id)} style={{ width: 16, height: 16, accentColor: BROWN, margin: 0, cursor: 'pointer' }} />
                  <Avatar user={u} size={28} />
                  <span style={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}>
                    <span style={{ fontSize: 13, fontWeight: 600, color: BROWN, textTransform: 'capitalize' }}>{u.userName}</span>
                    <span style={{ fontSize: 12, color: MUTED, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{u.email}</span>
                  </span>
                </label>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}

export default UserAccessPicker

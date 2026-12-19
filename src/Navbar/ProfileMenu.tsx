import { useEffect, useRef, useState } from 'react'
import { authApi, type AuthUser } from '../api/authApi'

const menuItems = [
  {
    label: 'Profile',
    href: '/profile',
    icon: 'M12 12a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9Zm0 2c-4.42 0-8 2.69-8 6v1h16v-1c0-3.31-3.58-6-8-6Z',
  },
  {
    label: 'Account Security',
    href: '/account-security',
    icon: 'M12 1.5 3.75 4.88v6.07c0 5.1 3.52 9.86 8.25 11.05 4.73-1.19 8.25-5.95 8.25-11.05V4.88L12 1.5Zm-1.2 14.7-3.6-3.6 1.4-1.4 2.2 2.2 5-5 1.4 1.4-6.4 6.4Z',
  },
]

const logoutIcon =
  'M10 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h5v-2H5V5h5V3Zm6.59 4.59L15.17 9l2 2H9v2h8.17l-2 2 1.42 1.41L21 12l-4.41-4.41Z'

// Profile picture button with a dropdown card (Profile, Account Security, Logout)
function ProfileMenu({ user }: { user: AuthUser | null }) {
  const [open, setOpen] = useState(false)
  const [confirmLogout, setConfirmLogout] = useState(false)
  const [loggingOut, setLoggingOut] = useState(false)
  const wrapperRef = useRef<HTMLDivElement>(null)

  // Close on outside click or Escape
  useEffect(() => {
    if (!open && !confirmLogout) return
    const onClick = (e: MouseEvent) => {
      if (open && !wrapperRef.current?.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false)
        if (!loggingOut) setConfirmLogout(false)
      }
    }
    document.addEventListener('mousedown', onClick)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onClick)
      document.removeEventListener('keydown', onKey)
    }
  }, [open, confirmLogout, loggingOut])

  const handleLogoutClick = () => {
    setOpen(false)
    setConfirmLogout(true)
  }

  const handleConfirmLogout = async () => {
    setLoggingOut(true)
    await authApi.logout()
    window.location.href = '/'
  }

  return (
    <div ref={wrapperRef} className="relative">
      <button
        type="button"
        aria-label="Profile menu"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className={`flex h-8 w-8 cursor-pointer items-center justify-center overflow-hidden rounded-full p-0 ${user?.profileImage ? '' : 'items-end'}`}
        style={{
          backgroundImage: user?.profileImage ? undefined : 'linear-gradient(145deg, var(--c-accent-2), var(--c-accent))',
          border: '2px solid #FFFFFF',
          boxShadow: '0 2px 4px rgba(0, 0, 0, 0.35)',
        }}
      >
        {user?.profileImage ? (
          <img src={user.profileImage} alt={user.userName} className="h-full w-full object-cover object-top" />
        ) : (
          <svg viewBox="0 0 24 24" fill="#FFFFFF" aria-hidden="true" className="h-[26px] w-[26px] translate-y-[3px]">
            <path d={menuItems[0].icon} />
          </svg>
        )}
      </button>

      {open && (
        <div
          role="menu"
          style={{
            // Opens fully below the 68px navbar, kept inside the right edge of the screen
            position: 'fixed',
            top: 68 + 8,
            right: 16,
            zIndex: 50,
            width: 200,
            padding: 8,
            backgroundColor: 'var(--c-card)',
            borderRadius: 6,
            boxShadow: '0 10px 25px rgba(0, 0, 0, 0.25)',
          }}
        >
          {menuItems.map((item) => (
            <MenuRow
              key={item.label}
              label={item.label}
              icon={item.icon}
              onClick={() => {
                setOpen(false)
                if (item.href) window.location.href = item.href
              }}
            />
          ))}

          <div style={{ height: 1, margin: '6px 8px', backgroundColor: 'rgba(var(--c-text-rgb), 0.12)' }} />

          <MenuRow label="Logout" icon={logoutIcon} onClick={handleLogoutClick} danger />
        </div>
      )}

      {confirmLogout && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="logout-confirm-title"
          onClick={() => !loggingOut && setConfirmLogout(false)}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 100,
            backgroundColor: 'rgba(0, 0, 0, 0.55)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 16,
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: '100%',
              maxWidth: 280,
              backgroundColor: 'var(--c-card)',
              borderRadius: 6,
              padding: 18,
              boxShadow: '0 14px 32px rgba(0, 0, 0, 0.28)',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              textAlign: 'center',
              gap: 10,
            }}
          >
            <span
              style={{
                width: 38,
                height: 38,
                borderRadius: '50%',
                backgroundColor: 'rgba(198, 40, 40, 0.12)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <svg viewBox="0 0 24 24" fill="#C62828" aria-hidden="true" style={{ width: 18, height: 18 }}>
                <path d={logoutIcon} />
              </svg>
            </span>

            <div>
              <h2 id="logout-confirm-title" style={{ margin: 0, fontSize: 15, fontWeight: 700, color: 'var(--c-text)' }}>
                Are you sure?
              </h2>
              <p style={{ margin: '4px 0 0', fontSize: 12, color: 'rgba(var(--c-text-rgb), 0.7)' }}>
                Do you want to log out?
              </p>
            </div>

            <div style={{ display: 'flex', gap: 8, width: '100%', marginTop: 4 }}>
              <button
                type="button"
                disabled={loggingOut}
                onClick={() => setConfirmLogout(false)}
                style={{
                  flex: 1,
                  height: 34,
                  borderRadius: 4,
                  border: '1px solid var(--c-text)',
                  backgroundColor: 'var(--c-card)',
                  color: 'var(--c-text)',
                  fontSize: 12,
                  fontWeight: 600,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 6,
                }}
              >
                <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" style={{ width: 14, height: 14 }}>
                  <path d="M18.3 5.71 12 12l6.3 6.29-1.41 1.42L10.59 13.4 4.29 19.71 2.88 18.3 9.17 12 2.88 5.71 4.29 4.29 10.59 10.6l6.3-6.31 1.41 1.42Z" />
                </svg>
                No
              </button>
              <button
                type="button"
                disabled={loggingOut}
                onClick={handleConfirmLogout}
                style={{
                  flex: 1,
                  height: 34,
                  borderRadius: 4,
                  border: 0,
                  backgroundColor: 'var(--c-button)',
                  color: 'var(--c-button-ink)',
                  fontSize: 12,
                  fontWeight: 600,
                  cursor: 'pointer',
                  opacity: loggingOut ? 0.65 : 1,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 6,
                }}
              >
                <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" style={{ width: 14, height: 14 }}>
                  <path d={logoutIcon} />
                </svg>
                {loggingOut ? 'Logging out...' : 'Yes'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default ProfileMenu

type MenuRowProps = {
  label: string
  icon: string
  onClick: () => void
  danger?: boolean
}

// One row in the profile card. Inline styles so spacing always applies.
function MenuRow({ label, icon, onClick, danger = false }: MenuRowProps) {
  const [hover, setHover] = useState(false)
  const color = danger ? '#C62828' : 'var(--c-text)'
  const tint = danger ? 'rgba(198, 40, 40, 0.10)' : 'rgba(var(--c-text-rgb), 0.08)'

  return (
    <button
      type="button"
      role="menuitem"
      onClick={onClick}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 12,
        width: '100%',
        padding: '8px 12px',
        border: 0,
        borderRadius: 4,
        cursor: 'pointer',
        textAlign: 'left',
        fontSize: 13,
        fontWeight: danger ? 600 : 500,
        color,
        backgroundColor: hover ? tint : 'transparent',
      }}
    >
      <span
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          width: 28,
          height: 28,
          flexShrink: 0,
          borderRadius: '50%',
          backgroundColor: tint,
        }}
      >
        <svg viewBox="0 0 24 24" fill={color} aria-hidden="true" style={{ width: 14, height: 14 }}>
          <path d={icon} />
        </svg>
      </span>
      {label}
    </button>
  )
}

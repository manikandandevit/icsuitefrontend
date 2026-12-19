import { useEffect, useState } from 'react'
import SidebarToggle from '../Sidebar/SidebarToggle'
import ProfileMenu from './ProfileMenu'
import { useLogos } from '../theme/branding'
import { SIDEBAR_WIDTH, SIDEBAR_COLLAPSED_WIDTH } from '../Sidebar/sidebar.constants'
import { authApi, getStoredUser, type AuthUser } from '../api/authApi'

const ROUTE_TITLES: Record<string, string> = {
  '/homepage': 'Home',
  '/profile': 'Profile',
  '/account-security': 'Account Security',
  '/team-permission': 'Teams & Permission',
  '/audit-log': 'Audit Log',
  '/knowledge-source': 'Knowledge Source',
  '/knowledge-source/documents': 'Internal Documents',
  '/intelligent-hub': 'Intelligent Hub',
  '/intelligent-hub/create': 'Create Agent',
  '/intelligent-hub/chat': 'Agent Chat',
  '/command-center': 'Command Center',
}

type Props = {
  title?: string
  sidebarCollapsed: boolean
  onToggleSidebar: () => void
}

function Navbar({ title, sidebarCollapsed, onToggleSidebar }: Props) {
  const width = sidebarCollapsed ? SIDEBAR_COLLAPSED_WIDTH : SIDEBAR_WIDTH
  const { logo, icon } = useLogos()
  const pageTitle = title || ROUTE_TITLES[window.location.pathname] || ''
  const [user, setUser] = useState<AuthUser | null>(() => getStoredUser())

  useEffect(() => {
    authApi.getMe().then(setUser).catch(() => {})
    const onUserUpdated = () => setUser(getStoredUser())
    window.addEventListener('csuite-user-updated', onUserUpdated)
    return () => window.removeEventListener('csuite-user-updated', onUserUpdated)
  }, [])

  return (
    <header className="flex w-full shrink-0 items-center bg-[color:var(--c-navbar)] text-[color:var(--c-navbar-ink)]" style={{ height: 68 }}>
      {/* Logo area always lines up with the sidebar below */}
      <div
        className="flex h-full shrink-0 items-center transition-[width] duration-200"
        style={{ width }}
      >
        {sidebarCollapsed ? (
          // Collapsed: only the small tab bar logo. Click it to open the sidebar again.
          <button
            type="button"
            onClick={onToggleSidebar}
            aria-label="Expand sidebar"
            title="Expand sidebar"
            className="mx-auto flex cursor-pointer items-center justify-center rounded-[4px] border-0 bg-white p-1 shadow-xs"
          >
            <img
              src={icon}
              alt="CSuite"
              className="pointer-events-none h-8 w-8 select-none object-contain"
            />
          </button>
        ) : (
          // Expanded: full product logo + arrow button
          <div className="flex w-full items-center justify-between pl-6 pr-3">
            <div className="flex items-center rounded-[4px] bg-white px-2.5 py-1 shadow-xs">
              <img
                src={logo}
                alt="CSuite"
                className="pointer-events-none h-[28px] w-auto max-w-[155px] select-none object-contain"
              />
            </div>
            <SidebarToggle collapsed={sidebarCollapsed} onToggle={onToggleSidebar} />
          </div>
        )}
      </div>

      {/* Current page heading in the navbar */}
      {pageTitle && (
        <h1 className="m-0 pl-3 text-lg font-semibold tracking-wide">{pageTitle}</h1>
      )}

      {/* Username + user type, then profile picture at the right end */}
      <div className="ml-auto flex items-center gap-3 pr-8">
        <div className="flex flex-col items-end leading-tight">
          <span className="text-sm font-semibold capitalize">{user?.userName || 'User'}</span>
          <span className="text-xs font-normal opacity-60">{user?.typeofUser || ''}</span>
        </div>
        <ProfileMenu user={user} />
      </div>
    </header>
  )
}

export default Navbar

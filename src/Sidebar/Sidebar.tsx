import { useEffect, useState } from 'react'
import { SIDEBAR_WIDTH, SIDEBAR_COLLAPSED_WIDTH } from './sidebar.constants'
import { SETTINGS_MODULES, authApi, canViewAny, getStoredUser, type AuthUser } from '../api/authApi'

type Props = {
  collapsed: boolean
}

// moduleKeys: the item shows when the user can view at least one of them
type NavItem = { label: string; href: string; moduleKeys: string[]; icon: string }

const navItems: NavItem[] = [
  {
    label: 'Command Center',
    href: '/command-center',
    moduleKeys: ['command_center'],
    icon: 'M3 13h8V3H3v10Zm0 8h8v-6H3v6Zm10 0h8V11h-8v10Zm0-18v6h8V3h-8Z',
  },
  {
    label: 'Intelligent Hub',
    href: '/intelligent-hub',
    moduleKeys: ['intelligent_hub'],
    icon: 'M20 9V7c0-1.1-.9-2-2-2h-3c0-1.66-1.34-3-3-3S9 3.34 9 5H6c-1.1 0-2 .9-2 2v2c-1.66 0-3 1.34-3 3s1.34 3 3 3v4c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2v-4c1.66 0 3-1.34 3-3s-1.34-3-3-3Zm-2 10H6V7h12v12Zm-9-6c-.83 0-1.5-.67-1.5-1.5S8.17 10 9 10s1.5.67 1.5 1.5S9.83 13 9 13Zm7.5-1.5c0 .83-.67 1.5-1.5 1.5s-1.5-.67-1.5-1.5.67-1.5 1.5-1.5 1.5.67 1.5 1.5ZM8 15h8v2H8v-2Z',
  },
  {
    label: 'Knowledge Source',
    href: '/knowledge-source',
    moduleKeys: ['knowledge_source'],
    icon: 'M18 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2ZM9 4h2v5l-1-.75L9 9V4Zm9 16H6V4h1v9l3-2.25L13 13V4h5v16Z',
  },
  {
    label: 'Upload Document',
    href: '/knowledge-source/documents',
    moduleKeys: ['upload_document'],
    icon: 'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8l-6-6Zm-1 13v4h-2v-4H8l4-4 4 4h-3Zm0-6V3.5L18.5 9H13Z',
  },
  {
    label: 'Reports',
    href: '/reports',
    moduleKeys: ['reports'],
    icon: 'M19 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V5a2 2 0 0 0-2-2ZM9 17H7v-7h2v7Zm4 0h-2V7h2v10Zm4 0h-2v-4h2v4Z',
  },
  {
    label: 'Actions',
    href: '/actions',
    moduleKeys: ['actions'],
    icon: 'M19 3h-4.18C14.4 1.84 13.3 1 12 1s-2.4.84-2.82 2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V5a2 2 0 0 0-2-2Zm-7 0a1 1 0 1 1 0 2 1 1 0 0 1 0-2Zm-2 14-4-4 1.41-1.41L10 14.17l6.59-6.58L18 9l-8 8Z',
  },
  {
    label: 'Approval & Governance',
    href: '/approval-governance',
    moduleKeys: ['approval_governance'],
    icon: 'M12 1.5 3.75 4.88v6.07c0 5.1 3.52 9.86 8.25 11.05 4.73-1.19 8.25-5.95 8.25-11.05V4.88L12 1.5Zm-1.2 14.7-3.6-3.6 1.4-1.4 2.2 2.2 5-5 1.4 1.4-6.4 6.4Z',
  },
  {
    label: 'Teams & Permission',
    href: '/team-permission',
    moduleKeys: ['teams_permission'],
    icon: 'M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5s-3 1.34-3 3 1.34 3 3 3Zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5 5 6.34 5 8s1.34 3 3 3Zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5Zm8 0c-.29 0-.62.02-.97.05 1.16.84 1.97 1.97 1.97 3.45V19h6v-2.5c0-2.33-4.67-3.5-7-3.5Z',
  },
  {
    label: 'Audit Log',
    href: '/audit-log',
    moduleKeys: ['audit_log'],
    icon: 'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8l-6-6Zm2 16H8v-2h8v2Zm0-4H8v-2h8v2Zm-3-5V3.5L18.5 9H13Z',
  },
  {
    label: 'Settings',
    href: '/settings',
    moduleKeys: SETTINGS_MODULES,
    icon: 'M19.14 12.94c.04-.3.06-.61.06-.94 0-.32-.02-.64-.07-.94l2.03-1.58a.49.49 0 0 0 .12-.61l-1.92-3.32a.49.49 0 0 0-.59-.22l-2.39.96a7.02 7.02 0 0 0-1.62-.94l-.36-2.54a.484.484 0 0 0-.48-.41h-3.84c-.24 0-.43.17-.47.41l-.36 2.54a7.02 7.02 0 0 0-1.62.94l-2.39-.96a.49.49 0 0 0-.59.22L2.74 8.87c-.12.21-.08.47.12.61l2.03 1.58c-.05.3-.07.62-.07.94s.02.64.07.94l-2.03 1.58a.49.49 0 0 0-.12.61l1.92 3.32c.12.22.37.29.59.22l2.39-.96c.5.38 1.04.7 1.62.94l.36 2.54c.05.24.24.41.48.41h3.84c.24 0 .44-.17.47-.41l.36-2.54c.58-.24 1.12-.56 1.62-.94l2.39.96c.22.08.47 0 .59-.22l1.92-3.32c.12-.22.07-.47-.12-.61l-2.01-1.58ZM12 15.6A3.6 3.6 0 1 1 12 8.4a3.6 3.6 0 0 1 0 7.2Z',
  },
]

const tooltipCss = `
@keyframes sb-tip-in { from { opacity: 0; transform: translate(-6px, -50%); } to { opacity: 1; transform: translate(0, -50%); } }
.sb-tip { animation: sb-tip-in .16s ease-out; }
@media (prefers-reduced-motion: reduce) { .sb-tip { animation: none; } }
`

type Tip = { label: string; top: number; left: number }

// Tooltip with an arrow pointing back at the hovered icon (fixed, so it floats above the page content)
function SidebarTooltip({ tip }: { tip: Tip }) {
  return (
    <div
      role="tooltip"
      className="sb-tip pointer-events-none fixed z-50 flex items-center"
      style={{ top: tip.top, left: tip.left, transform: 'translateY(-50%)' }}
    >
      <span
        aria-hidden="true"
        style={{
          width: 0,
          height: 0,
          borderTop: '7px solid transparent',
          borderBottom: '7px solid transparent',
          borderRight: '7px solid var(--c-accent)',
        }}
      />
      <span
        className="whitespace-nowrap rounded-md text-xs font-semibold text-white"
        style={{
          padding: '7px 12px',
          backgroundColor: 'var(--c-dark-3)',
          borderLeft: '3px solid var(--c-accent)',
          boxShadow: '0 8px 20px rgba(0, 0, 0, 0.3)',
        }}
      >
        {tip.label}
      </span>
    </div>
  )
}

function Sidebar({ collapsed }: Props) {
  const [tip, setTip] = useState<Tip | null>(null)

  // Hide the tooltip when the sidebar is expanded (labels are visible then)
  useEffect(() => {
    if (!collapsed) setTip(null)
  }, [collapsed])

  const showTip = (label: string) => (e: { currentTarget: HTMLElement }) => {
    if (!collapsed) return
    const r = e.currentTarget.getBoundingClientRect()
    setTip({ label, top: r.top + r.height / 2, left: r.right + 10 })
  }

  const width = collapsed ? SIDEBAR_COLLAPSED_WIDTH : SIDEBAR_WIDTH
  const currentPath = window.location.pathname
  const [user, setUser] = useState<AuthUser | null>(() => getStoredUser())

  useEffect(() => {
    authApi.getMe().then(setUser).catch(() => {})
    const onUpdated = () => setUser(getStoredUser())
    window.addEventListener('csuite-user-updated', onUpdated)
    return () => window.removeEventListener('csuite-user-updated', onUpdated)
  }, [])

  const visibleItems = navItems.filter((item) => canViewAny(user, item.moduleKeys))

  return (
    <aside
      className="flex h-full shrink-0 flex-col bg-[color:var(--c-sidebar)] px-3 py-4 transition-[width,min-width] duration-200"
      style={{ width, minWidth: width }}
    >
      <style>{tooltipCss}</style>
      {tip && <SidebarTooltip tip={tip} />}
      <nav className="flex flex-col gap-1.5">
        {visibleItems.map((item) => {
          const active =
            currentPath === item.href ||
            (item.href !== '/knowledge-source' && currentPath.startsWith(`${item.href}/`))
          return (
            <a
              key={item.href}
              href={item.href}
              aria-label={collapsed ? item.label : undefined}
              onMouseEnter={showTip(item.label)}
              onMouseLeave={() => setTip(null)}
              onFocus={showTip(item.label)}
              onBlur={() => setTip(null)}
              className={`flex items-center rounded-md py-2.5 text-sm font-medium no-underline transition-colors ${
                collapsed ? 'justify-center px-0' : 'gap-3 px-3'
              } ${
                active
                  ? 'bg-[color:var(--c-sidebar-active)] text-[color:var(--c-sidebar-active-ink)] font-semibold shadow-sm'
                  : 'text-[color:var(--c-sidebar-ink)] opacity-85 hover:bg-[color:var(--c-sidebar-hover)] hover:opacity-100'
              }`}
            >
              <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className="h-5 w-5 shrink-0">
                <path d={item.icon} />
              </svg>
              {!collapsed && <span className="truncate">{item.label}</span>}
            </a>
          )
        })}
      </nav>
    </aside>
  )
}

export default Sidebar

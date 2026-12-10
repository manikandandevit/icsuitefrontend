import { useEffect, useState } from 'react'
import { SIDEBAR_WIDTH, SIDEBAR_COLLAPSED_WIDTH } from './sidebar.constants'
import { authApi, getStoredUser, hasPermission, type AuthUser } from '../api/authApi'

type Props = {
  collapsed: boolean
}

type NavItem = { label: string; href: string; moduleKey?: string; icon: string }

const navItems: NavItem[] = [
  {
    label: 'Command Center',
    href: '/command-center',
    moduleKey: 'command_center',
    icon: 'M3 13h8V3H3v10Zm0 8h8v-6H3v6Zm10 0h8V11h-8v10Zm0-18v6h8V3h-8Z',
  },
  {
    label: 'Intelligent Hub',
    href: '/intelligent-hub',
    moduleKey: 'intelligent_hub',
    icon: 'M20 9V7c0-1.1-.9-2-2-2h-3c0-1.66-1.34-3-3-3S9 3.34 9 5H6c-1.1 0-2 .9-2 2v2c-1.66 0-3 1.34-3 3s1.34 3 3 3v4c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2v-4c1.66 0 3-1.34 3-3s-1.34-3-3-3Zm-2 10H6V7h12v12Zm-9-6c-.83 0-1.5-.67-1.5-1.5S8.17 10 9 10s1.5.67 1.5 1.5S9.83 13 9 13Zm7.5-1.5c0 .83-.67 1.5-1.5 1.5s-1.5-.67-1.5-1.5.67-1.5 1.5-1.5 1.5.67 1.5 1.5ZM8 15h8v2H8v-2Z',
  },
  {
    label: 'Knowledge Source',
    href: '/knowledge-source',
    moduleKey: 'knowledge_source',
    icon: 'M18 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2ZM9 4h2v5l-1-.75L9 9V4Zm9 16H6V4h1v9l3-2.25L13 13V4h5v16Z',
  },
  {
    label: 'Teams & Permission',
    href: '/team-permission',
    moduleKey: 'teams_permission',
    icon: 'M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5s-3 1.34-3 3 1.34 3 3 3Zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5 5 6.34 5 8s1.34 3 3 3Zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5Zm8 0c-.29 0-.62.02-.97.05 1.16.84 1.97 1.97 1.97 3.45V19h6v-2.5c0-2.33-4.67-3.5-7-3.5Z',
  },
  {
    label: 'Audit Log',
    href: '/audit-log',
    moduleKey: 'audit_log',
    icon: 'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8l-6-6Zm2 16H8v-2h8v2Zm0-4H8v-2h8v2Zm-3-5V3.5L18.5 9H13Z',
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
          borderRight: '7px solid #FF6B00',
        }}
      />
      <span
        className="whitespace-nowrap rounded-md text-xs font-semibold text-white"
        style={{
          padding: '7px 12px',
          backgroundColor: '#0F2A6B',
          borderLeft: '3px solid #FF6B00',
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

  const visibleItems = navItems.filter(
    (item) => !item.moduleKey || hasPermission(user, item.moduleKey, 'view'),
  )

  return (
    <aside
      className="flex h-full shrink-0 flex-col bg-[#0B1F4D] px-3 py-4 transition-[width,min-width] duration-200"
      style={{ width, minWidth: width }}
    >
      <style>{tooltipCss}</style>
      {tip && <SidebarTooltip tip={tip} />}
      <nav className="flex flex-col gap-1.5">
        {visibleItems.map((item) => {
          const active = currentPath === item.href || currentPath.startsWith(`${item.href}/`)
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
                  ? 'bg-[#0047FF] text-white font-semibold shadow-sm'
                  : 'text-white/85 hover:bg-white/10 hover:text-white'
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

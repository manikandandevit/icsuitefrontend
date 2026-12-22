import { useState, type CSSProperties } from 'react'
import AppLayout from '../Layout/AppLayout'
import RolesPanel from './RolesPanel'
import TeamsPanel from './TeamsPanel'
import PermissionPanel from './PermissionPanel'
import ApproversPanel from './ApproversPanel'
import RiskTiersPanel from './RiskTiersPanel'
import LifecyclePanel from './LifecyclePanel'

type Tab = 'roles' | 'teams' | 'permission' | 'lifecycle' | 'approvers' | 'risk-tiers'

const BROWN = 'var(--c-text)'
const TAN = 'var(--c-main)'

const tabs: { id: Tab; label: string; icon: string }[] = [
  {
    id: 'roles',
    label: 'Roles',
    icon: 'M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4Zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4Zm7.5-7.5L18 8l1.5 1.5L21 8l-1.5-1.5Z',
  },
  {
    id: 'teams',
    label: 'Teams',
    icon: 'M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5s-3 1.34-3 3 1.34 3 3 3Zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5 5 6.34 5 8s1.34 3 3 3Zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5Zm8 0c-.29 0-.62.02-.97.05 1.16.84 1.97 1.97 1.97 3.45V19h6v-2.5c0-2.33-4.67-3.5-7-3.5Z',
  },
  {
    id: 'permission',
    label: 'Permission',
    icon: 'M12 1.5 3.75 4.88v6.07c0 5.1 3.52 9.86 8.25 11.05 4.73-1.19 8.25-5.95 8.25-11.05V4.88L12 1.5Zm-1.2 14.7-3.6-3.6 1.4-1.4 2.2 2.2 5-5 1.4 1.4-6.4 6.4Z',
  },
  {
    id: 'lifecycle',
    label: 'Agent Lifecycle',
    icon: 'M4 12a8 8 0 0 1 14-5.3V4h2v6h-6V8h3.1A6 6 0 1 0 18 12h2a8 8 0 0 1-16 0Z',
  },
  {
    id: 'approvers',
    label: 'Approvers Flow',
    icon: 'M5 3a3 3 0 0 1 1 5.83v2.17h10a2 2 0 0 1 2 2v2.17a3 3 0 1 1-2 0V13H6v2.17a3 3 0 1 1-2 0V8.83A3 3 0 0 1 5 3Z',
  },
  {
    id: 'risk-tiers',
    label: 'Risk Tiers',
    icon: 'M3 20h4v-6H3v6Zm7 0h4V9h-4v11Zm7 0h4V4h-4v16Z',
  },
]

const cardStyle: CSSProperties = {
  height: '100%',
  backgroundColor: 'var(--c-card)',
  border: '1px solid rgba(var(--c-text-rgb), 0.12)',
  borderRadius: 6,
  padding: 18,
  boxSizing: 'border-box',
  overflow: 'hidden',
}

function TeamPermission() {
  const [activeTab, setActiveTab] = useState<Tab>('roles')

  return (
    <AppLayout title="Teams & Permission">
      <div
        style={{
          height: '100%',
          padding: 24,
          boxSizing: 'border-box',
          display: 'flex',
          gap: 20,
        }}
      >
        <div style={{ ...cardStyle, flex: '0 0 25%', display: 'flex', flexDirection: 'column', padding: '16px 12px' }}>
          <nav role="tablist" aria-orientation="vertical" className="flex flex-col gap-1.5">
            {tabs.map((tab) => {
              const active = activeTab === tab.id
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex w-full cursor-pointer items-center gap-3 rounded-md border-0 px-3 py-2.5 text-left text-sm transition-colors ${
                    active ? 'font-semibold' : 'font-medium hover:bg-[color:var(--c-text)]/10'
                  }`}
                  style={{
                    backgroundColor: active ? TAN : 'transparent',
                    color: active ? 'var(--c-button-ink)' : BROWN,
                  }}
                >
                  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className="h-5 w-5 shrink-0">
                    <path d={tab.icon} />
                  </svg>
                  <span className="truncate">{tab.label}</span>
                </button>
              )
            })}
          </nav>
        </div>

        <div style={{ ...cardStyle, flex: '1 1 75%' }}>
          {activeTab === 'roles' && <RolesPanel />}
          {activeTab === 'teams' && <TeamsPanel />}
          {activeTab === 'permission' && <PermissionPanel />}
          {activeTab === 'lifecycle' && <LifecyclePanel />}
          {activeTab === 'approvers' && <ApproversPanel onOpenLifecycle={() => setActiveTab('lifecycle')} />}
          {activeTab === 'risk-tiers' && <RiskTiersPanel />}
        </div>
      </div>
    </AppLayout>
  )
}

export default TeamPermission

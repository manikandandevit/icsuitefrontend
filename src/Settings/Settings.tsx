import { useState, type ComponentType } from 'react'
import AppLayout from '../Layout/AppLayout'
import { getStoredUser, hasPermission } from '../api/authApi'
import AiModelsTab from './AiModelsTab'
import LogoTab from './LogoTab'
import ModelBuyTab from './ModelBuyTab'
import PaletteTab from './PaletteTab'
import TokenUsageTab from './TokenUsageTab'

// editable: the tab has things to change, so it also needs the edit permission
type Tab = { id: string; label: string; Panel: ComponentType; moduleKey: string; editable?: boolean }

const TABS: Tab[] = [
  { id: 'ai-models', label: 'AI Provider', Panel: AiModelsTab, moduleKey: 'settings_ai', editable: true },
  { id: 'model-buy', label: 'Premium Models', Panel: ModelBuyTab, moduleKey: 'settings_ai' },
  { id: 'token-usage', label: 'Token Usage', Panel: TokenUsageTab, moduleKey: 'settings_tokens' },
  { id: 'logo', label: 'Logo', Panel: LogoTab, moduleKey: 'settings_global', editable: true },
  { id: 'palette', label: 'Color Palette', Panel: PaletteTab, moduleKey: 'settings_global', editable: true },
]

// Tabs take 20% and the open tab 80%, both exactly as tall as the page. The page stays still and only the inside of the open tab's card scrolls. On small screens the tabs move on top.
const css = `
.st-split { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 4fr); gap: 20px; height: 100%; }
.st-tabs, .st-card { box-sizing: border-box; min-height: 0; overflow-y: auto; border-radius: 4px; background: var(--c-card); border: 1px solid rgba(var(--c-text-rgb), 0.14); box-shadow: 0 4px 16px rgba(var(--c-dark-rgb), 0.05); }
.st-tabs { display: flex; flex-direction: column; gap: 6px; padding: 12px; }
.st-card { display: flex; flex-direction: column; }
.st-panel { flex: 1 0 auto; box-sizing: border-box; margin: 0; padding: 24px; border: 0; min-width: 0; display: flex; flex-direction: column; gap: 20px; }
.st-panel:disabled button, .st-panel:disabled label { cursor: not-allowed !important; opacity: 0.6 !important; }
.st-tab { background-color: transparent; }
.st-tab:hover { background-color: rgba(var(--c-text-rgb), 0.06); }
@media (max-width: 1240px) {
  .st-split { grid-template-columns: minmax(0, 1fr); grid-template-rows: auto minmax(0, 1fr); }
  .st-tabs { flex-direction: row; flex-wrap: wrap; }
}
`

function Settings() {
  const user = getStoredUser()
  const tabs = TABS.filter((t) => hasPermission(user, t.moduleKey, 'view'))
  const [tabId, setTabId] = useState(() => new URLSearchParams(window.location.search).get('tab') || '')
  const active = tabs.find((t) => t.id === tabId) ?? tabs[0]

  // The tab stays in the address, so a page reload opens the same one
  const openTab = (id: string) => {
    setTabId(id)
    window.history.replaceState(null, '', `?tab=${id}`)
  }

  return (
    <AppLayout title="Settings">
      <div style={{ padding: 24, backgroundColor: 'var(--c-page)', height: '100%', boxSizing: 'border-box' }}>
        <style>{css}</style>
        <div className="st-split">
          <div role="tablist" aria-label="Settings" aria-orientation="vertical" className="st-tabs">
            {tabs.map((t) => {
              const selected = t.id === active.id
              return (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => openTab(t.id)}
                  className="st-tab"
                  style={{
                    padding: '12px 14px',
                    border: 0,
                    borderRadius: 4,
                    textAlign: 'left',
                    backgroundColor: selected ? 'var(--c-main)' : undefined,
                    color: selected ? 'var(--c-button-ink)' : 'var(--c-text)',
                    fontSize: 14,
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  {t.label}
                </button>
              )
            })}
          </div>
          {/* The key starts every tab at the top */}
          <div key={active.id} className="st-card">
            {/* A disabled fieldset turns off every button and input inside it */}
            <fieldset className="st-panel" disabled={active.editable && !hasPermission(user, active.moduleKey, 'edit')}>
              <active.Panel />
            </fieldset>
          </div>
        </div>
      </div>
    </AppLayout>
  )
}

export default Settings

import { useEffect, useState } from 'react'
import { settingsApi, type AiProvider, type AiSettingsDto } from '../api/settingsApi'
import { toast } from '../components/Toast'
import PremiumModels from './PremiumModels'

const NAVY = 'var(--c-dark)'

const PROVIDERS: {
  id: AiProvider
  name: string
  subtitle: string
  defaultModel: string
  models: string[]
  keyPlaceholder: string
}[] = [
  {
    id: 'groq',
    name: 'Groq',
    subtitle: 'Ultra-fast LPU inference (Llama, Qwen, GPT-OSS)',
    defaultModel: 'llama-3.3-70b-versatile',
    models: ['llama-3.3-70b-versatile', 'qwen/qwen3.8-27b', 'openai/gpt-oss-20b', 'llama-3.1-8b-instant'],
    keyPlaceholder: 'gsk_...',
  },
  {
    id: 'openrouter',
    name: 'OpenRouter',
    subtitle: 'Unified API for Claude, GPT, Llama, Gemini & more',
    defaultModel: 'openai/gpt-4o-mini',
    models: ['openai/gpt-4o-mini', 'anthropic/claude-3.5-sonnet', 'meta-llama/llama-3.3-70b-instruct', 'google/gemini-2.0-flash-001'],
    keyPlaceholder: 'sk-or-v1-...',
  },
  {
    id: 'openai',
    name: 'OpenAI',
    subtitle: 'Official GPT-4o, GPT-4.1 & o-series models',
    defaultModel: 'gpt-4o-mini',
    models: ['gpt-4o-mini', 'gpt-4o', 'gpt-4.1-mini', 'gpt-4.1'],
    keyPlaceholder: 'sk-...',
  },
]

// AI provider, API key and model used by all agents
function AiModelsTab() {
  const [settings, setSettings] = useState<AiSettingsDto | null>(null)
  const [provider, setProvider] = useState<AiProvider>('groq')
  const [apiKey, setApiKey] = useState('')
  const [model, setModel] = useState('llama-3.3-70b-versatile')
  const [showKey, setShowKey] = useState(false)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    settingsApi
      .getAi()
      .then((s) => {
        setSettings(s)
        setProvider(s.provider)
        setModel(s.model)
      })
      .catch((err) => toast.error(err instanceof Error ? err.message : 'Failed to load AI settings'))
      .finally(() => setLoading(false))
  }, [])

  const activeProviderMeta = PROVIDERS.find((p) => p.id === provider) ?? PROVIDERS[0]
  const selectedSaved = settings?.providers?.[provider] ?? (settings?.provider === provider ? settings : null)

  const handleSelectProvider = (next: AiProvider) => {
    setProvider(next)
    const saved = settings?.providers?.[next]
    const meta = PROVIDERS.find((p) => p.id === next)
    setModel(saved?.model || meta?.defaultModel || '')
    setApiKey('')
  }

  const handleSave = async () => {
    if (!model.trim()) {
      toast.error('Model name is required')
      return
    }
    const keepingExisting = Boolean(selectedSaved?.hasApiKey)
    if (!apiKey.trim() && !keepingExisting) {
      toast.error(`Please enter an API key for ${activeProviderMeta.name}`)
      return
    }
    setSaving(true)
    try {
      const updated = await settingsApi.updateAi({
        provider,
        apiKey: apiKey.trim() || undefined,
        model: model.trim(),
      })
      setSettings(updated)
      setModel(updated.model)
      toast.success(`Saved ${activeProviderMeta.name} (${updated.model})`)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save AI settings')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: 20,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h2 style={{ margin: 0, fontSize: 18, fontWeight: 700, color: NAVY }}>AI Provider & Model Settings</h2>
          <p style={{ margin: '4px 0 0', fontSize: 13, color: 'rgba(var(--c-dark-rgb), 0.68)' }}>
            Configure the active AI provider, API key, and model used by all Intelligent Hub agents.
          </p>
        </div>
        {settings && (
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '4px 12px',
              borderRadius: 999,
              fontSize: 12,
              fontWeight: 600,
              color: settings.hasApiKey ? '#2E7D32' : '#C62828',
              backgroundColor: settings.hasApiKey ? 'rgba(46, 125, 50, 0.1)' : 'rgba(198, 40, 40, 0.1)',
            }}
          >
            <span style={{ width: 6, height: 6, borderRadius: '50%', backgroundColor: 'currentColor' }} />
            {settings.hasApiKey
              ? `Active: ${settings.provider.toUpperCase()} (${settings.source === 'env' ? '.env fallback' : 'Saved'})`
              : 'No API Key Configured'}
          </span>
        )}
      </div>

      {loading ? (
        <div style={{ padding: 24, fontSize: 13, color: 'rgba(var(--c-dark-rgb), 0.6)' }}>Loading AI settings...</div>
      ) : (
        <>
          {/* Provider Cards */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <label style={{ fontSize: 12, fontWeight: 700, color: NAVY, textTransform: 'uppercase', letterSpacing: 0.4 }}>
              1. Select AI Provider
            </label>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 12 }}>
              {PROVIDERS.map((p) => {
                const active = provider === p.id
                const savedInfo = settings?.providers?.[p.id]
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => handleSelectProvider(p.id)}
                    style={{
                      textAlign: 'left',
                      padding: 16,
                      borderRadius: 6,
                      border: active ? '2px solid var(--c-main)' : '1px solid rgba(var(--c-dark-rgb), 0.16)',
                      backgroundColor: active ? 'rgba(var(--c-main-rgb), 0.05)' : '#FFFFFF',
                      cursor: 'pointer',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 4,
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
                      <span style={{ fontSize: 15, fontWeight: 700, color: NAVY }}>{p.name}</span>
                      <span
                        style={{
                          fontSize: 11,
                          fontWeight: 700,
                          color: active ? 'var(--c-main-ink)' : savedInfo?.hasApiKey ? '#2E7D32' : 'rgba(var(--c-dark-rgb), 0.5)',
                          backgroundColor: active
                            ? 'rgba(var(--c-main-rgb), 0.12)'
                            : savedInfo?.hasApiKey
                              ? 'rgba(46, 125, 50, 0.1)'
                              : 'rgba(var(--c-dark-rgb), 0.06)',
                          padding: '2px 8px',
                          borderRadius: 999,
                        }}
                      >
                        {active ? 'Selected' : savedInfo?.hasApiKey ? 'Saved' : 'Not set'}
                      </span>
                    </div>
                    <span style={{ fontSize: 12, color: 'rgba(var(--c-dark-rgb), 0.65)', lineHeight: 1.4 }}>{p.subtitle}</span>
                  </button>
                )
              })}
            </div>
          </div>

          {/* API Key + Model Name */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 16 }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <label style={{ fontSize: 12, fontWeight: 700, color: NAVY }}>
                2. {activeProviderMeta.name} API Key
              </label>
              <div style={{ display: 'flex', gap: 8 }}>
                <input
                  type={showKey ? 'text' : 'password'}
                  value={apiKey}
                  onChange={(e) => setApiKey(e.target.value)}
                  placeholder={
                    selectedSaved?.hasApiKey
                      ? `Saved: ${selectedSaved.maskedApiKey} (enter new to replace)`
                      : activeProviderMeta.keyPlaceholder
                  }
                  style={{
                    flex: 1,
                    height: 40,
                    padding: '0 12px',
                    borderRadius: 6,
                    border: '1px solid rgba(var(--c-dark-rgb), 0.22)',
                    fontSize: 13,
                    color: NAVY,
                    outline: 'none',
                  }}
                />
                <button
                  type="button"
                  onClick={() => setShowKey((v) => !v)}
                  style={{
                    height: 40,
                    padding: '0 12px',
                    borderRadius: 6,
                    border: '1px solid rgba(var(--c-dark-rgb), 0.2)',
                    backgroundColor: '#FFFFFF',
                    color: NAVY,
                    fontSize: 12,
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  {showKey ? 'Hide' : 'Show'}
                </button>
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <label style={{ fontSize: 12, fontWeight: 700, color: NAVY }}>
                3. Model Name
              </label>
              <input
                type="text"
                value={model}
                onChange={(e) => setModel(e.target.value)}
                placeholder={activeProviderMeta.defaultModel}
                style={{
                  height: 40,
                  padding: '0 12px',
                  borderRadius: 6,
                  border: '1px solid rgba(var(--c-dark-rgb), 0.22)',
                  fontSize: 13,
                  color: NAVY,
                  outline: 'none',
                }}
              />
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <button
              type="button"
              onClick={handleSave}
              disabled={saving}
              style={{
                height: 40,
                padding: '0 22px',
                borderRadius: 6,
                border: 0,
                backgroundColor: NAVY,
                color: '#FFFFFF',
                fontSize: 13,
                fontWeight: 600,
                cursor: saving ? 'wait' : 'pointer',
                opacity: saving ? 0.7 : 1,
              }}
            >
              {saving ? 'Saving...' : 'Save AI Settings'}
            </button>
          </div>
        </>
      )}

      <PremiumModels />
    </div>
  )
}

export default AiModelsTab

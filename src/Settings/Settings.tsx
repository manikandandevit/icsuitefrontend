import { useEffect, useState } from 'react'
import AppLayout from '../Layout/AppLayout'
import { agentApi, type AgentItem } from '../api/agentApi'
import { settingsApi, type AiProvider, type AiSettingsDto } from '../api/settingsApi'
import { toast } from '../components/Toast'
import PremiumModels from './PremiumModels'

const NAVY = '#0B1F4D'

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

function Settings() {
  const [settings, setSettings] = useState<AiSettingsDto | null>(null)
  const [provider, setProvider] = useState<AiProvider>('groq')
  const [apiKey, setApiKey] = useState('')
  const [model, setModel] = useState('llama-3.3-70b-versatile')
  const [showKey, setShowKey] = useState(false)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [agents, setAgents] = useState<AgentItem[]>([])

  useEffect(() => {
    Promise.allSettled([
      settingsApi.getAi().then((s) => {
        setSettings(s)
        setProvider(s.provider)
        setModel(s.model)
      }),
      agentApi.list().then(setAgents),
    ]).finally(() => setLoading(false))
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

  const totalAllTokens = agents.reduce((sum, a) => sum + (a.tokenUsage?.totalTokens || 0), 0)

  return (
    <AppLayout title="Settings">
      <div style={{ padding: 24, backgroundColor: '#FDFBF9', minHeight: '100%', boxSizing: 'border-box' }}>
        <div style={{ maxWidth: 1040, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 20 }}>
          {/* AI Provider Configuration */}
          <div
            style={{
              backgroundColor: '#FFFFFF',
              border: '1px solid rgba(11, 31, 77, 0.14)',
              borderRadius: 10,
              padding: 24,
              display: 'flex',
              flexDirection: 'column',
              gap: 20,
              boxShadow: '0 2px 8px rgba(11, 31, 77, 0.05)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
              <div>
                <h2 style={{ margin: 0, fontSize: 18, fontWeight: 700, color: NAVY }}>AI Provider & Model Settings</h2>
                <p style={{ margin: '4px 0 0', fontSize: 13, color: 'rgba(11, 31, 77, 0.68)' }}>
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
              <div style={{ padding: 24, fontSize: 13, color: 'rgba(11, 31, 77, 0.6)' }}>Loading AI settings...</div>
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
                            borderRadius: 8,
                            border: active ? '2px solid #0047FF' : '1px solid rgba(11, 31, 77, 0.16)',
                            backgroundColor: active ? 'rgba(0, 71, 255, 0.05)' : '#FFFFFF',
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
                                color: active ? '#0047FF' : savedInfo?.hasApiKey ? '#2E7D32' : 'rgba(11, 31, 77, 0.5)',
                                backgroundColor: active
                                  ? 'rgba(0, 71, 255, 0.12)'
                                  : savedInfo?.hasApiKey
                                    ? 'rgba(46, 125, 50, 0.1)'
                                    : 'rgba(11, 31, 77, 0.06)',
                                padding: '2px 8px',
                                borderRadius: 999,
                              }}
                            >
                              {active ? 'Selected' : savedInfo?.hasApiKey ? 'Saved' : 'Not set'}
                            </span>
                          </div>
                          <span style={{ fontSize: 12, color: 'rgba(11, 31, 77, 0.65)', lineHeight: 1.4 }}>{p.subtitle}</span>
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
                          border: '1px solid rgba(11, 31, 77, 0.22)',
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
                          border: '1px solid rgba(11, 31, 77, 0.2)',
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
                        border: '1px solid rgba(11, 31, 77, 0.22)',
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

          {/* Agent Token Usage Card */}
          {(() => {
            const totalPrompt = agents.reduce((s, a) => s + (a.tokenUsage?.promptTokens || 0), 0)
            const totalCompletion = agents.reduce((s, a) => s + (a.tokenUsage?.completionTokens || 0), 0)
            const sortedAgents = [...agents].sort(
              (a, b) => (b.tokenUsage?.totalTokens || 0) - (a.tokenUsage?.totalTokens || 0)
            )
            const topAgent = sortedAgents[0]
            const topPct =
              totalAllTokens > 0 && topAgent
                ? Math.round(((topAgent.tokenUsage?.totalTokens || 0) / totalAllTokens) * 100)
                : 0
            const promptPct = totalAllTokens > 0 ? Math.round((totalPrompt / totalAllTokens) * 100) : 0

            return (
              <div
                style={{
                  backgroundColor: '#FFFFFF',
                  border: '1px solid rgba(11, 31, 77, 0.14)',
                  borderRadius: 12,
                  padding: 24,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 20,
                  boxShadow: '0 4px 16px rgba(11, 31, 77, 0.05)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
                  <div>
                    <h3 style={{ margin: 0, fontSize: 17, fontWeight: 700, color: NAVY }}>Agent Token Usage</h3>
                    <p style={{ margin: '4px 0 0', fontSize: 12, color: 'rgba(11, 31, 77, 0.65)' }}>
                      Cumulative AI tokens consumed across chats and automated runs.
                    </p>
                  </div>
                  <span
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 6,
                      padding: '6px 14px',
                      borderRadius: 999,
                      fontSize: 12,
                      fontWeight: 700,
                      color: '#0047FF',
                      backgroundColor: 'rgba(0, 71, 255, 0.08)',
                      border: '1px solid rgba(0, 71, 255, 0.2)',
                    }}
                  >
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
                    </svg>
                    {totalAllTokens.toLocaleString()} Total Tokens
                  </span>
                </div>

                {/* 3 KPI Summary Cards */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 14 }}>
                  <div
                    style={{
                      padding: '16px 18px',
                      borderRadius: 10,
                      background: 'linear-gradient(135deg, #0B1F4D 0%, #1E3A8A 100%)',
                      color: '#FFFFFF',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 6,
                    }}
                  >
                    <span style={{ fontSize: 11, fontWeight: 600, textTransform: 'uppercase', letterSpacing: 0.5, opacity: 0.8 }}>
                      Cumulative Consumption
                    </span>
                    <span style={{ fontSize: 24, fontWeight: 800, letterSpacing: -0.5 }}>
                      {totalAllTokens.toLocaleString()}
                    </span>
                    <span style={{ fontSize: 12, opacity: 0.78 }}>
                      Across {agents.length} {agents.length === 1 ? 'agent' : 'agents'}
                    </span>
                  </div>

                  <div
                    style={{
                      padding: '16px 18px',
                      borderRadius: 10,
                      border: '1px solid rgba(11, 31, 77, 0.12)',
                      backgroundColor: '#F8FAFC',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 8,
                    }}
                  >
                    <span style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: 0.5, color: 'rgba(11, 31, 77, 0.6)' }}>
                      Prompt vs Completion
                    </span>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, fontWeight: 700, color: NAVY }}>
                      <span>In: {totalPrompt.toLocaleString()}</span>
                      <span style={{ color: '#0047FF' }}>Out: {totalCompletion.toLocaleString()}</span>
                    </div>
                    <div style={{ height: 7, borderRadius: 999, backgroundColor: 'rgba(0, 71, 255, 0.18)', overflow: 'hidden' }}>
                      <div style={{ width: `${promptPct}%`, height: '100%', backgroundColor: NAVY, borderRadius: 999 }} />
                    </div>
                  </div>

                  <div
                    style={{
                      padding: '16px 18px',
                      borderRadius: 10,
                      border: '1px solid rgba(11, 31, 77, 0.12)',
                      backgroundColor: '#F8FAFC',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 6,
                    }}
                  >
                    <span style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: 0.5, color: 'rgba(11, 31, 77, 0.6)' }}>
                      Top Agent
                    </span>
                    <span style={{ fontSize: 16, fontWeight: 700, color: NAVY, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {topAgent && (topAgent.tokenUsage?.totalTokens || 0) > 0 ? topAgent.name : 'No usage yet'}
                    </span>
                    <span style={{ fontSize: 12, fontWeight: 600, color: '#0047FF' }}>
                      {topAgent && totalAllTokens > 0
                        ? `${(topAgent.tokenUsage?.totalTokens || 0).toLocaleString()} tokens (${topPct}% share)`
                        : 'Run an agent to track usage'}
                    </span>
                  </div>
                </div>

                {/* Agent Breakdown */}
                {agents.length === 0 ? (
                  <div style={{ padding: 16, fontSize: 13, color: 'rgba(11, 31, 77, 0.6)' }}>No agents created yet.</div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    {sortedAgents.map((a) => {
                      const u = a.tokenUsage
                      const total = u?.totalTokens || 0
                      const sharePct = totalAllTokens > 0 ? Math.round((total / totalAllTokens) * 100) : 0
                      return (
                        <div
                          key={a.id}
                          style={{
                            padding: '14px 16px',
                            borderRadius: 10,
                            border: '1px solid rgba(11, 31, 77, 0.11)',
                            backgroundColor: '#FFFFFF',
                            display: 'grid',
                            gridTemplateColumns: 'minmax(180px, 1.5fr) minmax(160px, 1.2fr) minmax(160px, 1fr) 110px',
                            alignItems: 'center',
                            gap: 14,
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                            <div
                              style={{
                                width: 34,
                                height: 34,
                                borderRadius: 8,
                                backgroundColor: 'rgba(0, 71, 255, 0.09)',
                                color: '#0047FF',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                fontSize: 13,
                                fontWeight: 800,
                                flexShrink: 0,
                              }}
                            >
                              {a.name.slice(0, 2).toUpperCase()}
                            </div>
                            <div style={{ minWidth: 0 }}>
                              <div style={{ fontSize: 14, fontWeight: 700, color: NAVY, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                {a.name}
                              </div>
                              <div style={{ fontSize: 11, color: 'rgba(11, 31, 77, 0.6)' }}>
                                Prompt {(u?.promptTokens || 0).toLocaleString()} · Completion {(u?.completionTokens || 0).toLocaleString()}
                              </div>
                            </div>
                          </div>

                          <div>
                            {u?.lastProvider ? (
                              <span
                                style={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: 6,
                                  padding: '4px 10px',
                                  borderRadius: 999,
                                  fontSize: 11,
                                  fontWeight: 600,
                                  color: NAVY,
                                  backgroundColor: 'rgba(11, 31, 77, 0.06)',
                                }}
                              >
                                <span style={{ width: 6, height: 6, borderRadius: '50%', backgroundColor: '#16A34A' }} />
                                {u.lastProvider.toUpperCase()} · {u.lastModel || '—'}
                              </span>
                            ) : (
                              <span style={{ fontSize: 12, color: 'rgba(11, 31, 77, 0.45)' }}>Not run yet</span>
                            )}
                          </div>

                          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <div style={{ flex: 1, height: 6, borderRadius: 999, backgroundColor: 'rgba(11, 31, 77, 0.08)', overflow: 'hidden' }}>
                              <div
                                style={{
                                  width: `${sharePct}%`,
                                  height: '100%',
                                  background: 'linear-gradient(90deg, #0047FF, #3B82F6)',
                                  borderRadius: 999,
                                }}
                              />
                            </div>
                            <span style={{ fontSize: 11, fontWeight: 600, color: 'rgba(11, 31, 77, 0.65)', width: 32, textAlign: 'right' }}>
                              {sharePct}%
                            </span>
                          </div>

                          <div style={{ textAlign: 'right' }}>
                            <div style={{ fontSize: 15, fontWeight: 800, color: NAVY }}>{total.toLocaleString()}</div>
                            <div style={{ fontSize: 10, fontWeight: 600, color: 'rgba(11, 31, 77, 0.55)', textTransform: 'uppercase' }}>
                              tokens
                            </div>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>
            )
          })()}
        </div>
      </div>
    </AppLayout>
  )
}

export default Settings

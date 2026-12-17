import { apiFetch } from './authApi'

export type AiProvider = 'groq' | 'openrouter' | 'openai'

export type AiProviderSummary = {
  provider: AiProvider
  model: string
  hasApiKey: boolean
  maskedApiKey: string
  source: 'database' | 'env' | 'none'
  updatedAt: string | null
}

export type AiSettingsDto = AiProviderSummary & {
  providers?: Record<AiProvider, AiProviderSummary>
}

export const settingsApi = {
  getAi() {
    return apiFetch<AiSettingsDto>('/api/settings/ai')
  },

  updateAi(payload: { provider: AiProvider; apiKey?: string; model: string }) {
    return apiFetch<AiSettingsDto>('/api/settings/ai', {
      method: 'PUT',
      body: JSON.stringify(payload),
    })
  },
}

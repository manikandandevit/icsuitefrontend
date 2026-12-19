import { apiFetch } from './authApi'
import type { OwnColors, PaletteId } from '../theme/palettes'

// logo and icon are links on the API server, or null for the default images
// colors are the own colors on top of the palette
export type BrandingDto = { palette: PaletteId; colors: OwnColors; logo: string | null; icon: string | null }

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
  getBranding() {
    return apiFetch<BrandingDto>('/api/settings/branding')
  },

  // logo and icon: image as a data URL, null for the default, left out for no change
  updateBranding(payload: { palette?: PaletteId; colors?: OwnColors; logo?: string | null; icon?: string | null }) {
    return apiFetch<BrandingDto>('/api/settings/branding', { method: 'PUT', body: JSON.stringify(payload) })
  },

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

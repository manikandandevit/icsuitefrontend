import { useSyncExternalStore } from 'react'
import { API_BASE } from '../api/authApi'
import { settingsApi, type BrandingDto } from '../api/settingsApi'
import { applyPalette } from './palettes'

const CACHE_KEY = 'csuite_branding'
const DEFAULTS: BrandingDto = { palette: 'default', colors: {}, logo: null, icon: null }

// The last known logo and colors, so a page opens with them instead of flashing the defaults
function readCache(): BrandingDto {
  try {
    return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(CACHE_KEY) || '{}') }
  } catch {
    return DEFAULTS
  }
}

let current = readCache()
const listeners = new Set<() => void>()

export const getBranding = () => current

// Logo links. Without an own small icon, the uploaded logo is used in its place.
function logoUrls(b: BrandingDto) {
  const custom = b.icon ?? b.logo
  return {
    logo: b.logo ? `${API_BASE}${b.logo}` : '/Product%20Logo.png',
    icon: custom ? `${API_BASE}${custom}` : '/Tabbar%20logo.png',
  }
}

// Colors and the browser tab icon live outside React, so they are set on the page itself
function applyToPage(b: BrandingDto) {
  applyPalette(b.palette, b.colors)
  const tabIcon = document.querySelector<HTMLLinkElement>('link[rel="icon"]')
  if (!tabIcon) return
  // The uploaded icon can be PNG, JPG or WebP
  tabIcon.removeAttribute('type')
  tabIcon.href = logoUrls(b).icon
}

export function setBranding(next: BrandingDto) {
  current = { ...DEFAULTS, ...next }
  applyToPage(current)
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(current))
  } catch {
    // Storage can be full or blocked. The page still uses the new branding.
  }
  listeners.forEach((l) => l())
}

// Call once before the first render
export function startBranding() {
  applyToPage(current)
  settingsApi.getBranding().then(setBranding).catch(() => {})
}

const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

/** The saved logo and colors. Updates when they arrive from the server or are saved. */
export const useSavedBranding = () => useSyncExternalStore(subscribe, getBranding)

export const useLogos = () => logoUrls(useSavedBranding())

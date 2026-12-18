export type LastLoginMeta = {
  ip: string
  device: string
  browser: string
  location: string
}

export type ModulePermission = {
  view: boolean
  add: boolean
  edit: boolean
  download: boolean
  delete: boolean
  move: boolean
  approve: boolean
  reject: boolean
}

export type PermissionAction = keyof ModulePermission

export type AuthUser = {
  id: string
  email: string
  userName: string
  mobileNumber: string
  profileImage: string | null
  typeofUser: 'superadmin' | 'user'
  role: { id: string; name: string } | string | null
  permissions?: Record<string, ModulePermission>
  isActive: boolean
  isEmailVerified: boolean
  isProfileCompleted: boolean
  twoFactorEnabled: boolean
  lastLoginAt: string | null
  lastLoginMeta: LastLoginMeta
  createdAt: string
}

export function hasPermission(
  user: AuthUser | null,
  moduleKey: string,
  action: PermissionAction
): boolean {
  if (!user) return false
  if (user.typeofUser === 'superadmin') return true
  return Boolean(user.permissions?.[moduleKey]?.[action])
}

// Settings has one permission row per inner tab. Any of them opens the page.
export const SETTINGS_MODULES = ['settings_ai', 'settings_tokens', 'settings_global']

export const canViewAny = (user: AuthUser | null, moduleKeys: string[]) =>
  moduleKeys.some((key) => hasPermission(user, key, 'view'))

const TOKEN_KEY = 'csuite_access_token'
const USER_KEY = 'csuite_user'

export const API_BASE = (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '')

const apiUrl = (path: string) => (path.startsWith('http') ? path : `${API_BASE}${path}`)

export function getAccessToken(): string | null {
  return localStorage.getItem(TOKEN_KEY)
}

export function getStoredUser(): AuthUser | null {
  try {
    const raw = localStorage.getItem(USER_KEY)
    return raw ? (JSON.parse(raw) as AuthUser) : null
  } catch {
    return null
  }
}

export function setAuthSession(accessToken: string, user?: AuthUser) {
  localStorage.setItem(TOKEN_KEY, accessToken)
  if (user) localStorage.setItem(USER_KEY, JSON.stringify(user))
}

export function clearAuthSession() {
  localStorage.removeItem(TOKEN_KEY)
  localStorage.removeItem(USER_KEY)
  sessionStorage.removeItem('csuite_geo_location')
}

function getClientLocation(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'unknown'
  } catch {
    return 'unknown'
  }
}

async function getBrowserGeoLocation(): Promise<string> {
  if (typeof navigator === 'undefined' || !navigator.geolocation) return ''

  try {
    const pos = await new Promise<GeolocationPosition>((resolve, reject) => {
      navigator.geolocation.getCurrentPosition(resolve, reject, {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 60000,
      })
    })
    const { latitude, longitude } = pos.coords

    // Primary: BigDataCloud reverse geocode (CORS-friendly, reliable city/district/country)
    const bdcRes = await fetch(
      `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${latitude}&longitude=${longitude}&localityLanguage=en`,
      { signal: AbortSignal.timeout(4000) }
    ).catch(() => null)

    if (bdcRes?.ok) {
      const bdc = await bdcRes.json()
      const city = bdc?.city || bdc?.locality || ''
      const region = bdc?.principalSubdivision || ''
      const country = bdc?.countryName || ''
      const parts = [...new Set([city, region, country].filter(Boolean))]
      if (parts.length > 0) return parts.join(', ')
    }

    // Fallback: OpenStreetMap Nominatim
    const nomRes = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}&accept-language=en`,
      { signal: AbortSignal.timeout(4000) }
    ).catch(() => null)
    if (nomRes?.ok) {
      const data = await nomRes.json()
      const addr = data?.address || {}
      const city = addr.city || addr.town || addr.village || addr.suburb || ''
      const district = addr.state_district || addr.county || addr.state || ''
      const country = addr.country || ''
      const parts = [...new Set([city, district, country].filter(Boolean))]
      if (parts.length > 0) return parts.join(', ')
    }

    return ''
  } catch {
    return ''
  }
}

let refreshInFlight: Promise<string | null> | null = null

async function tryRefreshToken(failedToken: string | null): Promise<string | null> {
  const latest = getAccessToken()
  if (latest && failedToken && latest !== failedToken) {
    return latest
  }
  if (refreshInFlight) return refreshInFlight
  refreshInFlight = (async () => {
    try {
      const res = await fetch(apiUrl('/api/auth/refresh'), {
        method: 'POST',
        credentials: 'include',
        headers: {
          'x-device-location': getClientLocation(),
        },
      })
      if (res.status === 401) return null
      // Server busy or restarting: the session is still valid, so do not log out
      if (!res.ok) throw new Error('Server is busy. Please try again.')
      const json = await res.json()
      const newToken = json?.data?.accessToken as string | undefined
      if (newToken) {
        localStorage.setItem(TOKEN_KEY, newToken)
        return newToken
      }
      return null
    } finally {
      refreshInFlight = null
    }
  })()
  return refreshInFlight
}

// Sends a signed-in request. The backend ties the session to the device, so every request needs these headers.
async function apiRequest(path: string, options: RequestInit = {}, retry = true): Promise<Response> {
  const token = getAccessToken()
  const headers = new Headers(options.headers)
  if (!headers.has('Content-Type') && options.body) {
    headers.set('Content-Type', 'application/json')
  }
  headers.set('x-device-location', getClientLocation())
  if (token) {
    headers.set('Authorization', `Bearer ${token}`)
  }

  const res = await fetch(apiUrl(path), {
    ...options,
    headers,
    credentials: 'include',
  })

  if (res.status === 401 && retry && !path.includes('/auth/login') && !path.includes('/auth/refresh')) {
    const newToken = await tryRefreshToken(token)
    if (newToken) {
      return apiRequest(path, options, false)
    }
    const latestToken = getAccessToken()
    if (latestToken && token && latestToken !== token) {
      return apiRequest(path, options, false)
    }
    clearAuthSession()
    window.location.replace('/')
    throw new Error('Session expired. Please login again.')
  }
  return res
}

/** Loads a file the signed-in user may see */
export async function apiFile(path: string): Promise<Blob> {
  const res = await apiRequest(path)
  if (!res.ok) {
    const json = await res.json().catch(() => ({}))
    throw new Error(json?.message || 'Failed to open the file')
  }
  return res.blob()
}

export async function apiFetch<T>(path: string, options: RequestInit = {}, retry = true): Promise<T> {
  const res = await apiRequest(path, options, retry)
  const json = await res.json().catch(() => ({}))
  if (!res.ok) {
    const detailMsg = Array.isArray(json?.details) && json.details[0]?.message
      ? json.details[0].message
      : null
    throw new Error(detailMsg || json?.message || 'Request failed')
  }
  return json.data as T
}

export type LoginResponse =
  | { requiresTwoFactor: true; twoFactorToken: string }
  | { requiresTwoFactor?: false; user: AuthUser; accessToken: string }

export const authApi = {
  async login(identifier: string, password: string) {
    const geo = await getBrowserGeoLocation()
    const data = await apiFetch<LoginResponse>('/api/auth/login', {
      method: 'POST',
      headers: geo ? { 'x-geo-location': geo } : undefined,
      body: JSON.stringify({ identifier, password }),
    })
    if (!('requiresTwoFactor' in data && data.requiresTwoFactor)) {
      setAuthSession(data.accessToken, data.user)
    }
    return data
  },

  async verifyTwoFactorLogin(twoFactorToken: string, code: string) {
    const geo = await getBrowserGeoLocation()
    const data = await apiFetch<{ user: AuthUser; accessToken: string }>('/api/auth/login/2fa', {
      method: 'POST',
      headers: geo ? { 'x-geo-location': geo } : undefined,
      body: JSON.stringify({ twoFactorToken, code }),
    })
    setAuthSession(data.accessToken, data.user)
    return data
  },

  async logout() {
    try {
      await apiFetch<null>('/api/auth/logout', { method: 'POST' }, false)
    } finally {
      clearAuthSession()
    }
  },

  async getMe() {
    const user = await apiFetch<AuthUser>('/api/profile/me')
    localStorage.setItem(USER_KEY, JSON.stringify(user))
    return user
  },

  async updateProfile(payload: { userName: string; mobileNumber: string; profileImage?: string }) {
    const user = await apiFetch<AuthUser>('/api/profile', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    })
    localStorage.setItem(USER_KEY, JSON.stringify(user))
    window.dispatchEvent(new Event('csuite-user-updated'))
    return user
  },

  async changePassword(currentPassword: string, newPassword: string) {
    return apiFetch<null>('/api/account-security/change-password', {
      method: 'POST',
      body: JSON.stringify({ currentPassword, newPassword }),
    })
  },

  async enableTwoFactor(secret: string) {
    const user = await apiFetch<AuthUser>('/api/account-security/2fa/enable', {
      method: 'POST',
      body: JSON.stringify({ secret }),
    })
    localStorage.setItem(USER_KEY, JSON.stringify(user))
    return user
  },

  async disableTwoFactor() {
    const user = await apiFetch<AuthUser>('/api/account-security/2fa/disable', {
      method: 'POST',
    })
    localStorage.setItem(USER_KEY, JSON.stringify(user))
    return user
  },

  async forgotPassword(email: string) {
    return apiFetch<null>('/api/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ email }),
    })
  },

  async resetPassword(email: string, otp: string, newPassword: string) {
    return apiFetch<null>('/api/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify({ email, otp, newPassword }),
    })
  },
}

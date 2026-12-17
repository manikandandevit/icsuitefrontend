import { downloadsApi } from './downloadsApi'
import { API_BASE, apiFetch, getAccessToken } from './authApi'

export type KnowledgeProvider =
  | 'google_drive'
  | 'google_slides'
  | 'google_weather'
  | 'google_solar'
  | 'google_elevation'
  | 'google_air_quality'
  | 'google_pollen'
  | 'google_earth_engine'
  | 'acra'
  | 'crif_bizinsights'

export type ProviderStatus = {
  connected: boolean
  connectedEmail: string
  connectedAt: string | null
}

export type KnowledgeStatusMap = Record<KnowledgeProvider, ProviderStatus>

export type GoogleFileItem = {
  id: string
  name: string
  mimeType: string
  modifiedTime?: string
  webViewLink?: string
}

export type CustomApiItem = {
  id: string
  name: string
  endpoint: string
  method: 'GET' | 'POST'
  authType: 'none' | 'bearer' | 'api_key'
  headerName: string
  createdAt: string
}

export type DocumentFolderItem = {
  id: string
  name: string
  description: string
  fileCount: number
  createdAt: string
}

export type InternalDocumentItem = {
  id: string
  folderId?: string | null
  title: string
  originalName: string
  mimeType: string
  size: number
  createdAt: string
}

export const knowledgeSourceApi = {
  getStatus() {
    return apiFetch<KnowledgeStatusMap>('/api/knowledge-source/status')
  },

  getGoogleAuthUrl(provider: KnowledgeProvider) {
    return apiFetch<{ url: string }>(
      `/api/knowledge-source/google/auth-url?provider=${encodeURIComponent(provider)}`
    )
  },

  listDriveFiles() {
    return apiFetch<GoogleFileItem[]>('/api/knowledge-source/drive/files')
  },

  listSlides() {
    return apiFetch<GoogleFileItem[]>('/api/knowledge-source/slides/files')
  },

  getWeather(lat = 13.0827, lon = 80.2707) {
    return apiFetch<Record<string, unknown>>(
      `/api/knowledge-source/weather?lat=${lat}&lon=${lon}`
    )
  },

  disconnect(provider: KnowledgeProvider) {
    return apiFetch<null>(`/api/knowledge-source/${provider}`, {
      method: 'DELETE',
    })
  },

  connectDemo(provider: 'acra' | 'crif_bizinsights') {
    return apiFetch<{ provider: string; connected: boolean; connectedEmail: string }>(
      `/api/knowledge-source/demo/${provider}/connect`,
      { method: 'POST' }
    )
  },

  listCustomApis() {
    return apiFetch<CustomApiItem[]>('/api/knowledge-source/custom')
  },

  createCustomApi(payload: {
    name: string
    endpoint: string
    method: 'GET' | 'POST'
    authType: 'none' | 'bearer' | 'api_key'
    headerName?: string
    apiKey?: string
  }) {
    return apiFetch<CustomApiItem>('/api/knowledge-source/custom', {
      method: 'POST',
      body: JSON.stringify(payload),
    })
  },

  testCustomApi(id: string) {
    return apiFetch<{ status: number; ok: boolean; body: unknown }>(
      `/api/knowledge-source/custom/${id}/test`,
      { method: 'POST' }
    )
  },

  deleteCustomApi(id: string) {
    return apiFetch<null>(`/api/knowledge-source/custom/${id}`, {
      method: 'DELETE',
    })
  },

  listFolders() {
    return apiFetch<DocumentFolderItem[]>('/api/knowledge-source/folders')
  },

  createFolder(payload: { name: string; description?: string }) {
    return apiFetch<DocumentFolderItem>('/api/knowledge-source/folders', {
      method: 'POST',
      body: JSON.stringify(payload),
    })
  },

  deleteFolder(id: string) {
    return apiFetch<null>(`/api/knowledge-source/folders/${id}`, {
      method: 'DELETE',
    })
  },

  listDocuments(folderId?: string) {
    const query = folderId ? `?folderId=${encodeURIComponent(folderId)}` : ''
    return apiFetch<InternalDocumentItem[]>(`/api/knowledge-source/documents${query}`)
  },

  uploadDocument(payload: {
    folderId?: string | null
    title: string
    fileName: string
    mimeType: string
    dataBase64: string
  }) {
    return apiFetch<InternalDocumentItem>('/api/knowledge-source/documents', {
      method: 'POST',
      body: JSON.stringify(payload),
    })
  },

  async downloadDocument(id: string, fileName: string) {
    const token = getAccessToken()
    const res = await fetch(`${API_BASE}/api/knowledge-source/documents/${id}/download`, {
      credentials: 'include',
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        'x-device-location': Intl.DateTimeFormat().resolvedOptions().timeZone || 'unknown',
      },
    })
    if (!res.ok) throw new Error('Failed to download document')
    const blob = await res.blob()
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = fileName
    a.click()
    URL.revokeObjectURL(url)
    void downloadsApi.record({ kind: 'file', documentId: id, title: fileName })
  },

  deleteDocument(id: string) {
    return apiFetch<null>(`/api/knowledge-source/documents/${id}`, {
      method: 'DELETE',
    })
  },
}

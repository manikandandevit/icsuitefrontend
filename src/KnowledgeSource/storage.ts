import { getStoredUser } from '../api/authApi'

// Design-only storage: saves to this browser (localStorage), one set per logged-in user.
// Replace with backend calls later.

export type SavedDocument = {
  id: string
  name: string
  size: number
  type: string
  uploadedAt: string
}

export type ApiAuthType = 'none' | 'apiKey' | 'bearer'
export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'DELETE'

export type SavedApi = {
  id: string
  name: string
  url: string
  method: HttpMethod
  authType: ApiAuthType
  authValue: string
  headerName: string
}

export type CloudConnections = {
  googleDrive: boolean
  oneDrive: boolean
}

const userKey = () => getStoredUser()?.id ?? 'guest'
const key = (name: string) => `csuite-knowledge:${userKey()}:${name}`

function read<T>(name: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key(name))
    return raw ? (JSON.parse(raw) as T) : fallback
  } catch {
    return fallback
  }
}

function write<T>(name: string, value: T) {
  localStorage.setItem(key(name), JSON.stringify(value))
}

export const knowledgeStore = {
  getDocuments: () => read<SavedDocument[]>('documents', []),
  saveDocuments: (docs: SavedDocument[]) => write('documents', docs),
  getApis: () => read<SavedApi[]>('apis', []),
  saveApis: (apis: SavedApi[]) => write('apis', apis),
  getConnections: () => read<CloudConnections>('connections', { googleDrive: false, oneDrive: false }),
  saveConnections: (c: CloudConnections) => write('connections', c),
}

export const newId = () => Math.random().toString(36).slice(2, 10)

export function formatSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`
}

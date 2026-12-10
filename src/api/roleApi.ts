import { apiFetch } from './authApi'

export type RoleItem = {
  id: string
  name: string
  description: string
  isActive: boolean
  createdAt: string
  updatedAt: string
}

export type RolePageResponse = {
  items: RoleItem[]
  total: number
  page: number
  limit: number
  totalPages: number
}

export const roleApi = {
  list(page = 1, limit = 7, search = '', status: 'all' | 'active' | 'inactive' = 'all') {
    const params = new URLSearchParams({
      page: String(page),
      limit: String(limit),
      search,
    })
    if (status !== 'all') params.set('status', status)
    return apiFetch<RolePageResponse>(`/api/roles?${params.toString()}`)
  },

  create(payload: { name: string; description?: string; isActive?: boolean }) {
    return apiFetch<RoleItem>('/api/roles', {
      method: 'POST',
      body: JSON.stringify(payload),
    })
  },

  update(id: string, payload: { name?: string; description?: string; isActive?: boolean }) {
    return apiFetch<RoleItem>(`/api/roles/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    })
  },

  remove(id: string) {
    return apiFetch<null>(`/api/roles/${id}`, {
      method: 'DELETE',
    })
  },
}

import { apiFetch } from './authApi'

export type TeamUserItem = {
  id: string
  email: string
  userName: string
  role: { id: string; name: string } | null
  isActive: boolean
  isProfileCompleted: boolean
  createdAt: string
}

export type TeamUserPageResponse = {
  items: TeamUserItem[]
  total: number
  page: number
  limit: number
  totalPages: number
}

export const teamsApi = {
  list(page = 1, limit = 7, search = '', status: 'all' | 'active' | 'inactive' = 'all') {
    const params = new URLSearchParams({
      page: String(page),
      limit: String(limit),
      search,
    })
    if (status !== 'all') params.set('status', status)
    return apiFetch<TeamUserPageResponse>(`/api/teams?${params.toString()}`)
  },

  create(payload: { email: string; password: string; role: string }) {
    return apiFetch<TeamUserItem>('/api/teams', {
      method: 'POST',
      body: JSON.stringify(payload),
    })
  },

  update(id: string, payload: { email?: string; password?: string; role?: string; isActive?: boolean }) {
    return apiFetch<TeamUserItem>(`/api/teams/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    })
  },

  remove(id: string) {
    return apiFetch<null>(`/api/teams/${id}`, {
      method: 'DELETE',
    })
  },
}

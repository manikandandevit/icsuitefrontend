import { apiFetch, type LastLoginMeta } from './authApi'

export type AuditLogItem = {
  id: string
  userName: string
  roleName: string
  module: string
  action: string
  target: string
  status: 'SUCCESS' | 'FAILED'
  meta: LastLoginMeta
  aiUsage?: {
    provider: string
    model: string
    promptTokens: number
    completionTokens: number
    totalTokens: number
  } | null
  createdAt: string
}

export type AuditLogPageResponse = {
  items: AuditLogItem[]
  total: number
  page: number
  limit: number
  totalPages: number
}

export const auditLogApi = {
  list(
    page = 1,
    limit = 7,
    search = '',
    module = 'ALL',
    status: 'ALL' | 'SUCCESS' | 'FAILED' = 'ALL'
  ) {
    const params = new URLSearchParams({
      page: String(page),
      limit: String(limit),
      search,
    })
    if (module !== 'ALL') params.set('module', module)
    if (status !== 'ALL') params.set('status', status)
    return apiFetch<AuditLogPageResponse>(`/api/audit-logs?${params.toString()}`)
  },

  remove(id: string) {
    return apiFetch<null>(`/api/audit-logs/${id}`, {
      method: 'DELETE',
    })
  },
}

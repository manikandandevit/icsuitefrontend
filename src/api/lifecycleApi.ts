import { apiFetch } from './authApi'

export type LifecycleStage = {
  id: string
  name: string
  /** Position in the lifecycle, 1 is first */
  order: number
  description: string
  isActive: boolean
  createdAt: string
  updatedAt: string
}

export type LifecycleStagePayload = Pick<LifecycleStage, 'name' | 'order' | 'isActive'>

export const lifecycleApi = {
  list() {
    return apiFetch<LifecycleStage[]>('/api/lifecycle-stages')
  },
  create(payload: LifecycleStagePayload) {
    return apiFetch<LifecycleStage>('/api/lifecycle-stages', { method: 'POST', body: JSON.stringify(payload) })
  },
  update(id: string, payload: Partial<LifecycleStagePayload>) {
    return apiFetch<LifecycleStage>(`/api/lifecycle-stages/${id}`, { method: 'PATCH', body: JSON.stringify(payload) })
  },
  remove(id: string) {
    return apiFetch<LifecycleStage>(`/api/lifecycle-stages/${id}`, { method: 'DELETE' })
  },
}

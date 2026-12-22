import { apiFetch } from './authApi'

export type RiskLevel = 'low' | 'moderate' | 'high' | 'critical'

/** Label and colour of each risk */
export const RISKS: Record<RiskLevel, { label: string; color: string }> = {
  low: { label: 'Low', color: '#16A34A' },
  moderate: { label: 'Moderate', color: '#CA8A04' },
  high: { label: 'High', color: '#EA580C' },
  critical: { label: 'Critical', color: '#DC2626' },
}

export type RiskTierItem = {
  id: string
  /** Name of the tier, e.g. "Tier 1" */
  level: string
  risk: RiskLevel
  description: string
  isActive: boolean
  createdAt: string
  updatedAt: string
}

export type RiskTierPayload = Pick<RiskTierItem, 'level' | 'risk' | 'description' | 'isActive'>

export const riskTierApi = {
  /** Active tiers, for the agent form. Anyone signed in can read them. */
  options() {
    return apiFetch<RiskTierItem[]>('/api/risk-tiers/options')
  },
  list() {
    return apiFetch<RiskTierItem[]>('/api/risk-tiers')
  },
  create(payload: RiskTierPayload) {
    return apiFetch<RiskTierItem>('/api/risk-tiers', { method: 'POST', body: JSON.stringify(payload) })
  },
  update(id: string, payload: Partial<RiskTierPayload>) {
    return apiFetch<RiskTierItem>(`/api/risk-tiers/${id}`, { method: 'PATCH', body: JSON.stringify(payload) })
  },
  remove(id: string) {
    return apiFetch<RiskTierItem>(`/api/risk-tiers/${id}`, { method: 'DELETE' })
  },
}

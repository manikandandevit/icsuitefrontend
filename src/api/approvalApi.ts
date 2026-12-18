import { apiFetch } from './authApi'
import type { AgentItem } from './agentApi'

export type Approver = {
  id: string
  userName: string
  email: string
  roleName: string
  /** What the user's role allows on the Approval & Governance page */
  can: { view: boolean; move: boolean; approve: boolean; reject: boolean }
}

export const MAX_APPROVERS = 10

const ORDER = ['First', 'Second', 'Third', 'Fourth', 'Fifth', 'Sixth', 'Seventh', 'Eighth', 'Ninth', 'Tenth']
export const approverLabel = (index: number) => `${ORDER[index]} Approver`

export const approvalApi = {
  getFlow() {
    return apiFetch<{ approvers: Approver[] }>('/api/approval-flow')
  },
  /** Everyone who can be picked as approver */
  getPeople() {
    return apiFetch<Approver[]>('/api/approval-flow/people')
  },
  saveFlow(approverIds: string[]) {
    return apiFetch<{ approvers: Approver[] }>('/api/approval-flow', { method: 'PUT', body: JSON.stringify({ approverIds }) })
  },
  /** Agents that went through the approvers flow */
  listAgents() {
    return apiFetch<AgentItem[]>('/api/agents/approvals')
  },
  /** Approves the waiting stage. Returns the agent with its next stage. */
  approve(agentId: string, stage: number) {
    return apiFetch<AgentItem>(`/api/agents/${agentId}/approve`, { method: 'POST', body: JSON.stringify({ stage }) })
  },
  /** Ends the flow. The agent is deleted 24 hours later. */
  reject(agentId: string, stage: number) {
    return apiFetch<AgentItem>(`/api/agents/${agentId}/reject`, { method: 'POST', body: JSON.stringify({ stage }) })
  },
}

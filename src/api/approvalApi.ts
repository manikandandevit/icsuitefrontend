import { apiFetch } from './authApi'
import type { AgentItem } from './agentApi'

export type Approver = {
  id: string
  userName: string
  email: string
  roleName: string
  /** What the user's role allows on the Approval & Governance page */
  can: { view: boolean; move: boolean; approve: boolean; reject: boolean }
  /** Agent lifecycle stages this approver looks after, in order */
  stages?: { id: string; name: string; order: number }[]
}

export const MAX_APPROVERS = 30

export const approvalApi = {
  getFlow() {
    return apiFetch<{ approvers: Approver[] }>('/api/approval-flow')
  },
  /** Everyone who can be picked as approver */
  getPeople() {
    return apiFetch<Approver[]>('/api/approval-flow/people')
  },
  /** One row per lifecycle stage and who approves it. They are approved in stage order. */
  saveFlow(steps: { approverId: string; stageId: string }[]) {
    return apiFetch<{ approvers: Approver[] }>('/api/approval-flow', { method: 'PUT', body: JSON.stringify({ steps }) })
  },
  /** Agents that went through the approvers flow */
  listAgents() {
    return apiFetch<AgentItem[]>('/api/agents/approvals')
  },
  /** Approves the waiting stage. Returns the agent with its next stage. */
  approve(agentId: string, stage: number, reason: string) {
    return apiFetch<AgentItem>(`/api/agents/${agentId}/approve`, { method: 'POST', body: JSON.stringify({ stage, reason }) })
  },
  /** Ends the flow. The agent is deleted 24 hours later. */
  reject(agentId: string, stage: number, reason: string) {
    return apiFetch<AgentItem>(`/api/agents/${agentId}/reject`, { method: 'POST', body: JSON.stringify({ stage, reason }) })
  },
}

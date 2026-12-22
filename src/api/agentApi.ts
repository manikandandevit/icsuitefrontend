import type { RiskLevel } from './riskTierApi'
import { apiFetch, apiFile } from './authApi'
import type { ReviewMessage } from './reviewApi'
import { downloadsApi } from './downloadsApi'

export type AgentUser = { id: string; userName: string; email: string; profileImage?: string }

export type AgentApproval = {
  status: 'pending' | 'approved' | 'rejected'
  /** The stage that is waiting or was rejected, 1 for the first approver. 0 when approved. */
  stage: number
  /** name: the approver. stage: the lifecycle stage they approve, empty for agents made before stages. */
  steps: { name: string; stage?: string; approvedAt: string | null; reason?: string }[]
  rejectedBy: string
  /** A rejected agent is deleted by itself at this time */
  deleteAt: string | null
  /** Questions and answers. "asked" = the creator has to answer. Missing when the backend is older. */
  review?: { state: 'none' | 'asked' | 'answered'; count: number; canSend: 'question' | 'answer' | null }
  /** True when the signed-in user can decide the waiting stage: its approver, and every superadmin */
  isMyTurn: boolean
}

/** When an agent runs by itself. time is on the clock of timeZone, weekday 0 is Sunday. */
export type AgentSchedule = {
  every: 'off' | 'hourly' | 'daily' | 'weekly'
  time: string
  weekday: number
  timeZone: string
}

/** A capability written for one agent. It works while its key is in the agent's capabilities. */
export type CustomCapability = { key: string; name: string; rule: string; description: string }

export type AgentItem = {
  id: string
  ownerId: string
  ownerName: string
  allowedUsers: AgentUser[]
  capabilities?: string[]
  customCapabilities?: CustomCapability[]
  executionMode?: 'on_demand' | 'autonomous' | 'hybrid'
  requireHumanApproval?: boolean
  schedule?: AgentSchedule & { nextRunAt: string | null; lastRunAt: string | null }
  riskTier?: { id: string; level: string; risk: RiskLevel; isActive: boolean } | null
  automationRules?: AutomationRuleItem[]
  /** True for the creator and superadmins: they can edit, delete and change status */
  canManage: boolean
  approval: AgentApproval
  aiConfig?: {
    provider: '' | 'groq' | 'openrouter' | 'openai'
    model: string
    hasApiKey: boolean
    maskedApiKey: string
  }
  tokenUsage?: {
    promptTokens: number
    completionTokens: number
    totalTokens: number
    lastProvider: string
    lastModel: string
    /** Only in the agent list */
    lastUsedAt?: string | null
  }
  name: string
  platform?: 'vanden' | 'isafety' | 'agriculture'
  description: string
  instructions: string
  purpose?: string
  control?: string
  isActive: boolean
  connectors: string[]
  driveFileIds?: string[]
  folders?: { id: string; name: string }[]
  documents: { id: string; title: string }[]
  customApis: { id: string; name: string }[]
  createdAt: string
  updatedAt: string
}

export type AgentPayload = {
  name: string
  platform?: 'vanden' | 'isafety' | 'agriculture'
  description: string
  instructions: string
  purpose?: string
  control?: string
  connectors: string[]
  driveFileIds?: string[]
  folderIds?: string[]
  documentIds: string[]
  customApiIds: string[]
  allowedUserIds: string[]
  capabilities?: string[]
  customCapabilities?: CustomCapability[]
  executionMode?: 'on_demand' | 'autonomous' | 'hybrid'
  requireHumanApproval?: boolean
  riskTierId?: string
  schedule?: AgentSchedule
  aiConfig?: {
    provider: '' | 'groq' | 'openrouter' | 'openai'
    apiKey?: string
    model?: string
  }
  isActive: boolean
}

export type AgentUserTokens = {
  id: string
  userName: string
  email: string
  promptTokens: number
  completionTokens: number
  totalTokens: number
  lastUsedAt: string | null
}

/** The create screen, read-only. "approval" makes its back link return to Approval & Governance. */
export const viewAgentUrl = (id: string, from: 'hub' | 'approval' = 'hub') =>
  `/intelligent-hub/create?id=${id}&view=1${from === 'approval' ? '&from=approval' : ''}`

export const agentApi = {
  /** Users who can be given access (superadmins always have access, so they are not listed) */
  users() {
    return apiFetch<AgentUser[]>('/api/agents/users')
  },
  list() {
    return apiFetch<AgentItem[]>('/api/agents')
  },
  get(id: string) {
    return apiFetch<AgentItem>(`/api/agents/${id}`)
  },
  tokenUsage(id: string) {
    return apiFetch<{ users: AgentUserTokens[]; earlierUsedAt: string | null }>(`/api/agents/${id}/token-usage`)
  },
  create(payload: AgentPayload) {
    return apiFetch<AgentItem>('/api/agents', { method: 'POST', body: JSON.stringify(payload) })
  },
  update(id: string, payload: Partial<AgentPayload>) {
    return apiFetch<AgentItem>(`/api/agents/${id}`, { method: 'PUT', body: JSON.stringify(payload) })
  },
  remove(id: string) {
    return apiFetch<null>(`/api/agents/${id}`, { method: 'DELETE' })
  },
}

export type AgentStepItem = { icon: string; label: string; detail?: string }
export type PendingApprovalItem = {
  toolName: string
  summary: string
  status: 'pending' | 'approved' | 'rejected'
}

export type AgentReportSection = {
  heading?: string
  paragraphs?: string[]
  points?: string[]
  numbered?: boolean
  table?: { columns: string[]; rows: string[][] }
}

export type AgentReportHighlight = {
  label: string
  value: string
}

export type AgentReportItem = {
  title: string
  reportType: string
  // Only on documents saved before sections could hold paragraphs
  executiveSummary?: string
  highlights?: AgentReportHighlight[]
  sections?: AgentReportSection[]
  sourcesCited?: string[]
  keyFindings?: string[]
  recommendations?: string[]
  generatedAt: string
}

export type ChatMessageItem = {
  id: string
  role: 'user' | 'agent'
  text: string
  steps?: AgentStepItem[]
  pendingApproval?: PendingApprovalItem | null
  report?: AgentReportItem | null
  createdAt: string
}
export type ChatSummary = { id: string; title: string; createdAt: string; updatedAt: string }
export type ChatDetail = ChatSummary & { messages: ChatMessageItem[] }

// Chat history for one agent (saved in the database)
export const agentChatApi = {
  list(agentId: string) {
    return apiFetch<ChatSummary[]>(`/api/agents/${agentId}/chats`)
  },
  create(agentId: string) {
    return apiFetch<ChatDetail>(`/api/agents/${agentId}/chats`, { method: 'POST' })
  },
  get(agentId: string, chatId: string) {
    return apiFetch<ChatDetail>(`/api/agents/${agentId}/chats/${chatId}`)
  },
  rename(agentId: string, chatId: string, title: string) {
    return apiFetch<ChatDetail>(`/api/agents/${agentId}/chats/${chatId}`, { method: 'PATCH', body: JSON.stringify({ title }) })
  },
  remove(agentId: string, chatId: string) {
    return apiFetch<null>(`/api/agents/${agentId}/chats/${chatId}`, { method: 'DELETE' })
  },
  send(agentId: string, chatId: string, text: string) {
    return apiFetch<ChatDetail>(`/api/agents/${agentId}/chats/${chatId}/messages`, { method: 'POST', body: JSON.stringify({ text }) })
  },
  resolveApproval(agentId: string, chatId: string, messageId: string, decision: 'approve' | 'reject') {
    return apiFetch<ChatDetail>(`/api/agents/${agentId}/chats/${chatId}/messages/${messageId}/approval`, {
      method: 'POST',
      body: JSON.stringify({ decision }),
    })
  },
}

export type AgentInsights = {
  byAgent: { agentId: string; chats: number; messages: number; lastActive: string }[]
  messagesByDay: { date: string; count: number }[]
  recentChats: { id: string; title: string; agentId: string; updatedAt: string }[]
}

export const insightsApi = {
  get() {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'
    return apiFetch<AgentInsights>(`/api/agents/insights?tz=${encodeURIComponent(tz)}`)
  },
}

export type AgentActionAttachment = {
  fileName: string
  originalName: string
  mimeType: string
  size: number
}

export type AgentActionItem = {
  id: string
  agentId: string
  chatId: string | null
  title: string
  description: string
  assignedBy: AgentUser | null
  assignedTo: AgentUser | null
  status: 'pending' | 'completed'
  reviewText: string
  attachments: AgentActionAttachment[]
  completedAt: string | null
  dueAt?: string | null
  createdAt: string
  updatedAt: string
}

/** Work that was assigned in an agent */
export type WorkRow = AgentActionItem & { kind: 'work'; agentName: string }

type ReviewText = { id: string; text: string; attachments: ReviewMessage['attachments'] }

/** One approver's review of a new agent */
export type ReviewRow = Pick<WorkRow, 'id' | 'agentId' | 'agentName' | 'title' | 'assignedBy' | 'assignedTo' | 'status' | 'createdAt' | 'completedAt'> & {
  kind: 'review'
  review: {
    decision: 'approved' | 'rejected' | null
    decidedBy: string
    /** It is this approver's turn now */
    isWaiting: boolean
    question: ReviewText | null
    answer: ReviewText | null
  }
}

/** A row on the Actions page, where every agent is listed */
export type AgentActionRow = WorkRow | ReviewRow

export type CreateAgentActionPayload = {
  title: string
  description?: string
  assignedTo: string
  chatId?: string | null
  dueAt?: string | null
}

export type CompleteAgentActionPayload = {
  reviewText: string
  attachments: { fileName: string; mimeType: string; dataBase64: string }[]
}

export const agentActionApi = {
  /** Actions of every agent this user can see */
  listAll() {
    return apiFetch<{ agents: { id: string; name: string }[]; actions: AgentActionRow[] }>('/api/agents/actions')
  },
  assignees(agentId: string) {
    return apiFetch<AgentUser[]>(`/api/agents/${agentId}/actions/assignees`)
  },
  list(agentId: string) {
    return apiFetch<AgentActionItem[]>(`/api/agents/${agentId}/actions`)
  },
  create(agentId: string, payload: CreateAgentActionPayload) {
    return apiFetch<AgentActionItem>(`/api/agents/${agentId}/actions`, {
      method: 'POST',
      body: JSON.stringify(payload),
    })
  },
  complete(agentId: string, actionId: string, payload: CompleteAgentActionPayload) {
    return apiFetch<AgentActionItem>(`/api/agents/${agentId}/actions/${actionId}/complete`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    })
  },
  remove(agentId: string, actionId: string) {
    return apiFetch<null>(`/api/agents/${agentId}/actions/${actionId}`, {
      method: 'DELETE',
    })
  },
  async openAttachment(agentId: string, actionId: string, fileName: string, title: string) {
    const blob = await apiFile(`/api/agents/${agentId}/actions/${actionId}/attachments/${encodeURIComponent(fileName)}`)
    const url = URL.createObjectURL(blob)
    window.open(url, '_blank', 'noopener,noreferrer')
    setTimeout(() => URL.revokeObjectURL(url), 60000)
    void downloadsApi.record({ kind: 'attachment', agentId, actionId, fileName, title })
  },
}

export type AutomationRuleItem = {
  id: string
  name: string
  condition: string
  action: string
  assignedTo?: AgentUser | null
  enabled: boolean
}

export type AgentRunItem = {
  id: string
  agentId: string
  triggeredBy: { id: string; userName: string; email: string } | null
  mode: string
  status: 'success' | 'error'
  summary: string
  steps: AgentStepItem[]
  trigger?: 'manual' | 'schedule'
  /** What the agent wants to do and may only do after someone approves */
  approvals?: { id: string; summary: string; status: 'pending' | 'approved' | 'rejected' }[]
  error: string
  durationMs: number
  createdAt: string
}

export type AgentOverviewData = {
  agent: AgentItem
  /** False when the server cannot send emails (SMTP is not set up) */
  emailReady?: boolean
  stats: {
    sourcesCount: number
    totalRuns: number
    totalChats: number
    pendingActions: number
    completedActions: number
  }
  latestRun: AgentRunItem | null
  recentActions: {
    id: string
    title: string
    status: 'pending' | 'completed'
    assignedByName: string
    assignedToName: string
    createdAt: string
  }[]
}

export const agentWorkspaceApi = {
  overview(agentId: string) {
    return apiFetch<AgentOverviewData>(`/api/agents/${agentId}/overview`)
  },
  run(agentId: string) {
    return apiFetch<AgentRunItem>(`/api/agents/${agentId}/run`, { method: 'POST' })
  },
  listRuns(agentId: string) {
    return apiFetch<AgentRunItem[]>(`/api/agents/${agentId}/runs`)
  },
  resolveApproval(agentId: string, runId: string, approvalId: string, decision: 'approve' | 'reject') {
    return apiFetch<AgentRunItem>(`/api/agents/${agentId}/runs/${runId}/approvals/${approvalId}`, {
      method: 'POST',
      body: JSON.stringify({ decision }),
    })
  },
  addRule(agentId: string, payload: { name: string; condition: string; action: string; assignedTo?: string | null }) {
    return apiFetch<AgentItem>(`/api/agents/${agentId}/automation`, {
      method: 'POST',
      body: JSON.stringify(payload),
    })
  },
  toggleRule(agentId: string, ruleId: string) {
    return apiFetch<AgentItem>(`/api/agents/${agentId}/automation/${ruleId}/toggle`, {
      method: 'PATCH',
    })
  },
  deleteRule(agentId: string, ruleId: string) {
    return apiFetch<AgentItem>(`/api/agents/${agentId}/automation/${ruleId}`, {
      method: 'DELETE',
    })
  },
}

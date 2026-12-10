import { API_BASE, apiFetch, getAccessToken } from './authApi'

export type AgentUser = { id: string; userName: string; email: string; profileImage?: string }

export type AgentItem = {
  id: string
  ownerId: string
  ownerName: string
  allowedUsers: AgentUser[]
  /** True for the creator and superadmins: they can edit, delete and change status */
  canManage: boolean
  name: string
  description: string
  instructions: string
  isActive: boolean
  connectors: string[]
  folders?: { id: string; name: string }[]
  documents: { id: string; title: string }[]
  customApis: { id: string; name: string }[]
  createdAt: string
  updatedAt: string
}

export type AgentPayload = {
  name: string
  description: string
  instructions: string
  connectors: string[]
  folderIds?: string[]
  documentIds: string[]
  customApiIds: string[]
  allowedUserIds: string[]
  isActive: boolean
}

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

export type ChatMessageItem = { id: string; role: 'user' | 'agent'; text: string; createdAt: string }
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
  createdAt: string
  updatedAt: string
}

export type CreateAgentActionPayload = {
  title: string
  description?: string
  assignedTo: string
  chatId?: string | null
}

export type CompleteAgentActionPayload = {
  reviewText: string
  attachments: { fileName: string; mimeType: string; dataBase64: string }[]
}

export const agentActionApi = {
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
  async openAttachment(agentId: string, actionId: string, fileName: string) {
    const token = getAccessToken()
    const res = await fetch(`${API_BASE}/api/agents/${agentId}/actions/${actionId}/attachments/${encodeURIComponent(fileName)}`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      credentials: 'include',
    })
    if (!res.ok) throw new Error('Failed to load attachment')
    const blob = await res.blob()
    const url = URL.createObjectURL(blob)
    window.open(url, '_blank', 'noopener,noreferrer')
    setTimeout(() => URL.revokeObjectURL(url), 60000)
  },
}

import { useEffect, useMemo, useState } from 'react'
import { agentApi, insightsApi, type AgentInsights, type AgentItem } from '../api/agentApi'
import {
  knowledgeSourceApi,
  type CustomApiItem,
  type InternalDocumentItem,
  type KnowledgeStatusMap,
} from '../api/knowledgeSourceApi'
import { getStoredUser, type AuthUser } from '../api/authApi'

export type Activity = { id: string; kind: 'agent' | 'document' | 'api' | 'chat'; title: string; detail: string; at: string }

const dayKey = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

export function greetingFor(date = new Date()) {
  const h = date.getHours()
  if (h < 12) return 'Good morning'
  if (h < 17) return 'Good afternoon'
  return 'Good evening'
}

// Ticking clock for the greeting header
export function useNow(intervalMs = 30000) {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), intervalMs)
    return () => clearInterval(t)
  }, [intervalMs])
  return now
}

const fileKind = (d: InternalDocumentItem) => {
  const name = d.originalName.toLowerCase()
  const ext = name.includes('.') ? name.split('.').pop()! : ''
  if (ext === 'pdf') return 'PDF'
  if (['doc', 'docx'].includes(ext)) return 'Word'
  if (['xls', 'xlsx', 'csv'].includes(ext)) return 'Sheet'
  if (['ppt', 'pptx'].includes(ext)) return 'Slides'
  if (['txt', 'md'].includes(ext)) return 'Text'
  if (['png', 'jpg', 'jpeg', 'gif', 'webp'].includes(ext)) return 'Image'
  return 'Other'
}

// Loads everything the Command Center shows. Each source can fail on its own (e.g. no permission).
export function useDashboardData() {
  const [user] = useState<AuthUser | null>(() => getStoredUser())
  const [agents, setAgents] = useState<AgentItem[]>([])
  const [insights, setInsights] = useState<AgentInsights | null>(null)
  const [status, setStatus] = useState<KnowledgeStatusMap | null>(null)
  const [documents, setDocuments] = useState<InternalDocumentItem[]>([])
  const [customApis, setCustomApis] = useState<CustomApiItem[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let settled = false
    const timer = window.setTimeout(() => {
      if (!settled) setLoading(false)
    }, 8000)

    Promise.allSettled([
      agentApi.list().then(setAgents),
      insightsApi.get().then(setInsights),
      knowledgeSourceApi.getStatus().then(setStatus),
      knowledgeSourceApi.listDocuments().then(setDocuments),
      knowledgeSourceApi.listCustomApis().then(setCustomApis),
    ]).finally(() => {
      settled = true
      window.clearTimeout(timer)
      setLoading(false)
    })

    return () => window.clearTimeout(timer)
  }, [])

  return useMemo(() => {
    const activeAgents = agents.filter((a) => a.isActive).length
    const connectorEntries = status ? Object.entries(status) : []
    const connectedConnectors = connectorEntries.filter(([, v]) => v?.connected).map(([k]) => k)
    const knowledgeSources = connectedConnectors.length + (documents.length ? 1 : 0) + (customApis.length ? 1 : 0)

    const chatsByAgent = new Map((insights?.byAgent ?? []).map((a) => [a.agentId, a]))
    const totalChats = (insights?.byAgent ?? []).reduce((s, a) => s + a.chats, 0)
    const totalMessages = (insights?.byAgent ?? []).reduce((s, a) => s + a.messages, 0)

    // Last 14 days of user messages, oldest first
    const counts = new Map((insights?.messagesByDay ?? []).map((d) => [d.date, d.count]))
    const messagesByDay = Array.from({ length: 14 }, (_, i) => {
      const d = new Date()
      d.setDate(d.getDate() - (13 - i))
      return { label: d.toLocaleDateString([], { day: 'numeric', month: 'short' }), short: d.toLocaleDateString([], { weekday: 'short' }), value: counts.get(dayKey(d)) ?? 0 }
    })
    const last7 = messagesByDay.slice(7).reduce((s, d) => s + d.value, 0)
    const prev7 = messagesByDay.slice(0, 7).reduce((s, d) => s + d.value, 0)
    const messageTrend = prev7 === 0 ? (last7 > 0 ? 100 : 0) : Math.round(((last7 - prev7) / prev7) * 100)

    // Agent leaderboard by messages
    const agentUsage = agents
      .map((a) => ({
        id: a.id,
        name: a.name,
        isActive: a.isActive,
        chats: chatsByAgent.get(a.id)?.chats ?? 0,
        messages: chatsByAgent.get(a.id)?.messages ?? 0,
        lastActive: chatsByAgent.get(a.id)?.lastActive ?? null,
        sources: a.connectors.length + a.documents.length + a.customApis.length,
      }))
      .sort((x, y) => y.messages - x.messages || y.chats - x.chats)

    // How often each source type is used by agents
    const sourceUsage = [
      { label: 'Connectors', value: agents.reduce((s, a) => s + a.connectors.length, 0) },
      { label: 'Documents', value: agents.reduce((s, a) => s + a.documents.length, 0) },
      { label: 'Custom APIs', value: agents.reduce((s, a) => s + a.customApis.length, 0) },
    ]

    // Knowledge base makeup
    const knowledgeMix = [
      { label: 'Connectors', value: connectedConnectors.length },
      { label: 'Documents', value: documents.length },
      { label: 'Custom APIs', value: customApis.length },
    ]

    const docKinds = Object.entries(
      documents.reduce<Record<string, number>>((m, d) => {
        const k = fileKind(d)
        m[k] = (m[k] ?? 0) + 1
        return m
      }, {}),
    ).map(([label, value]) => ({ label, value }))
    const storageBytes = documents.reduce((s, d) => s + (d.size || 0), 0)

    const agentName = new Map(agents.map((a) => [a.id, a.name]))
    const activity: Activity[] = [
      ...agents.map((a) => ({ id: `a-${a.id}`, kind: 'agent' as const, title: a.name, detail: 'Agent created', at: a.createdAt })),
      ...documents.map((d) => ({ id: `d-${d.id}`, kind: 'document' as const, title: d.title, detail: 'Document uploaded', at: d.createdAt })),
      ...customApis.map((c) => ({ id: `c-${c.id}`, kind: 'api' as const, title: c.name, detail: 'Custom API added', at: c.createdAt })),
      ...(insights?.recentChats ?? []).map((c) => ({ id: `ch-${c.id}`, kind: 'chat' as const, title: c.title, detail: `Chat with ${agentName.get(c.agentId) ?? 'agent'}`, at: c.updatedAt })),
    ]
      .sort((x, y) => new Date(y.at).getTime() - new Date(x.at).getTime())
      .slice(0, 8)

    // Simple readiness score: share of agents active, sources connected, and agents used
    const readiness = Math.round(
      ((agents.length ? activeAgents / agents.length : 0) * 40 +
        (connectorEntries.length ? connectedConnectors.length / connectorEntries.length : 0) * 30 +
        (agents.length ? agentUsage.filter((a) => a.chats > 0).length / agents.length : 0) * 30),
    )

    return {
      loading,
      user,
      userName: user?.userName || 'there',
      agents,
      totalAgents: agents.length,
      activeAgents,
      inactiveAgents: agents.length - activeAgents,
      connectorsTotal: connectorEntries.length || 8,
      connectedConnectors,
      documents,
      customApis,
      knowledgeSources,
      totalChats,
      totalMessages,
      messagesByDay,
      last7,
      messageTrend,
      agentUsage,
      sourceUsage,
      knowledgeMix,
      docKinds,
      storageBytes,
      activity,
      readiness,
    }
  }, [loading, user, agents, insights, status, documents, customApis])
}

export type DashboardData = ReturnType<typeof useDashboardData>

export const formatBytes = (b: number) =>
  b < 1024 ? `${b} B` : b < 1024 * 1024 ? `${(b / 1024).toFixed(1)} KB` : `${(b / 1024 / 1024).toFixed(1)} MB`

export const timeAgo = (iso: string) => {
  const s = Math.max(1, Math.round((Date.now() - new Date(iso).getTime()) / 1000))
  if (s < 60) return 'just now'
  const m = Math.round(s / 60)
  if (m < 60) return `${m}m ago`
  const h = Math.round(m / 60)
  if (h < 24) return `${h}h ago`
  const d = Math.round(h / 24)
  return `${d}d ago`
}

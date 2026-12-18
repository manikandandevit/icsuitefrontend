import { useEffect, useMemo, useState } from 'react'
import AppLayout from '../Layout/AppLayout'
import AgentBanner from './AgentBanner'
import HubStats from './HubStats'
import AgentCard, { agentCardCss, agentSources } from './AgentCard'
import { DeleteAgentModal } from './AgentModals'
import { knowledgeSourceApi } from '../api/knowledgeSourceApi'
import { agentApi, viewAgentUrl, type AgentItem } from '../api/agentApi'
import ReviewDrawer from '../ApprovalGovernance/ReviewDrawer'
import { toast } from '../components/Toast'

const CREATE_URL = '/intelligent-hub/create'

type PlatformId = 'vanden' | 'isafety' | 'agriculture'

const VANDEN_AGENT_NAMES = new Set([
  'proposal drafting agent',
  'valuation research agent',
  'transaction due-diligence agent',
  'finance transformation agent',
  'ip advisory agent',
  'internal knowledge agent',
])

function classifyAgent(agent: AgentItem): PlatformId {
  if (agent.platform === 'vanden' || agent.platform === 'isafety' || agent.platform === 'agriculture') {
    return agent.platform
  }
  const n = agent.name.trim().toLowerCase()
  if (VANDEN_AGENT_NAMES.has(n) || n.includes('vanden')) return 'vanden'
  if (n.includes('tbm') || n.includes('safety') || n.includes('isafety')) return 'isafety'
  return 'agriculture'
}

const PLATFORMS: {
  id: PlatformId
  title: string
  subtitle: string
  accentBg: string
  badgeColor: string
}[] = [
  {
    id: 'vanden',
    title: 'Vanden AI Platform',
    subtitle: 'Proposal drafting, valuation research, transaction due-diligence, finance transformation, IP advisory & internal knowledge.',
    accentBg: 'rgba(var(--c-main-rgb), 0.09)',
    badgeColor: 'var(--c-main)',
  },
  {
    id: 'isafety',
    title: 'iSafety',
    subtitle: 'Workplace safety operations, TBM creation, permits, hazard checks, and safety compliance workflows.',
    accentBg: 'rgba(var(--c-accent-rgb), 0.1)',
    badgeColor: '#EA580C',
  },
  {
    id: 'agriculture',
    title: 'Agriculture Agent',
    subtitle: 'Climate & soil risk, carbon finance, land & livelihood, and all remaining domain agents.',
    accentBg: 'rgba(22, 163, 74, 0.1)',
    badgeColor: '#15803D',
  },
]

// Same count the Knowledge Source page shows: connected providers + custom APIs + internal documents
async function loadKnowledgeSourceCount() {
  const [status, customApis, documents] = await Promise.all([
    knowledgeSourceApi.getStatus(),
    knowledgeSourceApi.listCustomApis(),
    knowledgeSourceApi.listDocuments(),
  ])
  return (
    Object.values(status).filter((p) => p?.connected).length +
    (customApis.length > 0 ? 1 : 0) +
    (documents.length > 0 ? 1 : 0)
  )
}

// Sources these agents use, counted the same way: each connector + custom APIs + internal documents
function countUsedSources(agents: AgentItem[]) {
  return (
    new Set(agents.flatMap((a) => a.connectors)).size +
    (agents.some((a) => a.customApis.length > 0) ? 1 : 0) +
    (agents.some((a) => a.documents.length > 0 || (a.folders?.length ?? 0) > 0) ? 1 : 0)
  )
}

// Intelligent Hub: home for building AI agents (design only for now)
function IntelligentHub() {
  const [search, setSearch] = useState('')
  const [knowledgeCount, setKnowledgeCount] = useState<number | string>('...')

  const [agents, setAgents] = useState<AgentItem[]>([])
  const [loadingAgents, setLoadingAgents] = useState(true)
  const [selectedPlatform, setSelectedPlatform] = useState<PlatformId | null>(null)
  const [reviewing, setReviewing] = useState<AgentItem | null>(null)
  const [deleting, setDeleting] = useState<AgentItem | null>(null)
  const [deleteBusy, setDeleteBusy] = useState(false)
  const [togglingId, setTogglingId] = useState<string | null>(null)

  useEffect(() => {
    loadKnowledgeSourceCount()
      .then(setKnowledgeCount)
      .catch(() => setKnowledgeCount(0))
    agentApi
      .list()
      .then(setAgents)
      .catch((err) => toast.error(err instanceof Error ? err.message : 'Failed to load agents'))
      .finally(() => setLoadingAgents(false))

    // Coming back to this tab shows the latest approval stages
    const refresh = () => void agentApi.list().then(setAgents).catch(() => {})
    window.addEventListener('focus', refresh)
    return () => window.removeEventListener('focus', refresh)
  }, [])

  const platform = PLATFORMS.find((p) => p.id === selectedPlatform)
  // The summary cards count every agent, or only the opened platform's agents
  const shownAgents = platform ? agents.filter((a) => classifyAgent(a) === platform.id) : agents
  const activeAgents = shownAgents.filter((a) => a.isActive).length

  // Search by agent name, description or any source name (and filter by selected platform when inside one)
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    const base = selectedPlatform ? agents.filter((a) => classifyAgent(a) === selectedPlatform) : agents
    if (!q) return base
    return base.filter(
      (a) =>
        a.name.toLowerCase().includes(q) ||
        a.description.toLowerCase().includes(q) ||
        agentSources(a).some((c) => c.label.toLowerCase().includes(q)),
    )
  }, [agents, search, selectedPlatform])

  const groupedCounts = useMemo(() => {
    const map: Record<PlatformId, { total: number; active: number; tokens: number }> = {
      vanden: { total: 0, active: 0, tokens: 0 },
      isafety: { total: 0, active: 0, tokens: 0 },
      agriculture: { total: 0, active: 0, tokens: 0 },
    }
    for (const a of agents) {
      const p = classifyAgent(a)
      map[p].total += 1
      if (a.isActive) map[p].active += 1
      map[p].tokens += a.tokenUsage?.totalTokens || 0
    }
    return map
  }, [agents])

  const editAgent = (a: AgentItem) => window.location.assign(`${CREATE_URL}?id=${a.id}`)

  // Flip Active/Inactive right away, save it, and undo if saving fails
  const toggleStatus = async (agent: AgentItem) => {
    const isActive = !agent.isActive
    setTogglingId(agent.id)
    setAgents((list) => list.map((a) => (a.id === agent.id ? { ...a, isActive } : a)))
    try {
      await agentApi.update(agent.id, { isActive })
      toast.success(`${agent.name} is now ${isActive ? 'active' : 'inactive'}`)
    } catch (err) {
      setAgents((list) => list.map((a) => (a.id === agent.id ? { ...a, isActive: agent.isActive } : a)))
      toast.error(err instanceof Error ? err.message : 'Failed to update status')
    } finally {
      setTogglingId(null)
    }
  }

  const confirmDelete = async () => {
    if (!deleting) return
    setDeleteBusy(true)
    try {
      await agentApi.remove(deleting.id)
      setAgents((list) => list.filter((a) => a.id !== deleting.id))
      toast.success('Agent deleted')
      setDeleting(null)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to delete agent')
    } finally {
      setDeleteBusy(false)
    }
  }

  return (
    <AppLayout title="Intelligent Hub">
      <div style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 20 }}>
        {/* Animated agent creation banner (full width, at the very top) */}
        <AgentBanner status={loadingAgents ? 'Loading...' : `${agents.length} Agent${agents.length === 1 ? '' : 's'} Created`} />

        {/* Toolbar: back button on the left inside a platform, search + create button on the right */}
        <div style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
          {selectedPlatform && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap', marginRight: 'auto' }}>
              <button
                type="button"
                onClick={() => {
                  setSelectedPlatform(null)
                  setSearch('')
                }}
                style={{
                  height: 36,
                  padding: '0 14px',
                  borderRadius: 6,
                  border: '1px solid rgba(var(--c-dark-rgb), 0.2)',
                  backgroundColor: '#FFFFFF',
                  color: 'var(--c-dark)',
                  fontSize: 13,
                  fontWeight: 600,
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                }}
              >
                ← Back to Platforms
              </button>
              <h2 style={{ margin: 0, fontSize: 18, fontWeight: 700, color: 'var(--c-dark)' }}>
                {platform?.title}
              </h2>
              <span style={{ fontSize: 12, fontWeight: 600, color: 'rgba(var(--c-dark-rgb), 0.6)' }}>
                ({filtered.length} {filtered.length === 1 ? 'Agent' : 'Agents'})
              </span>
            </div>
          )}
          <label
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              width: 280,
              maxWidth: '100%',
              height: 40,
              padding: '0 12px',
              boxSizing: 'border-box',
              borderRadius: 6,
              border: '1px solid rgba(var(--c-dark-rgb), 0.2)',
              backgroundColor: '#FFFFFF',
            }}
          >
            <svg viewBox="0 0 24 24" width={18} height={18} fill="none" stroke="rgba(var(--c-dark-rgb), 0.55)" strokeWidth={2} strokeLinecap="round" aria-hidden="true">
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-3.5-3.5" />
            </svg>
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search agents..."
              aria-label="Search agents"
              style={{ flex: 1, minWidth: 0, border: 'none', outline: 'none', fontSize: 14, color: 'var(--c-dark)', background: 'transparent' }}
            />
          </label>
          <button
            type="button"
            onClick={() => window.location.assign(CREATE_URL)}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 8,
              height: 40,
              padding: '0 18px',
              borderRadius: 6,
              border: 'none',
              cursor: 'pointer',
              fontSize: 14,
              fontWeight: 600,
              color: '#FFFFFF',
              backgroundColor: 'var(--c-dark)',
              boxShadow: '0 4px 10px rgba(var(--c-dark-rgb), 0.2)',
            }}
          >
            <svg viewBox="0 0 24 24" width={18} height={18} fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" aria-hidden="true">
              <path d="M12 5v14M5 12h14" />
            </svg>
            Create Agent
          </button>
        </div>

        {/* Summary cards */}
        <HubStats
          totalAgents={shownAgents.length}
          activeAgents={activeAgents}
          inactiveAgents={shownAgents.length - activeAgents}
          knowledgeSources={platform ? countUsedSources(shownAgents) : knowledgeCount}
          platformTitle={platform?.title}
        />

        {/* Platform Cards or Agent Cards */}
        <style>{agentCardCss}</style>
        {loadingAgents ? (
          <span style={{ fontSize: 14, color: 'rgba(var(--c-dark-rgb), 0.6)' }}>Loading agents...</span>
        ) : !selectedPlatform && !search.trim() ? (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 20 }}>
            {PLATFORMS.map((p) => {
              const stats = groupedCounts[p.id]
              return (
                <div
                  key={p.id}
                  onClick={() => setSelectedPlatform(p.id)}
                  className="ag-card"
                  style={{
                    backgroundColor: '#FFFFFF',
                    border: '1px solid rgba(var(--c-dark-rgb), 0.14)',
                    borderRadius: 10,
                    padding: 24,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 16,
                    cursor: 'pointer',
                    boxShadow: '0 2px 10px rgba(var(--c-dark-rgb), 0.05)',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
                    <div
                      style={{
                        width: 56,
                        height: 56,
                        borderRadius: 12,
                        backgroundColor: p.accentBg,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        overflow: 'hidden',
                        flexShrink: 0,
                      }}
                    >
                      {p.id === 'vanden' ? (
                        <img src="/vanden-icon.png" alt="Vanden AI Platform" style={{ width: 44, height: 44, objectFit: 'contain', borderRadius: 8 }} />
                      ) : p.id === 'isafety' ? (
                        <img src="/isafety-icon.jpg" alt="iSafety" style={{ width: 44, height: 44, objectFit: 'contain', borderRadius: 8 }} />
                      ) : (
                        <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#15803D" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                          <path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z" />
                          <path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12" />
                        </svg>
                      )}
                    </div>
                    <span
                      style={{
                        padding: '4px 12px',
                        borderRadius: 999,
                        fontSize: 12,
                        fontWeight: 700,
                        color: p.badgeColor,
                        backgroundColor: p.accentBg,
                      }}
                    >
                      {stats.total} {stats.total === 1 ? 'Agent' : 'Agents'}
                    </span>
                  </div>

                  <div>
                    <h2 style={{ margin: 0, fontSize: 18, fontWeight: 700, color: 'var(--c-dark)' }}>{p.title}</h2>
                    <p style={{ margin: '6px 0 0', fontSize: 13, lineHeight: 1.5, color: 'rgba(var(--c-dark-rgb), 0.68)' }}>
                      {p.subtitle}
                    </p>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 12, color: 'rgba(var(--c-dark-rgb), 0.65)', paddingTop: 4 }}>
                    <span>{stats.active} Active</span>
                    <span>{stats.tokens.toLocaleString()} tokens used</span>
                  </div>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation()
                      setSelectedPlatform(p.id)
                    }}
                    style={{
                      marginTop: 'auto',
                      height: 38,
                      borderRadius: 6,
                      border: 0,
                      backgroundColor: 'var(--c-dark)',
                      color: '#FFFFFF',
                      fontSize: 13,
                      fontWeight: 600,
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 6,
                    }}
                  >
                    View Agents
                    <svg viewBox="0 0 24 24" width={15} height={15} fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" aria-hidden="true">
                      <path d="M5 12h14M13 6l6 6-6 6" />
                    </svg>
                  </button>
                </div>
              )
            })}
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {filtered.length === 0 ? (
              <div
                style={{
                  padding: '36px 20px',
                  borderRadius: 6,
                  border: '1px dashed rgba(var(--c-dark-rgb), 0.25)',
                  textAlign: 'center',
                  fontSize: 14,
                  color: 'rgba(var(--c-dark-rgb), 0.65)',
                }}
              >
                {agents.length === 0 ? 'No agents yet. Click Create Agent to build your first one.' : `No agents match "${search}".`}
              </div>
            ) : (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: 20 }}>
                {filtered.map((a, i) => (
                  <AgentCard
                    key={a.id}
                    agent={a}
                    index={i}
                    onEdit={() => editAgent(a)}
                    onDelete={() => setDeleting(a)}
                    onView={() => window.location.assign(viewAgentUrl(a.id))}
                    onReview={() => setReviewing(a)}
                    onOpen={() => window.location.assign(`/intelligent-hub/chat?id=${a.id}`)}
                    onToggleStatus={() => toggleStatus(a)}
                    toggling={togglingId === a.id}
                  />
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {reviewing && (
        <ReviewDrawer
          agentId={reviewing.id}
          agentName={reviewing.name}
          onClose={() => setReviewing(null)}
          onSent={() => void agentApi.list().then(setAgents).catch(() => {})}
        />
      )}
      {deleting && (
        <DeleteAgentModal
          agent={deleting}
          busy={deleteBusy}
          onCancel={() => setDeleting(null)}
          onConfirm={confirmDelete}
        />
      )}
    </AppLayout>
  )
}

export default IntelligentHub

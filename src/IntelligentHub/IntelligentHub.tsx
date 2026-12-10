import { useEffect, useMemo, useState } from 'react'
import AppLayout from '../Layout/AppLayout'
import AgentBanner from './AgentBanner'
import HubStats from './HubStats'
import AgentCard, { agentCardCss, agentSources } from './AgentCard'
import { DeleteAgentModal, ViewAgentModal } from './AgentModals'
import { knowledgeSourceApi } from '../api/knowledgeSourceApi'
import { agentApi, type AgentItem } from '../api/agentApi'
import { toast } from '../components/Toast'

const CREATE_URL = '/intelligent-hub/create'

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

// Intelligent Hub: home for building AI agents (design only for now)
function IntelligentHub() {
  const [search, setSearch] = useState('')
  const [knowledgeCount, setKnowledgeCount] = useState<number | string>('...')

  const [agents, setAgents] = useState<AgentItem[]>([])
  const [loadingAgents, setLoadingAgents] = useState(true)
  const [viewing, setViewing] = useState<AgentItem | null>(null)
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
  }, [])

  const totalAgents = agents.length
  const activeAgents = agents.filter((a) => a.isActive).length
  const inactiveAgents = totalAgents - activeAgents

  // Search by agent name, description or any source name
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return agents
    return agents.filter(
      (a) =>
        a.name.toLowerCase().includes(q) ||
        a.description.toLowerCase().includes(q) ||
        agentSources(a).some((c) => c.label.toLowerCase().includes(q)),
    )
  }, [agents, search])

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
        <AgentBanner status={loadingAgents ? 'Loading...' : `${totalAgents} Agent${totalAgents === 1 ? '' : 's'} Created`} />

        {/* Toolbar: search + create button, right aligned */}
        <div style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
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
              border: '1px solid rgba(11, 31, 77, 0.2)',
              backgroundColor: '#FFFFFF',
            }}
          >
            <svg viewBox="0 0 24 24" width={18} height={18} fill="none" stroke="rgba(11, 31, 77, 0.55)" strokeWidth={2} strokeLinecap="round" aria-hidden="true">
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-3.5-3.5" />
            </svg>
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search agents..."
              aria-label="Search agents"
              style={{ flex: 1, minWidth: 0, border: 'none', outline: 'none', fontSize: 14, color: '#0B1F4D', background: 'transparent' }}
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
              backgroundColor: '#0B1F4D',
              boxShadow: '0 4px 10px rgba(11, 31, 77, 0.2)',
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
          totalAgents={totalAgents}
          activeAgents={activeAgents}
          inactiveAgents={inactiveAgents}
          knowledgeSources={knowledgeCount}
        />

        {/* Agent cards */}
        <style>{agentCardCss}</style>
        {loadingAgents ? (
          <span style={{ fontSize: 14, color: 'rgba(11, 31, 77, 0.6)' }}>Loading agents...</span>
        ) : filtered.length === 0 ? (
          <div
            style={{
              padding: '36px 20px',
              borderRadius: 6,
              border: '1px dashed rgba(11, 31, 77, 0.25)',
              textAlign: 'center',
              fontSize: 14,
              color: 'rgba(11, 31, 77, 0.65)',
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
                onView={() => setViewing(a)}
                onOpen={() => window.location.assign(`/intelligent-hub/chat?id=${a.id}`)}
                onToggleStatus={() => toggleStatus(a)}
                toggling={togglingId === a.id}
              />
            ))}
          </div>
        )}
      </div>

      {viewing && (
        <ViewAgentModal
          agent={viewing}
          onClose={() => setViewing(null)}
          onEdit={() => editAgent(viewing)}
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

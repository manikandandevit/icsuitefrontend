import { useEffect, useMemo, useState } from 'react'
import AppLayout from '../../Layout/AppLayout'
import { agentApi, type AgentItem } from '../../api/agentApi'
import { toast } from '../../components/Toast'
import { chatCss, useAgentChat } from './chatShared'
import ChatOption1 from './ChatOption1'

// Agent chat page (design preview). /intelligent-hub/chat?id=<agentId>
function AgentChat() {
  const agentId = useMemo(() => new URLSearchParams(window.location.search).get('id'), [])
  const [agent, setAgent] = useState<AgentItem | null>(null)
  const chat = useAgentChat(agentId)

  useEffect(() => {
    if (!agentId) return
    agentApi
      .get(agentId)
      .then(setAgent)
      .catch((err) => toast.error(err instanceof Error ? err.message : 'Failed to load agent'))
  }, [agentId])

  return (
    <AppLayout title={agent ? agent.name : 'Agent Chat'}>
      <style>{chatCss}</style>
      <div style={{ height: 'calc(100vh - 68px)', minHeight: 0 }}>
        <ChatOption1 chat={chat} agent={agent} agentName={agent?.name || 'Agent'} />
      </div>
    </AppLayout>
  )
}

export default AgentChat

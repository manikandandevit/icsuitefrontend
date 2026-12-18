import AppLayout from '../Layout/AppLayout'
import { chartCss, T } from './charts'
import { greetingFor, useDashboardData, useNow } from './useDashboardData'
import Design1 from './designs/Design1'

// Command Center: live overview of agents, chats and knowledge sources
function CommandCenter() {
  const d = useDashboardData()
  const now = useNow()

  return (
    <AppLayout title="Command Center">
      <style>{chartCss}</style>
      <div style={{ padding: 24, backgroundColor: 'var(--c-page)', minHeight: '100%', boxSizing: 'border-box' }}>
        {d.loading ? (
          <div style={{ padding: 60, textAlign: 'center', color: T.muted, fontSize: 14 }}>Loading your Command Center...</div>
        ) : (
          <Design1 d={d} now={now} greeting={greetingFor(now)} />
        )}
      </div>
    </AppLayout>
  )
}

export default CommandCenter

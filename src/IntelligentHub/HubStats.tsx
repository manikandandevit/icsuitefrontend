import type { ReactNode } from 'react'

type Stat = { label: string; value: number | string; hint: string; accent: string; icon: ReactNode }

const css = `
@keyframes ih-card { from { opacity: 0; transform: translateY(12px); } to { opacity: 1; transform: none; } }
.ih-card { opacity: 0; animation: ih-card .45s cubic-bezier(.2,.7,.2,1) forwards; transition: transform .2s, box-shadow .2s; }
.ih-card:hover { transform: translateY(-3px); box-shadow: 0 10px 22px rgba(11, 31, 77, .12) !important; }
@media (prefers-reduced-motion: reduce) { .ih-card { animation: none; opacity: 1; } }
`

const Icon = ({ d, color }: { d: string; color: string }) => (
  <svg viewBox="0 0 24 24" width={22} height={22} fill="none" stroke={color} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={d} />
  </svg>
)

const ROBOT = 'M12 3v3M5 9a3 3 0 0 1 3-3h8a3 3 0 0 1 3 3v7a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3V9ZM9.5 12h.01M14.5 12h.01M9.5 15.5h5'
const CHECK = 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM8 12.5l2.5 2.5L16 9.5'
const PAUSE = 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM10 9v6M14 9v6'
const BOOK = 'M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2V5ZM8 7h7M8 11h5'

type Props = {
  totalAgents: number
  activeAgents: number
  inactiveAgents: number
  knowledgeSources: number | string
}

// Four summary cards under the toolbar
function HubStats({ totalAgents, activeAgents, inactiveAgents, knowledgeSources }: Props) {
  const stats: Stat[] = [
    { label: 'Total Agents', value: totalAgents, hint: 'All agents you have created', accent: '#1E3A8A', icon: <Icon d={ROBOT} color="#1E3A8A" /> },
    { label: 'Active Agents', value: activeAgents, hint: 'Currently running', accent: '#2E7D32', icon: <Icon d={CHECK} color="#2E7D32" /> },
    { label: 'Inactive Agents', value: inactiveAgents, hint: 'Paused or in draft', accent: '#9E9E9E', icon: <Icon d={PAUSE} color="#757575" /> },
    { label: 'Total Knowledge Sources', value: knowledgeSources, hint: 'Connected in Knowledge Source', accent: '#FF6B00', icon: <Icon d={BOOK} color="#FF6B00" /> },
  ]

  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 20 }}>
      <style>{css}</style>
      {stats.map((s, i) => (
        <div
          key={s.label}
          className="ih-card"
          style={{
            animationDelay: `${0.1 + i * 0.08}s`,
            position: 'relative',
            overflow: 'hidden',
            padding: '18px 20px',
            borderRadius: 6,
            backgroundColor: '#FFFFFF',
            border: '1px solid rgba(11, 31, 77, 0.12)',
            borderTop: `3px solid ${s.accent}`,
            boxShadow: '0 2px 8px rgba(11, 31, 77, 0.06)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <span style={{ fontSize: 13, fontWeight: 600, color: 'rgba(11, 31, 77, 0.7)' }}>{s.label}</span>
            <span style={{ fontSize: 28, fontWeight: 700, color: '#0B1F4D', lineHeight: 1.1 }}>{s.value}</span>
            <span style={{ fontSize: 12, color: 'rgba(11, 31, 77, 0.55)' }}>{s.hint}</span>
          </div>
          <span
            style={{
              width: 44,
              height: 44,
              flexShrink: 0,
              borderRadius: 10,
              backgroundColor: `${s.accent}1A`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            {s.icon}
          </span>
        </div>
      ))}
    </div>
  )
}

export default HubStats

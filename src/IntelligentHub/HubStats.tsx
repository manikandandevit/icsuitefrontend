import type { ReactNode } from 'react'

export type Stat = { label: string; value: number | string; hint: string; accent: string; icon: ReactNode }

const css = `
@keyframes ih-card { from { opacity: 0; transform: translateY(12px); } to { opacity: 1; transform: none; } }
.ih-card { opacity: 0; animation: ih-card .45s cubic-bezier(.2,.7,.2,1) forwards; transition: transform .2s, box-shadow .2s; }
.ih-card:hover { transform: translateY(-3px); box-shadow: 0 10px 22px rgba(var(--c-dark-rgb), .12) !important; }
@media (prefers-reduced-motion: reduce) { .ih-card { animation: none; opacity: 1; } }
`

export const StatIcon = ({ d, color, size = 22 }: { d: string; color: string; size?: number }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke={color} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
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
  /** Set when the cards show one platform only */
  platformTitle?: string
}

// Four summary cards under the toolbar
function HubStats({ totalAgents, activeAgents, inactiveAgents, knowledgeSources, platformTitle }: Props) {
  const stats: Stat[] = [
    { label: 'Total Agents', value: totalAgents, hint: platformTitle ? `In ${platformTitle}` : 'All agents you have created', accent: 'var(--c-dark-2)', icon: <StatIcon d={ROBOT} color="var(--c-dark-2)" /> },
    { label: 'Active Agents', value: activeAgents, hint: 'Currently running', accent: '#2E7D32', icon: <StatIcon d={CHECK} color="#2E7D32" /> },
    { label: 'Inactive Agents', value: inactiveAgents, hint: 'Paused or in draft', accent: '#9E9E9E', icon: <StatIcon d={PAUSE} color="#757575" /> },
    { label: 'Total Knowledge Sources', value: knowledgeSources, hint: platformTitle ? 'Used by these agents' : 'Connected in Knowledge Source', accent: 'var(--c-accent)', icon: <StatIcon d={BOOK} color="var(--c-accent)" /> },
  ]

  return <StatCards stats={stats} />
}

// small: two cards per row as one short line (icon, label, number)
export function StatCards({ stats, small }: { stats: Stat[]; small?: boolean }) {
  return (
    <div style={{ display: 'grid', gridTemplateColumns: small ? 'repeat(2, minmax(0, 1fr))' : 'repeat(auto-fit, minmax(220px, 1fr))', gap: small ? 12 : 20 }}>
      <style>{css}</style>
      {stats.map((s, i) => (
        <div
          key={s.label}
          className="ih-card"
          style={{
            animationDelay: `${0.1 + i * 0.08}s`,
            position: 'relative',
            overflow: 'hidden',
            padding: small ? '9px 14px' : '18px 20px',
            borderRadius: 6,
            backgroundColor: 'var(--c-card)',
            border: '1px solid rgba(var(--c-text-rgb), 0.12)',
            borderTop: `${small ? 2 : 3}px solid ${s.accent}`,
            boxShadow: '0 2px 8px rgba(var(--c-dark-rgb), 0.06)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
          }}
        >
          <div style={small ? { display: 'flex', alignItems: 'center', justifyContent: 'space-between', flex: 1 } : { display: 'flex', flexDirection: 'column', gap: 4 }}>
            <span style={{ fontSize: small ? 14 : 13, fontWeight: 600, color: 'rgba(var(--c-text-rgb), 0.7)' }}>{s.label}</span>
            <span style={{ fontSize: small ? 21 : 28, fontWeight: 700, color: 'var(--c-text)', lineHeight: 1.1 }}>{s.value}</span>
            {!small && <span style={{ fontSize: 12, color: 'rgba(var(--c-text-rgb), 0.55)' }}>{s.hint}</span>}
          </div>
          <span
            style={{
              order: small ? -1 : 0,
              width: small ? 34 : 44,
              height: small ? 34 : 44,
              flexShrink: 0,
              borderRadius: small ? 6 : 10,
              backgroundColor: `color-mix(in srgb, ${s.accent} 10%, transparent)`,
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

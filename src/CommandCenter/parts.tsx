import type { CSSProperties, ReactNode } from 'react'
import AiIcon from '../IntelligentHub/AiIcon'
import { T } from './charts'
import { timeAgo, type Activity, type DashboardData } from './useDashboardData'

export type DesignProps = { d: DashboardData; now: Date; greeting: string }

const P = (d: string, size = 18, color = 'currentColor') => (
  <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke={color} strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={d} />
  </svg>
)

export const Ico = {
  agent: (s = 18, c?: string) => P('M12 3v3M5 9a3 3 0 0 1 3-3h8a3 3 0 0 1 3 3v7a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3V9ZM9.5 12h.01M14.5 12h.01M9.5 15.5h5', s, c),
  active: (s = 18, c?: string) => P('M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM8 12.5l2.5 2.5L16 9.5', s, c),
  book: (s = 18, c?: string) => P('M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2V5ZM8 7h7M8 11h5', s, c),
  chat: (s = 18, c?: string) => P('M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12Z', s, c),
  doc: (s = 18, c?: string) => P('M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9l-6-6ZM14 3v6h6M8 13h8M8 17h5', s, c),
  api: (s = 18, c?: string) => P('M8 9l-4 3 4 3M16 9l4 3-4 3M13.5 6l-3 12', s, c),
  plug: (s = 18, c?: string) => P('M9 2v6M15 2v6M6 8h12v4a6 6 0 0 1-12 0V8ZM12 18v4', s, c),
  plus: (s = 18, c?: string) => P('M12 5v14M5 12h14', s, c),
  arrow: (s = 16, c?: string) => P('M7 17 17 7M9 7h8v8', s, c),
  up: (s = 14, c?: string) => P('M7 14l5-5 5 5', s, c),
  down: (s = 14, c?: string) => P('M7 10l5 5 5-5', s, c),
  sun: (s = 18, c?: string) => P('M12 17a5 5 0 1 0 0-10 5 5 0 0 0 0 10ZM12 1v2M12 21v2M4.2 4.2l1.4 1.4M18.4 18.4l1.4 1.4M1 12h2M21 12h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4', s, c),
  moon: (s = 18, c?: string) => P('M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z', s, c),
  bolt: (s = 18, c?: string) => P('M13 2 3 14h9l-1 8 10-12h-9l1-8Z', s, c),
}

export const greetIcon = (now: Date, size = 22, color?: string) => (now.getHours() >= 6 && now.getHours() < 18 ? Ico.sun(size, color) : Ico.moon(size, color))

export const fmtDate = (now: Date) => now.toLocaleDateString([], { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
export const fmtTime = (now: Date) => now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })

export function Card({ title, subtitle, right, children, style, delay = 0, dark = false }: { title?: string; subtitle?: string; right?: ReactNode; children: ReactNode; style?: CSSProperties; delay?: number; dark?: boolean }) {
  return (
    <div
      className="cc-card cc-rise"
      style={{
        animationDelay: `${delay}s`,
        padding: 20,
        borderRadius: 14,
        backgroundColor: dark ? 'rgba(255,255,255,.05)' : 'var(--c-card)',
        border: `1px solid ${dark ? 'rgba(255,255,255,.1)' : T.border}`,
        boxShadow: dark ? 'none' : '0 2px 10px rgba(var(--c-dark-rgb),.05)',
        minWidth: 0,
        display: 'flex',
        flexDirection: 'column',
        gap: 14,
        ...style,
      }}
    >
      {(title || right) && (
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 }}>
          <div>
            {title && <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: dark ? '#FFFFFF' : T.brown }}>{title}</h3>}
            {subtitle && <span style={{ fontSize: 12, color: dark ? 'rgba(255,255,255,.55)' : T.muted }}>{subtitle}</span>}
          </div>
          {right}
        </div>
      )}
      {children}
    </div>
  )
}

export function Trend({ value, light = false }: { value: number; light?: boolean }) {
  const up = value >= 0
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 2,
        padding: '2px 8px',
        borderRadius: 999,
        fontSize: 11,
        fontWeight: 700,
        color: up ? (light ? '#A5D6A7' : T.green) : light ? '#EF9A9A' : '#C62828',
        backgroundColor: up ? (light ? 'rgba(165,214,167,.15)' : 'rgba(46,125,50,.1)') : light ? 'rgba(239,154,154,.15)' : 'rgba(198,40,40,.08)',
      }}
    >
      {up ? Ico.up(12) : Ico.down(12)}
      {Math.abs(value)}%
    </span>
  )
}

const activityIcon = (a: Activity) => (a.kind === 'agent' ? Ico.agent(15) : a.kind === 'document' ? Ico.doc(15) : a.kind === 'api' ? Ico.api(15) : Ico.chat(15))
const activityColor = (a: Activity) => (a.kind === 'agent' ? T.orange : a.kind === 'document' ? T.brown2 : a.kind === 'api' ? T.tan : T.green)

export function ActivityList({ items, dark = false }: { items: Activity[]; dark?: boolean }) {
  if (items.length === 0) return <span style={{ fontSize: 13, color: dark ? 'rgba(255,255,255,.5)' : T.muted }}>No activity yet.</span>
  return (
    <div style={{ display: 'flex', flexDirection: 'column' }}>
      {items.map((a, i) => (
        <div key={a.id} className="cc-rise" style={{ animationDelay: `${0.2 + i * 0.06}s`, display: 'flex', gap: 12, position: 'relative', paddingBottom: i === items.length - 1 ? 0 : 14 }}>
          {i < items.length - 1 && <span style={{ position: 'absolute', left: 15, top: 32, bottom: 0, width: 2, backgroundColor: dark ? 'rgba(255,255,255,.1)' : T.border }} />}
          <span style={{ width: 32, height: 32, flexShrink: 0, borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'center', color: activityColor(a), backgroundColor: `color-mix(in srgb, ${activityColor(a)} 12%, transparent)` }}>{activityIcon(a)}</span>
          <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
            <span style={{ fontSize: 13, fontWeight: 600, color: dark ? '#FFFFFF' : T.brown, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{a.title}</span>
            <span style={{ fontSize: 12, color: dark ? 'rgba(255,255,255,.55)' : T.muted }}>
              {a.detail} · {timeAgo(a.at)}
            </span>
          </div>
        </div>
      ))}
    </div>
  )
}

export function QuickActions({ dark = false }: { dark?: boolean }) {
  const actions = [
    { label: 'Create Agent', href: '/intelligent-hub/create', icon: Ico.plus(16) },
    { label: 'Add Knowledge', href: '/knowledge-source', icon: Ico.book(16) },
    { label: 'Open Agents', href: '/intelligent-hub', icon: Ico.agent(16) },
  ]
  return (
    <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
      {actions.map((a, i) => (
        <a
          key={a.href}
          href={a.href}
          className="cc-card"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 8,
            height: 38,
            padding: '0 14px',
            borderRadius: 10,
            fontSize: 13,
            fontWeight: 600,
            textDecoration: 'none',
            color: i === 0 ? '#FFFFFF' : dark ? '#FFFFFF' : T.brown,
            backgroundColor: i === 0 ? T.orange : dark ? 'rgba(255,255,255,.1)' : 'var(--c-card)',
            border: i === 0 ? 'none' : `1px solid ${dark ? 'rgba(255,255,255,.15)' : T.border}`,
          }}
        >
          {a.icon}
          {a.label}
        </a>
      ))}
    </div>
  )
}

export function AiBadge({ size = 44 }: { size?: number }) {
  return (
    <span style={{ width: size, height: size, flexShrink: 0, borderRadius: size / 3.5, backgroundImage: `linear-gradient(135deg, var(--c-dark), ${T.brown2})`, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 6px 14px rgba(var(--c-dark-rgb),.25)' }}>
      <AiIcon size={Math.round(size * 0.6)} />
    </span>
  )
}

// One-sentence summary of the workspace
export function summarySentence(d: DashboardData) {
  if (d.totalAgents === 0) return `You have ${d.knowledgeSources} knowledge source${d.knowledgeSources === 1 ? '' : 's'} ready. Create your first agent to get started.`
  return `You have ${d.activeAgents} active agent${d.activeAgents === 1 ? '' : 's'} using ${d.knowledgeSources} knowledge source${d.knowledgeSources === 1 ? '' : 's'}, with ${d.last7} message${d.last7 === 1 ? '' : 's'} in the last 7 days.`
}

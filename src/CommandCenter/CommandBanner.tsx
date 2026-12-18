import { useEffect, useState, type ReactNode } from 'react'
import AiIcon from '../IntelligentHub/AiIcon'
import { AnimatedNumber } from './charts'
import { Ico, QuickActions, fmtDate, fmtTime, greetIcon, type DesignProps } from './parts'

// Same structure as the Knowledge Source and Intelligent Hub banners: the box itself is always visible,
// only the text and tiles inside animate in.
const css = `
@keyframes cb-rise { from { opacity: 0; transform: translateY(14px); } to { opacity: 1; transform: none; } }
@keyframes cb-blink { 50% { opacity: 0; } }
@keyframes cb-pop { from { opacity: 0; transform: scale(0.6) rotate(-10deg); } to { opacity: 1; transform: none; } }
@keyframes cb-underline { from { transform: scaleX(0); } to { transform: scaleX(1); } }
@keyframes cb-tile { from { opacity: 0; transform: translateY(18px) scale(0.95); } to { opacity: 1; transform: none; } }
@keyframes cb-glow { 0%, 100% { box-shadow: 0 6px 16px rgba(0,0,0,.25), 0 0 0 0 rgba(var(--c-accent-soft-rgb),0); } 50% { box-shadow: 0 6px 16px rgba(0,0,0,.25), 0 0 0 4px rgba(var(--c-accent-soft-rgb),.55); } }
@keyframes cb-float { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-10px); } }
@keyframes cb-spark { 0% { opacity: 0; transform: translateY(0) scale(.6); } 30% { opacity: 1; } 100% { opacity: 0; transform: translateY(-60px) scale(1); } }
@keyframes cb-shift { 0%, 100% { background-position: 0% 50%; } 50% { background-position: 100% 50%; } }

.cb-box { background-size: 200% 200%; animation: cb-shift 14s ease infinite; }
.cb-rise { opacity: 0; animation: cb-rise 0.6s cubic-bezier(.2,.7,.2,1) forwards; }
.cb-caret { margin-left: 2px; color: var(--c-accent-2); animation: cb-blink 1s step-end infinite; }
.cb-pop { animation: cb-pop 0.35s ease-out; }
.cb-underline { display: block; height: 3px; width: 64px; border-radius: 2px; background: var(--c-accent); transform-origin: left; transform: scaleX(0); animation: cb-underline 0.6s ease-out 0.7s forwards; }
.cb-tile-wrap { opacity: 0; animation: cb-tile 0.5s cubic-bezier(.2,.7,.2,1) forwards; }
.cb-tile { transition: transform .2s; animation: cb-glow 5s ease-in-out infinite; }
.cb-tile:hover { transform: translateY(-4px); }
.cb-float { animation: cb-float 6s ease-in-out infinite; }
.cb-spark { position: absolute; width: 6px; height: 6px; border-radius: 50%; background: var(--c-accent-2); opacity: 0; animation: cb-spark 3.2s ease-out infinite; }

@media (prefers-reduced-motion: reduce) {
  .cb-rise, .cb-tile-wrap, .cb-underline { animation: none; opacity: 1; transform: none; }
  .cb-box, .cb-caret, .cb-pop, .cb-tile, .cb-float, .cb-spark { animation: none; }
}
`

const delay = (s: number) => ({ animationDelay: `${s}s` })
const TYPE_MS = 60
const DELETE_MS = 30
const HOLD_MS = 1500

// Types each live stat, waits, deletes it, then moves to the next one
function TypingStat({ items }: { items: { text: string; icon: ReactNode }[] }) {
  const [index, setIndex] = useState(0)
  const [text, setText] = useState('')
  const [deleting, setDeleting] = useState(false)
  const full = items[index % items.length].text

  useEffect(() => {
    let t: ReturnType<typeof setTimeout>
    if (!deleting && text === full) t = setTimeout(() => setDeleting(true), HOLD_MS)
    else if (deleting && text === '') {
      setDeleting(false)
      setIndex((i) => (i + 1) % items.length)
    } else
      t = setTimeout(() => setText(deleting ? full.slice(0, text.length - 1) : full.slice(0, text.length + 1)), deleting ? DELETE_MS : TYPE_MS)
    return () => clearTimeout(t)
  }, [text, deleting, full, items.length])

  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
      <span key={index} className="cb-pop" style={{ width: 30, height: 30, borderRadius: 6, backgroundColor: '#FFFFFF', color: 'var(--c-dark-2)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 4px 10px rgba(0,0,0,.25)' }}>
        {items[index % items.length].icon}
      </span>
      <span style={{ color: 'var(--c-accent-2)', fontWeight: 700 }}>
        {text}
        <span className="cb-caret" aria-hidden="true">|</span>
      </span>
    </span>
  )
}

function CommandBanner({ d, now, greeting }: DesignProps) {
  const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? '' : 's'}`
  const typing = [
    { text: plural(d.activeAgents, 'active agent'), icon: Ico.agent(18) },
    { text: plural(d.knowledgeSources, 'knowledge source'), icon: Ico.book(18) },
    { text: plural(d.totalChats, 'chat'), icon: Ico.chat(18) },
    { text: `${plural(d.last7, 'message')} this week`, icon: Ico.bolt(18) },
  ]
  const tiles = [
    { label: 'Agents', value: d.totalAgents, icon: Ico.agent(26, 'var(--c-dark-2)') },
    { label: 'Active', value: d.activeAgents, icon: Ico.active(26, '#2E7D32') },
    { label: 'Knowledge', value: d.knowledgeSources, icon: Ico.book(26, 'var(--c-accent)') },
    { label: 'Chats', value: d.totalChats, icon: Ico.chat(26, 'var(--c-dark-2)') },
    { label: 'Messages', value: d.totalMessages, icon: Ico.bolt(26, 'var(--c-accent)') },
  ]

  return (
    <div
      className="cb-box"
      style={{
        position: 'relative',
        width: '100%',
        boxSizing: 'border-box',
        overflow: 'hidden',
        borderRadius: 6,
        padding: '28px 32px',
        backgroundImage: 'linear-gradient(120deg, var(--c-dark) 0%, var(--c-dark-2) 45%, var(--c-banner-1) 70%, var(--c-banner-2) 100%)',
        color: '#FFFFFF',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 28,
        flexWrap: 'wrap',
      }}
    >
      <style>{css}</style>

      {/* Floating circles and rising sparks */}
      <span aria-hidden="true" className="cb-float" style={{ position: 'absolute', right: -60, top: -80, width: 240, height: 240, borderRadius: '50%', backgroundColor: 'rgba(var(--c-accent-soft-rgb), 0.18)' }} />
      <span aria-hidden="true" className="cb-float" style={{ ...delay(-3), position: 'absolute', right: 220, bottom: -90, width: 160, height: 160, borderRadius: '50%', backgroundColor: 'rgba(var(--c-main-rgb), 0.18)' }} />
      {[8, 22, 38, 55, 71, 86].map((left, i) => (
        <span key={left} aria-hidden="true" className="cb-spark" style={{ ...delay(i * 0.55), left: `${left}%`, bottom: 10 }} />
      ))}

      {/* Text */}
      <div style={{ position: 'relative', flex: '1 1 360px', display: 'flex', flexDirection: 'column', gap: 10 }}>
        <span className="cb-rise" style={{ ...delay(0), alignSelf: 'flex-start', display: 'inline-flex', alignItems: 'center', gap: 6, padding: '4px 12px', borderRadius: 999, fontSize: 12, fontWeight: 600, backgroundColor: 'rgba(255,255,255,.14)', border: '1px solid rgba(255,255,255,.25)' }}>
          <span style={{ color: 'var(--c-accent-2)', display: 'flex' }}>{greetIcon(now, 14)}</span>
          {fmtDate(now)} · {fmtTime(now)}
        </span>

        <h2 className="cb-rise" style={{ ...delay(0.05), margin: 0, fontSize: 26, fontWeight: 800, lineHeight: 1.3, textTransform: 'capitalize', display: 'flex', alignItems: 'center', gap: 12 }}>
          {greeting}, {d.userName}
        </h2>
        <span className="cb-underline" aria-hidden="true" />

        <div className="cb-rise" style={{ ...delay(0.15), fontSize: 16, fontWeight: 600, display: 'flex', alignItems: 'center', gap: 8, minHeight: 34, flexWrap: 'wrap' }}>
          <span style={{ color: 'rgba(255,255,255,.85)' }}>You have</span>
          <TypingStat items={typing} />
        </div>

        <p className="cb-rise" style={{ ...delay(0.3), margin: 0, fontSize: 13, lineHeight: 1.6, color: 'rgba(255,255,255,.78)', maxWidth: 560 }}>
          Here's your Command Center: every agent, chat and knowledge source in one place, updated live.
        </p>
        <div className="cb-rise" style={{ ...delay(0.4), marginTop: 4 }}>
          <QuickActions dark />
        </div>
      </div>

      {/* Stat tiles */}
      <div style={{ position: 'relative', display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
        <span className="cb-tile-wrap" style={{ ...delay(0.45) }}>
          <span className="cb-float" style={{ width: 64, height: 64, borderRadius: 18, background: 'linear-gradient(135deg, var(--c-accent), var(--c-main))', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 10px 26px rgba(var(--c-accent-soft-rgb),.4)' }}>
            <AiIcon size={38} />
          </span>
        </span>
        {tiles.map((t, i) => (
          <div key={t.label} className="cb-tile-wrap" style={delay(0.5 + i * 0.08)}>
            <div className="cb-tile" style={{ animationDelay: `${1 + i}s`, width: 96, height: 100, boxSizing: 'border-box', padding: '12px 8px 10px', borderRadius: 6, backgroundColor: '#FFFFFF', boxShadow: '0 6px 16px rgba(0,0,0,.25)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'space-between', textAlign: 'center' }}>
              {t.icon}
              <span style={{ fontSize: 22, fontWeight: 800, color: 'var(--c-dark)', lineHeight: 1 }}>
                <AnimatedNumber value={t.value} duration={1500} />
              </span>
              <span style={{ fontSize: 11, fontWeight: 600, color: 'var(--c-dark)' }}>{t.label}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

export default CommandBanner

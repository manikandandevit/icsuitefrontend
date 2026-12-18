import { useEffect, useState, type CSSProperties, type ReactNode } from 'react'
import AiIcon from '../IntelligentHub/AiIcon'
import { AnimatedNumber, Sparkline } from './charts'
import { Ico, QuickActions, Trend, fmtDate, fmtTime, greetIcon, summarySentence, type DesignProps } from './parts'

export const bannerCss = `
@keyframes bn-gradient { 0% { background-position: 0% 50%; } 50% { background-position: 100% 50%; } 100% { background-position: 0% 50%; } }
@keyframes bn-shine { 0% { transform: translateX(-120%) skewX(-20deg); } 60%, 100% { transform: translateX(260%) skewX(-20deg); } }
@keyframes bn-orb { 0%, 100% { transform: translate(0, 0) scale(1); } 33% { transform: translate(30px, -20px) scale(1.08); } 66% { transform: translate(-20px, 15px) scale(.95); } }
@keyframes bn-word { from { opacity: 0; transform: translateY(18px); filter: blur(6px); } to { opacity: 1; transform: none; filter: none; } }
@keyframes bn-orbit { to { transform: rotate(360deg); } }
@keyframes bn-counter { to { transform: rotate(-360deg); } }
@keyframes bn-wave { from { transform: translateX(0); } to { transform: translateX(-50%); } }
@keyframes bn-marquee { from { transform: translateX(0); } to { transform: translateX(-50%); } }
@keyframes bn-slide-in { from { opacity: 0; transform: translateX(40px); } to { opacity: 1; transform: none; } }
@keyframes bn-progress { from { transform: scaleX(0); } to { transform: scaleX(1); } }
@keyframes bn-ping { 0% { transform: scale(1); opacity: .7; } 100% { transform: scale(2.4); opacity: 0; } }
@keyframes bn-twinkle { 0%, 100% { opacity: .15; } 50% { opacity: .9; } }
.bn-gradient { background-size: 220% 220%; animation: bn-gradient 14s ease infinite; }
.bn-shine::after { content: ''; position: absolute; top: 0; bottom: 0; width: 35%; background: linear-gradient(90deg, transparent, rgba(255,255,255,.12), transparent); animation: bn-shine 6s ease-in-out infinite; pointer-events: none; }
.bn-orb { animation: bn-orb 12s ease-in-out infinite; }
.bn-word { display: inline-block; opacity: 0; animation: bn-word .7s cubic-bezier(.2,.7,.2,1) forwards; white-space: pre; }
.bn-orbit { animation: bn-orbit 22s linear infinite; }
.bn-counter { animation: bn-counter 22s linear infinite; }
.bn-wave { animation: bn-wave 12s linear infinite; }
.bn-marquee { animation: bn-marquee 26s linear infinite; }
.bn-marquee-wrap:hover .bn-marquee { animation-play-state: paused; }
.bn-slide-in { animation: bn-slide-in .6s cubic-bezier(.2,.7,.2,1); }
.bn-progress { transform-origin: left; animation: bn-progress linear forwards; }
.bn-ping { animation: bn-ping 1.8s cubic-bezier(0,0,.2,1) infinite; }
.bn-twinkle { animation: bn-twinkle 3s ease-in-out infinite; }
@media (prefers-reduced-motion: reduce) {
  .bn-gradient, .bn-shine::after, .bn-orb, .bn-word, .bn-orbit, .bn-counter, .bn-wave, .bn-marquee, .bn-slide-in, .bn-progress, .bn-ping, .bn-twinkle { animation: none; opacity: 1; }
}
`

const AMBER = 'var(--c-accent-2)'
const DIM = 'rgba(255,255,255,.72)'
const heroBg = 'linear-gradient(120deg, var(--c-dark) 0%, var(--c-dark-2) 35%, var(--c-banner-1) 55%, var(--c-banner-2) 80%, var(--c-dark) 100%)'

// Greeting text that appears word by word
function WordReveal({ text, delay = 0, step = 0.08 }: { text: string; delay?: number; step?: number }) {
  return (
    <>
      {text.split(' ').map((w, i, a) => (
        <span key={i} className="bn-word" style={{ animationDelay: `${delay + i * step}s` }}>
          {w}
          {i < a.length - 1 ? ' ' : ''}
        </span>
      ))}
    </>
  )
}

function Orbs() {
  return (
    <>
      <span className="bn-orb" aria-hidden="true" style={{ position: 'absolute', right: -70, top: -100, width: 280, height: 280, borderRadius: '50%', background: 'radial-gradient(circle, rgba(var(--c-accent-soft-rgb),.35), rgba(var(--c-accent-soft-rgb),0) 70%)' }} />
      <span className="bn-orb" aria-hidden="true" style={{ animationDelay: '-4s', position: 'absolute', left: '40%', bottom: -140, width: 260, height: 260, borderRadius: '50%', background: 'radial-gradient(circle, rgba(var(--c-main-rgb),.35), rgba(var(--c-main-rgb),0) 70%)' }} />
      <span className="bn-orb" aria-hidden="true" style={{ animationDelay: '-8s', position: 'absolute', left: -80, top: -60, width: 200, height: 200, borderRadius: '50%', background: 'radial-gradient(circle, rgba(var(--c-accent-glow-rgb),.18), rgba(var(--c-accent-glow-rgb),0) 70%)' }} />
    </>
  )
}

function Stars({ count = 18 }: { count?: number }) {
  return (
    <>
      {Array.from({ length: count }, (_, i) => (
        <span
          key={i}
          aria-hidden="true"
          className="bn-twinkle"
          style={{ position: 'absolute', left: `${(i * 53) % 100}%`, top: `${(i * 37) % 100}%`, width: i % 3 ? 2 : 3, height: i % 3 ? 2 : 3, borderRadius: '50%', backgroundColor: '#FFE0B2', animationDelay: `${(i % 6) * 0.5}s` }}
        />
      ))}
    </>
  )
}

const frame = (children: ReactNode, extra: CSSProperties = {}) => (
  <div className="cc-rise bn-gradient bn-shine" style={{ position: 'relative', overflow: 'hidden', borderRadius: 18, backgroundImage: heroBg, color: '#FFFFFF', ...extra }}>
    {children}
  </div>
)

export const kpisOf = (d: DesignProps['d']) => [
  { label: 'Total Agents', value: d.totalAgents, icon: Ico.agent(18), sub: `${d.activeAgents} active` },
  { label: 'Knowledge Sources', value: d.knowledgeSources, icon: Ico.book(18), sub: `${d.connectedConnectors.length} connectors` },
  { label: 'Chats', value: d.totalChats, icon: Ico.chat(18), sub: `${d.totalMessages} messages` },
  { label: 'Messages (7 days)', value: d.last7, icon: Ico.bolt(18), sub: 'vs last week', trend: d.messageTrend },
]

// ---------- Banner 1: Aurora hero (the original, with more motion) ----------
export function BannerAurora({ d, now, greeting }: DesignProps) {
  const spark = d.messagesByDay.map((x) => x.value)
  return frame(
    <>
      <Orbs />
      <Stars count={14} />
      <div style={{ position: 'relative', padding: '28px 32px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 20, flexWrap: 'wrap', alignItems: 'flex-start' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontSize: 13, color: AMBER, fontWeight: 600 }}>
              <span className="cc-float" style={{ display: 'flex' }}>{greetIcon(now, 18)}</span> {fmtDate(now)} · {fmtTime(now)}
            </span>
            <h1 style={{ margin: 0, fontSize: 32, fontWeight: 800, textTransform: 'capitalize' }}>
              <WordReveal text={`${greeting}, ${d.userName}`} />
            </h1>
            <p className="cc-rise" style={{ animationDelay: '.5s', margin: 0, fontSize: 14, color: DIM, maxWidth: 560 }}>
              {summarySentence(d)}
            </p>
          </div>
          <div className="cc-rise" style={{ animationDelay: '.4s' }}>
            <QuickActions dark />
          </div>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 14, marginTop: 24 }}>
          {kpisOf(d).map((k, i) => (
            <div key={k.label} className="cc-rise cc-card" style={{ animationDelay: `${0.5 + i * 0.1}s`, padding: 16, borderRadius: 12, backgroundColor: 'rgba(255,255,255,.08)', border: '1px solid rgba(255,255,255,.14)', backdropFilter: 'blur(6px)', display: 'flex', flexDirection: 'column', gap: 6 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span style={{ fontSize: 12, color: DIM, fontWeight: 600 }}>{k.label}</span>
                <span style={{ position: 'relative', color: AMBER, display: 'flex' }}>
                  {i === 0 && <span className="bn-ping" style={{ position: 'absolute', inset: -2, borderRadius: '50%', border: `1px solid ${AMBER}` }} />}
                  {k.icon}
                </span>
              </div>
              <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: 8 }}>
                <span style={{ fontSize: 30, fontWeight: 800, lineHeight: 1 }}>
                  <AnimatedNumber value={k.value} duration={1600} />
                </span>
                {i === 3 && <Sparkline values={spark} color={AMBER} width={90} height={30} />}
              </div>
              <span style={{ fontSize: 12, color: 'rgba(255,255,255,.6)', display: 'flex', alignItems: 'center', gap: 6 }}>
                {k.trend !== undefined && <Trend value={k.trend} light />}
                {k.sub}
              </span>
            </div>
          ))}
        </div>
      </div>
    </>,
  )
}

// ---------- Banner 2: Ad carousel with auto-rotating slides ----------
const SLIDE_MS = 6000

export function BannerCarousel({ d, now, greeting }: DesignProps) {
  const [i, setI] = useState(0)
  const [paused, setPaused] = useState(false)

  const slides: { tag: string; title: ReactNode; text: string; cta?: { label: string; href: string }; side: ReactNode }[] = [
    {
      tag: `${fmtDate(now)} · ${fmtTime(now)}`,
      title: `${greeting}, ${d.userName}`,
      text: summarySentence(d),
      cta: { label: 'Open Intelligent Hub', href: '/intelligent-hub' },
      side: (
        <div style={{ position: 'relative', width: 150, height: 150, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <span className="bn-ping" style={{ position: 'absolute', width: 90, height: 90, borderRadius: '50%', border: `2px solid ${AMBER}` }} />
          <span style={{ width: 96, height: 96, borderRadius: 28, background: 'linear-gradient(135deg, var(--c-accent), var(--c-main))', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 16px 40px rgba(0,0,0,.35)' }}>
            <AiIcon size={56} />
          </span>
        </div>
      ),
    },
    {
      tag: 'Your agents',
      title: (
        <>
          <AnimatedNumber value={d.activeAgents} /> of <AnimatedNumber value={d.totalAgents} /> agents are active
        </>
      ),
      text: d.totalAgents ? `Your agents have handled ${d.totalChats} chat${d.totalChats === 1 ? '' : 's'} and ${d.totalMessages} message${d.totalMessages === 1 ? '' : 's'} so far.` : 'Build your first agent from your connectors, documents and custom APIs.',
      cta: { label: 'Create Agent', href: '/intelligent-hub/create' },
      side: <div style={{ fontSize: 96, fontWeight: 900, lineHeight: 1, color: AMBER, textShadow: '0 10px 30px rgba(0,0,0,.35)' }}><AnimatedNumber value={d.totalAgents} /></div>,
    },
    {
      tag: 'Knowledge base',
      title: (
        <>
          <AnimatedNumber value={d.knowledgeSources} /> knowledge sources connected
        </>
      ),
      text: `${d.connectedConnectors.length} connector${d.connectedConnectors.length === 1 ? '' : 's'}, ${d.documents.length} document${d.documents.length === 1 ? '' : 's'} and ${d.customApis.length} custom API${d.customApis.length === 1 ? '' : 's'} ready for your agents.`,
      cta: { label: 'Add Knowledge', href: '/knowledge-source' },
      side: (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 56px)', gap: 10 }}>
          {[Ico.plug(24), Ico.doc(24), Ico.api(24)].map((ic, k) => (
            <span key={k} className="cc-float" style={{ animationDelay: `${-k * 1.5}s`, width: 56, height: 56, borderRadius: 14, backgroundColor: '#FFFFFF', color: 'var(--c-dark-2)', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 10px 24px rgba(0,0,0,.3)' }}>
              {ic}
            </span>
          ))}
        </div>
      ),
    },
    {
      tag: 'This week',
      title: (
        <>
          <AnimatedNumber value={d.last7} /> messages in 7 days
        </>
      ),
      text: d.messageTrend >= 0 ? `That's ${d.messageTrend}% more than the week before. Keep it going.` : `That's ${Math.abs(d.messageTrend)}% less than the week before.`,
      side: <Sparkline values={d.messagesByDay.map((x) => x.value)} width={220} height={90} color={AMBER} />,
    },
  ]

  useEffect(() => {
    if (paused) return
    const t = setTimeout(() => setI((x) => (x + 1) % slides.length), SLIDE_MS)
    return () => clearTimeout(t)
  }, [i, paused, slides.length])

  const s = slides[i]
  return frame(
    <div onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
      <Orbs />
      <div key={i} className="bn-slide-in" style={{ position: 'relative', minHeight: 220, padding: '30px 36px 44px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 30, flexWrap: 'wrap' }}>
        <div style={{ flex: '1 1 380px', display: 'flex', flexDirection: 'column', gap: 10 }}>
          <span style={{ alignSelf: 'flex-start', padding: '4px 12px', borderRadius: 999, fontSize: 12, fontWeight: 700, color: 'var(--c-dark)', backgroundColor: AMBER }}>{s.tag}</span>
          <h1 style={{ margin: 0, fontSize: 32, fontWeight: 800, lineHeight: 1.2, textTransform: i === 0 ? 'capitalize' : 'none' }}>{s.title}</h1>
          <p style={{ margin: 0, fontSize: 15, color: DIM, maxWidth: 560, lineHeight: 1.6 }}>{s.text}</p>
          {s.cta && (
            <a href={s.cta.href} className="cc-card" style={{ alignSelf: 'flex-start', marginTop: 6, display: 'inline-flex', alignItems: 'center', gap: 8, height: 40, padding: '0 18px', borderRadius: 10, backgroundColor: 'var(--c-accent)', color: '#FFFFFF', fontSize: 14, fontWeight: 700, textDecoration: 'none', boxShadow: '0 8px 20px rgba(var(--c-accent-soft-rgb),.35)' }}>
              {s.cta.label} {Ico.arrow(15)}
            </a>
          )}
        </div>
        <div style={{ flexShrink: 0 }}>{s.side}</div>
      </div>
      {/* Dots with progress */}
      <div style={{ position: 'absolute', left: 36, bottom: 18, display: 'flex', gap: 8 }}>
        {slides.map((_, k) => (
          <button key={k} type="button" aria-label={`Slide ${k + 1}`} onClick={() => setI(k)} style={{ position: 'relative', width: k === i ? 42 : 10, height: 6, padding: 0, border: 'none', borderRadius: 3, cursor: 'pointer', overflow: 'hidden', backgroundColor: 'rgba(255,255,255,.3)', transition: 'width .3s' }}>
            {k === i && <span key={`${i}-${paused}`} className="bn-progress" style={{ position: 'absolute', inset: 0, backgroundColor: AMBER, animationDuration: `${SLIDE_MS}ms`, animationPlayState: paused ? 'paused' : 'running' }} />}
          </button>
        ))}
      </div>
      <div style={{ position: 'absolute', right: 20, bottom: 12, display: 'flex', gap: 6 }}>
        {[-1, 1].map((dir) => (
          <button key={dir} type="button" aria-label={dir < 0 ? 'Previous' : 'Next'} onClick={() => setI((x) => (x + dir + slides.length) % slides.length)} style={{ width: 30, height: 30, borderRadius: '50%', border: '1px solid rgba(255,255,255,.3)', backgroundColor: 'rgba(255,255,255,.08)', color: '#FFFFFF', cursor: 'pointer', fontSize: 16, lineHeight: 1 }}>
            {dir < 0 ? '‹' : '›'}
          </button>
        ))}
      </div>
    </div>,
  )
}

// ---------- Banner 3: Orbit. AI core with agents, sources and chats circling it ----------
export function BannerOrbit({ d, now, greeting }: DesignProps) {
  const ring = [
    { icon: Ico.agent(18), label: `${d.totalAgents} agents` },
    { icon: Ico.book(18), label: `${d.knowledgeSources} sources` },
    { icon: Ico.chat(18), label: `${d.totalChats} chats` },
    { icon: Ico.doc(18), label: `${d.documents.length} docs` },
    { icon: Ico.api(18), label: `${d.customApis.length} APIs` },
    { icon: Ico.bolt(18), label: `${d.last7} msgs/wk` },
  ]
  const R = 120
  return frame(
    <>
      <Stars count={22} />
      <div style={{ position: 'relative', padding: '30px 36px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 30, flexWrap: 'wrap' }}>
        <div style={{ flex: '1 1 380px', display: 'flex', flexDirection: 'column', gap: 10 }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontSize: 13, color: AMBER, fontWeight: 600 }}>
            <span style={{ position: 'relative', width: 8, height: 8 }}>
              <span className="bn-ping" style={{ position: 'absolute', inset: 0, borderRadius: '50%', backgroundColor: '#66BB6A' }} />
              <span style={{ position: 'absolute', inset: 0, borderRadius: '50%', backgroundColor: '#66BB6A' }} />
            </span>
            All systems running · {fmtTime(now)}
          </span>
          <h1 style={{ margin: 0, fontSize: 34, fontWeight: 800, lineHeight: 1.2, textTransform: 'capitalize' }}>
            <WordReveal text={`${greeting},`} />
            <br />
            <span style={{ color: AMBER }}>
              <WordReveal text={d.userName} delay={0.3} />
            </span>
          </h1>
          <p className="cc-rise" style={{ animationDelay: '.5s', margin: 0, fontSize: 14, color: DIM, maxWidth: 520, lineHeight: 1.6 }}>
            {summarySentence(d)}
          </p>
          <div className="cc-rise" style={{ animationDelay: '.65s', marginTop: 6 }}>
            <QuickActions dark />
          </div>
        </div>
        <div style={{ position: 'relative', width: R * 2 + 80, height: R * 2 + 40, flexShrink: 0 }}>
          <span aria-hidden="true" style={{ position: 'absolute', left: '50%', top: '50%', width: R * 2, height: R * 2, transform: 'translate(-50%, -50%)', borderRadius: '50%', border: '1px dashed rgba(var(--c-accent-glow-rgb),.35)' }} />
          <span aria-hidden="true" style={{ position: 'absolute', left: '50%', top: '50%', width: R * 1.2, height: R * 1.2, transform: 'translate(-50%, -50%)', borderRadius: '50%', border: '1px solid rgba(255,255,255,.08)' }} />
          {/* core */}
          <span style={{ position: 'absolute', left: '50%', top: '50%', transform: 'translate(-50%, -50%)', width: 84, height: 84, borderRadius: 26, background: 'linear-gradient(135deg, var(--c-accent), var(--c-main))', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 0 40px rgba(var(--c-accent-soft-rgb),.55)' }}>
            <span className="bn-ping" style={{ position: 'absolute', inset: 0, borderRadius: 26, border: `2px solid ${AMBER}` }} />
            <AiIcon size={48} />
          </span>
          {/* orbiting chips */}
          <div className="bn-orbit" style={{ position: 'absolute', left: '50%', top: '50%', width: 0, height: 0 }}>
            {ring.map((r, k) => {
              const a = (k / ring.length) * Math.PI * 2
              return (
                <div key={k} style={{ position: 'absolute', left: Math.cos(a) * R, top: Math.sin(a) * R, transform: 'translate(-50%, -50%)' }}>
                  <div className="bn-counter" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '6px 10px', borderRadius: 999, whiteSpace: 'nowrap', backgroundColor: '#FFFFFF', color: 'var(--c-dark)', fontSize: 12, fontWeight: 700, boxShadow: '0 8px 20px rgba(0,0,0,.3)' }}>
                    <span style={{ color: 'var(--c-accent)', display: 'flex' }}>{r.icon}</span>
                    {r.label}
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </div>
    </>,
  )
}

// ---------- Banner 4: Waves. Flowing waves with a live stats ticker ----------
export function BannerWaves({ d, now, greeting }: DesignProps) {
  const ticker = [
    `${d.totalAgents} agents`,
    `${d.activeAgents} active`,
    `${d.inactiveAgents} inactive`,
    `${d.knowledgeSources} knowledge sources`,
    `${d.connectedConnectors.length} connectors`,
    `${d.documents.length} documents`,
    `${d.customApis.length} custom APIs`,
    `${d.totalChats} chats`,
    `${d.totalMessages} messages`,
    `${d.last7} messages this week`,
  ]
  const wave = (color: string, y: number, dur: number, opacity: number) => (
    <svg aria-hidden="true" className="bn-wave" viewBox="0 0 1200 120" preserveAspectRatio="none" style={{ position: 'absolute', left: 0, bottom: y, width: '200%', height: 110, opacity, animationDuration: `${dur}s` }}>
      <path d="M0 60 Q 150 0 300 60 T 600 60 T 900 60 T 1200 60 V120 H0 Z" fill={color} />
    </svg>
  )
  return frame(
    <>
      {wave('var(--c-accent)', 36, 14, 0.18)}
      {wave('var(--c-main)', 18, 10, 0.22)}
      {wave('var(--c-accent-2)', 0, 18, 0.14)}
      <div style={{ position: 'relative', padding: '34px 36px 20px', textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
        <span className="cc-float" style={{ color: AMBER, display: 'flex' }}>{greetIcon(now, 30)}</span>
        <h1 style={{ margin: 0, fontSize: 36, fontWeight: 800, textTransform: 'capitalize' }}>
          <WordReveal text={`${greeting}, ${d.userName}`} step={0.1} />
        </h1>
        <p className="cc-rise" style={{ animationDelay: '.5s', margin: 0, fontSize: 15, color: DIM, maxWidth: 620, lineHeight: 1.6 }}>
          {fmtDate(now)} · {summarySentence(d)}
        </p>
        <div className="cc-rise" style={{ animationDelay: '.7s', marginTop: 6 }}>
          <QuickActions dark />
        </div>
      </div>
      {/* ticker */}
      <div className="bn-marquee-wrap" style={{ position: 'relative', overflow: 'hidden', borderTop: '1px solid rgba(255,255,255,.12)', backgroundColor: 'rgba(0,0,0,.18)', padding: '10px 0', maskImage: 'linear-gradient(90deg, transparent, #000 6%, #000 94%, transparent)', WebkitMaskImage: 'linear-gradient(90deg, transparent, #000 6%, #000 94%, transparent)' }}>
        <div className="bn-marquee" style={{ display: 'flex', gap: 34, width: 'max-content' }}>
          {[...ticker, ...ticker].map((t, k) => (
            <span key={k} style={{ display: 'inline-flex', alignItems: 'center', gap: 10, fontSize: 13, fontWeight: 600, color: '#FFFFFF', whiteSpace: 'nowrap' }}>
              <span style={{ width: 6, height: 6, borderRadius: '50%', backgroundColor: AMBER }} />
              {t}
            </span>
          ))}
        </div>
      </div>
    </>,
  )
}

export const BANNERS = [
  { label: 'Banner 1', hint: 'Aurora', Component: BannerAurora, hasKpis: true },
  { label: 'Banner 2', hint: 'Ad carousel', Component: BannerCarousel, hasKpis: false },
  { label: 'Banner 3', hint: 'Orbit', Component: BannerOrbit, hasKpis: false },
  { label: 'Banner 4', hint: 'Waves', Component: BannerWaves, hasKpis: false },
]

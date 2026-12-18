import { agentSteps } from './agentSteps'
import TypingAgent from './TypingAgent'

// Same look as the Knowledge Source banner, with extra agent-building motion
const css = `
@keyframes ih-rise { from { opacity: 0; transform: translateY(14px); } to { opacity: 1; transform: none; } }
@keyframes ih-blink { 50% { opacity: 0; } }
@keyframes ih-pop { from { opacity: 0; transform: scale(0.6) rotate(-10deg); } to { opacity: 1; transform: none; } }
@keyframes ih-underline { from { transform: scaleX(0); } to { transform: scaleX(1); } }
@keyframes ih-tile { from { opacity: 0; transform: translateY(18px) scale(0.95); } to { opacity: 1; transform: none; } }
@keyframes ih-eye { 0%, 92%, 100% { transform: scaleY(1); } 95% { transform: scaleY(0.1); } }
@keyframes ih-flow { to { stroke-dashoffset: -24; } }
@keyframes ih-glow { 0%, 100% { box-shadow: 0 6px 16px rgba(0,0,0,.25), 0 0 0 0 rgba(var(--c-accent-soft-rgb),0); }
  50% { box-shadow: 0 6px 16px rgba(0,0,0,.25), 0 0 0 4px rgba(var(--c-accent-soft-rgb),.55); } }
@keyframes ih-float { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-10px); } }
@keyframes ih-spark { 0% { opacity: 0; transform: translateY(0) scale(.6); } 30% { opacity: 1; } 100% { opacity: 0; transform: translateY(-60px) scale(1); } }

.ih-rise { opacity: 0; animation: ih-rise 0.6s cubic-bezier(.2,.7,.2,1) forwards; }
.ih-caret { margin-left: 2px; color: var(--c-accent-2); animation: ih-blink 1s step-end infinite; }
.ih-pop { animation: ih-pop 0.35s ease-out; }
.ih-eye { transform-box: fill-box; transform-origin: center; animation: ih-eye 3.5s infinite; }
.ih-underline {
  display: block; height: 3px; width: 64px; border-radius: 2px; background: var(--c-accent);
  transform-origin: left; transform: scaleX(0); animation: ih-underline 0.6s ease-out 0.7s forwards;
}
.ih-tile-wrap { opacity: 0; animation: ih-tile 0.5s cubic-bezier(.2,.7,.2,1) forwards; }
.ih-tile { transition: transform .2s; animation: ih-glow 5s ease-in-out infinite; }
.ih-tile:hover { transform: translateY(-4px); }
.ih-flow { stroke-dasharray: 6 6; animation: ih-flow 0.8s linear infinite; }
.ih-float { animation: ih-float 6s ease-in-out infinite; }
.ih-spark { position: absolute; width: 6px; height: 6px; border-radius: 50%; background: var(--c-accent-2); opacity: 0;
  animation: ih-spark 3.2s ease-out infinite; }

@media (prefers-reduced-motion: reduce) {
  .ih-rise, .ih-tile-wrap, .ih-underline { animation: none; opacity: 1; transform: none; }
  .ih-caret, .ih-pop, .ih-eye, .ih-tile, .ih-flow, .ih-float, .ih-spark { animation: none; }
}
`

const delay = (s: number) => ({ animationDelay: `${s}s` })

const TILE_W = 104
const GAP = 12

type Props = {
  /** Optional small status pill shown above the title, e.g. "0 Agents" */
  status?: string
}

// Dark brown hero: animated text on the left, agent building blocks lighting up one by one on the right
function AgentBanner({ status }: Props) {
  const stepCount = agentSteps.length
  const rowWidth = stepCount * TILE_W + (stepCount - 1) * GAP

  return (
    <div
      style={{
        position: 'relative',
        width: '100%',
        boxSizing: 'border-box',
        overflow: 'hidden',
        borderRadius: 6,
        padding: '28px 32px',
        backgroundImage: 'linear-gradient(120deg, var(--c-dark) 0%, var(--c-dark-2) 60%, var(--c-banner-1) 100%)',
        color: '#FFFFFF',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 28,
        flexWrap: 'wrap',
      }}
    >
      <style>{css}</style>

      {/* Soft floating circles */}
      <span
        aria-hidden="true"
        className="ih-float"
        style={{ position: 'absolute', right: -60, top: -80, width: 240, height: 240, borderRadius: '50%', backgroundColor: 'rgba(var(--c-accent-soft-rgb), 0.18)' }}
      />
      <span
        aria-hidden="true"
        className="ih-float"
        style={{ ...delay(-3), position: 'absolute', right: 180, bottom: -90, width: 160, height: 160, borderRadius: '50%', backgroundColor: 'rgba(var(--c-main-rgb), 0.18)' }}
      />

      {/* Rising sparks */}
      {[8, 22, 38, 55, 71, 86].map((left, i) => (
        <span key={left} aria-hidden="true" className="ih-spark" style={{ ...delay(i * 0.55), left: `${left}%`, bottom: 10 }} />
      ))}

      {/* Text */}
      <div style={{ position: 'relative', flex: '1 1 340px', display: 'flex', flexDirection: 'column', gap: 10 }}>
        {status && (
          <span
            className="ih-rise"
            style={{
              ...delay(0),
              alignSelf: 'flex-start',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '4px 12px',
              borderRadius: 999,
              fontSize: 12,
              fontWeight: 600,
              color: '#FFFFFF',
              backgroundColor: 'rgba(255, 255, 255, 0.14)',
              border: '1px solid rgba(255, 255, 255, 0.25)',
            }}
          >
            <span style={{ width: 7, height: 7, borderRadius: '50%', backgroundColor: '#66BB6A' }} />
            {status}
          </span>
        )}

        <h2 className="ih-rise" style={{ ...delay(0), margin: 0, fontSize: 22, fontWeight: 700, lineHeight: 1.3 }}>
          Create agents from your knowledge sources
        </h2>
        <span className="ih-underline" aria-hidden="true" />

        <div
          className="ih-rise"
          style={{ ...delay(0.15), fontSize: 16, fontWeight: 600, display: 'flex', alignItems: 'center', gap: 8, minHeight: 34 }}
        >
          <span style={{ color: 'rgba(255, 255, 255, 0.85)' }}>Build agents using</span>
          <TypingAgent />
        </div>

        <p
          className="ih-rise"
          style={{ ...delay(0.3), margin: 0, fontSize: 13, lineHeight: 1.6, color: 'rgba(255, 255, 255, 0.78)', maxWidth: 560 }}
        >
          Pick the connectors, internal documents and custom APIs you added in Knowledge Source, and combine them into
          an agent that answers from your own data.
        </p>
      </div>

      {/* Agent building block tiles, joined by a flowing line */}
      <div style={{ position: 'relative', maxWidth: '100%' }}>
        <svg
          aria-hidden="true"
          width={rowWidth}
          height={4}
          style={{ position: 'absolute', left: 0, top: 46, maxWidth: '100%' }}
        >
          <line x1={TILE_W / 2} y1={2} x2={rowWidth - TILE_W / 2} y2={2} stroke="var(--c-accent-2)" strokeWidth={2} className="ih-flow" />
        </svg>
        <div style={{ position: 'relative', display: 'flex', gap: GAP, flexWrap: 'wrap' }}>
          {agentSteps.map((s, i) => (
            <div key={s.label} className="ih-tile-wrap" style={delay(0.5 + i * 0.08)}>
              <div
                className="ih-tile"
                style={{
                  // Each tile glows in turn, like the agent being assembled step by step
                  animationDelay: `${1 + i}s`,
                  position: 'relative',
                  width: TILE_W,
                  height: 96,
                  boxSizing: 'border-box',
                  padding: '14px 8px 10px',
                  borderRadius: 6,
                  backgroundColor: '#FFFFFF',
                  boxShadow: '0 6px 16px rgba(0, 0, 0, 0.25)',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  textAlign: 'center',
                }}
              >
                <span
                  style={{
                    position: 'absolute',
                    top: 6,
                    left: 6,
                    width: 16,
                    height: 16,
                    borderRadius: '50%',
                    backgroundColor: 'var(--c-accent)',
                    color: '#FFFFFF',
                    fontSize: 10,
                    fontWeight: 700,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  {i + 1}
                </span>
                <div style={{ height: 36, display: 'flex', alignItems: 'center' }}>{s.icon(32)}</div>
                <span style={{ fontSize: 11, fontWeight: 600, color: 'var(--c-dark)', lineHeight: 1.25 }}>{s.label}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

export default AgentBanner

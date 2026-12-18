import { sources } from './sources'
import TypingSource from './TypingSource'

// Animations for the banner text (kept here so the banner is self-contained)
const css = `
@keyframes ks-rise { from { opacity: 0; transform: translateY(14px); } to { opacity: 1; transform: none; } }
@keyframes ks-blink { 50% { opacity: 0; } }
@keyframes ks-pop { from { opacity: 0; transform: scale(0.6) rotate(-10deg); } to { opacity: 1; transform: none; } }
@keyframes ks-underline { from { transform: scaleX(0); } to { transform: scaleX(1); } }
@keyframes ks-tile { from { opacity: 0; transform: translateY(18px) scale(0.95); } to { opacity: 1; transform: none; } }

.ks-rise { opacity: 0; animation: ks-rise 0.6s cubic-bezier(.2,.7,.2,1) forwards; }
.ks-caret { margin-left: 2px; color: var(--c-accent-2); animation: ks-blink 1s step-end infinite; }
.ks-pop { animation: ks-pop 0.35s ease-out; }
.ks-underline {
  display: block; height: 3px; width: 64px; border-radius: 2px; background: var(--c-accent);
  transform-origin: left; transform: scaleX(0); animation: ks-underline 0.6s ease-out 0.7s forwards;
}
.ks-tile { opacity: 0; animation: ks-tile 0.5s cubic-bezier(.2,.7,.2,1) forwards; transition: transform .2s, box-shadow .2s; }
.ks-tile:hover { transform: translateY(-4px); box-shadow: 0 12px 22px rgba(0,0,0,.35) !important; }

@media (prefers-reduced-motion: reduce) {
  .ks-rise, .ks-tile, .ks-underline { animation: none; opacity: 1; transform: none; }
  .ks-caret, .ks-pop { animation: none; }
}
`

const delay = (s: number) => ({ animationDelay: `${s}s` })

type Props = {
  /** Optional small status pill shown above the title, e.g. "2 / 3 Connected" */
  status?: string
}

// Option 1: dark brown hero with white logo tiles and an animated text side
function BannerOption1({ status }: Props) {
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

      {/* Soft decorative circles */}
      <span
        aria-hidden="true"
        style={{
          position: 'absolute',
          right: -60,
          top: -80,
          width: 240,
          height: 240,
          borderRadius: '50%',
          backgroundColor: 'rgba(var(--c-accent-soft-rgb), 0.18)',
        }}
      />
      <span
        aria-hidden="true"
        style={{
          position: 'absolute',
          right: 180,
          bottom: -90,
          width: 160,
          height: 160,
          borderRadius: '50%',
          backgroundColor: 'rgba(var(--c-main-rgb), 0.18)',
        }}
      />

      {/* Text */}
      <div style={{ position: 'relative', flex: '1 1 340px', display: 'flex', flexDirection: 'column', gap: 10 }}>
        {status && (
          <span
            className="ks-rise"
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

        <h2 className="ks-rise" style={{ ...delay(0), margin: 0, fontSize: 22, fontWeight: 700, lineHeight: 1.3 }}>
          Connect multiple knowledge sources in one place
        </h2>
        <span className="ks-underline" aria-hidden="true" />

        <div
          className="ks-rise"
          style={{ ...delay(0.15), fontSize: 16, fontWeight: 600, display: 'flex', alignItems: 'center', gap: 8, minHeight: 34 }}
        >
          <span style={{ color: 'rgba(255, 255, 255, 0.85)' }}>Connect</span>
          <TypingSource />
        </div>

        <p
          className="ks-rise"
          style={{
            ...delay(0.3),
            margin: 0,
            fontSize: 13,
            lineHeight: 1.6,
            color: 'rgba(255, 255, 255, 0.78)',
            maxWidth: 560,
          }}
        >
          Bring your internal documents, Google Drive, Google Slides, the Weather API and your own custom APIs
          together, so everything your team knows is searchable from a single place.
        </p>
      </div>

      {/* Source tiles */}
      <div style={{ position: 'relative', display: 'flex', gap: 12, flexWrap: 'wrap' }}>
        {sources.map((s, i) => (
          <div
            key={s.label}
            className="ks-tile"
            style={{
              ...delay(0.5 + i * 0.08),
              width: 104,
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
            <div style={{ height: 36, display: 'flex', alignItems: 'center' }}>{s.icon(32)}</div>
            <span style={{ fontSize: 11, fontWeight: 600, color: 'var(--c-dark)', lineHeight: 1.25 }}>{s.label}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

export default BannerOption1

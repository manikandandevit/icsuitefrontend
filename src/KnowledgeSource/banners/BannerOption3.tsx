import { BANNER_TEXT, BANNER_TITLE, sources } from './sources'

// Tilt and offset for each floating tile
const float = [
  { rotate: -8, y: 10 },
  { rotate: 6, y: -12 },
  { rotate: -4, y: 6 },
  { rotate: 8, y: -8 },
  { rotate: -6, y: 12 },
]

// Option 3: warm orange-to-brown gradient with floating, tilted logo tiles
function BannerOption3() {
  return (
    <div
      style={{
        width: '100%',
        boxSizing: 'border-box',
        borderRadius: 6,
        overflow: 'hidden',
        padding: '32px 32px',
        backgroundImage: 'linear-gradient(110deg, var(--c-accent) 0%, #C0581A 45%, var(--c-dark) 100%)',
        color: '#FFFFFF',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 28,
        flexWrap: 'wrap',
      }}
    >
      <div style={{ flex: '1 1 320px', display: 'flex', flexDirection: 'column', gap: 10 }}>
        <h2 style={{ margin: 0, fontSize: 24, fontWeight: 800, lineHeight: 1.25 }}>{BANNER_TITLE}</h2>
        <p style={{ margin: 0, fontSize: 13, lineHeight: 1.6, color: 'rgba(255, 255, 255, 0.85)', maxWidth: 520 }}>
          {BANNER_TEXT}
        </p>
      </div>

      <div style={{ display: 'flex', gap: 14, padding: '12px 4px', flexWrap: 'wrap' }}>
        {sources.map((s, i) => (
          <div
            key={s.label}
            title={s.label}
            style={{
              width: 64,
              height: 64,
              borderRadius: 14,
              backgroundColor: '#FFFFFF',
              boxShadow: '0 10px 22px rgba(0, 0, 0, 0.30)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              transform: `translateY(${float[i].y}px) rotate(${float[i].rotate}deg)`,
            }}
          >
            {s.icon(34)}
          </div>
        ))}
      </div>
    </div>
  )
}

export default BannerOption3

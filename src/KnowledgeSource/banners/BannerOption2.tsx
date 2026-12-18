import { BANNER_TEXT, BANNER_TITLE, sources } from './sources'

// Option 2: light cream card with an orange left accent and round logo badges
function BannerOption2() {
  return (
    <div
      style={{
        width: '100%',
        boxSizing: 'border-box',
        borderRadius: 6,
        backgroundColor: 'var(--c-page)',
        border: '1px solid rgba(var(--c-dark-rgb), 0.10)',
        borderLeftWidth: 6,
        borderLeftColor: 'var(--c-accent)',
        padding: '24px 28px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 24,
        flexWrap: 'wrap',
      }}
    >
      <div style={{ flex: '1 1 320px', display: 'flex', flexDirection: 'column', gap: 6 }}>
        <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--c-accent)', letterSpacing: 0.5 }}>KNOWLEDGE SOURCES</span>
        <h2 style={{ margin: 0, fontSize: 20, fontWeight: 700, color: 'var(--c-dark)' }}>{BANNER_TITLE}</h2>
        <p style={{ margin: 0, fontSize: 13, lineHeight: 1.6, color: 'rgba(var(--c-dark-rgb), 0.7)', maxWidth: 560 }}>
          {BANNER_TEXT}
        </p>
      </div>

      <div style={{ display: 'flex', gap: 18, flexWrap: 'wrap' }}>
        {sources.map((s) => (
          <div key={s.label} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, width: 72 }}>
            <div
              style={{
                width: 56,
                height: 56,
                borderRadius: '50%',
                backgroundColor: '#FFFFFF',
                boxShadow: '0 3px 10px rgba(var(--c-dark-rgb), 0.15)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              {s.icon(28)}
            </div>
            <span style={{ fontSize: 11, fontWeight: 600, color: 'var(--c-dark)', textAlign: 'center' }}>{s.short}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

export default BannerOption2

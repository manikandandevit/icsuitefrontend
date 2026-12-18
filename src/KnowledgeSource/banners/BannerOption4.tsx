import { BANNER_TEXT, BANNER_TITLE, sources } from './sources'

// Option 4: minimal split. White text side on the left, brown panel with a logo grid on the right
function BannerOption4() {
  return (
    <div
      style={{
        width: '100%',
        boxSizing: 'border-box',
        borderRadius: 6,
        overflow: 'hidden',
        border: '1px solid rgba(var(--c-dark-rgb), 0.12)',
        display: 'flex',
        flexWrap: 'wrap',
      }}
    >
      <div
        style={{
          flex: '1 1 360px',
          padding: '28px 32px',
          backgroundColor: '#FFFFFF',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          gap: 10,
        }}
      >
        <h2 style={{ margin: 0, fontSize: 20, fontWeight: 700, color: 'var(--c-dark)' }}>{BANNER_TITLE}</h2>
        <p style={{ margin: 0, fontSize: 13, lineHeight: 1.6, color: 'rgba(var(--c-dark-rgb), 0.7)', maxWidth: 520 }}>
          {BANNER_TEXT}
        </p>
        <div style={{ width: 48, height: 3, borderRadius: 2, backgroundColor: 'var(--c-accent)', marginTop: 4 }} />
      </div>

      <div
        style={{
          flex: '1 1 360px',
          padding: '24px 28px',
          backgroundColor: 'var(--c-dark)',
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(140px, 1fr))',
          gap: 10,
          alignContent: 'center',
        }}
      >
        {sources.map((s) => (
          <div
            key={s.label}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              padding: '10px 12px',
              borderRadius: 6,
              backgroundColor: 'rgba(255, 255, 255, 0.08)',
              border: '1px solid rgba(255, 255, 255, 0.12)',
            }}
          >
            <span
              style={{
                width: 34,
                height: 34,
                flexShrink: 0,
                borderRadius: 6,
                backgroundColor: '#FFFFFF',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              {s.icon(22)}
            </span>
            <span style={{ fontSize: 12, fontWeight: 600, color: '#FFFFFF' }}>{s.label}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

export default BannerOption4

import { useState } from 'react'

const NAVY = 'var(--c-dark)'
const MUTED = 'rgba(var(--c-dark-rgb), 0.68)'

// Display only: nothing here is selectable and no payment is connected yet
const PREMIUM_PROVIDERS: { name: string; subtitle: string; accent: string; logo: string; icon: string; models: string[] }[] = [
  {
    name: 'ChatGPT (OpenAI)',
    subtitle: 'Official OpenAI GPT models',
    accent: '#15803D',
    logo: '/openai-icon.png',
    icon: 'M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12ZM9 12h.01M13 12h.01M17 12h.01',
    models: ['GPT-6.3 Astra', 'GPT-6.2 Astra', 'GPT-6.2 Sol', 'GPT-6.1 Terra', 'GPT-6 Luna'],
  },
  {
    name: 'Cursor',
    subtitle: 'Models offered in Cursor',
    accent: '#7C3AED',
    logo: '/cursor-icon.png',
    icon: 'm5 4 14 6-6 2.5L10.500 19 5 4ZM13.500 13.500 19 19',
    models: ['Composer 2.5', 'Grok 4.7', 'Grok 4.6', 'Grok 4.5', 'GPT-5.6 Sol'],
  },
  {
    name: 'OpenRouter',
    subtitle: 'Popular models through one API',
    accent: '#0047FF',
    logo: '/openrouter-icon.png',
    icon: 'M4 12h5l4-6h5M9 12l4 6h5M16 3l3 3-3 3M16 15l3 3-3 3',
    models: ['Claude Opus 5.5', 'DeepSeek V4.1 Flash', 'GLM 5.3 Flash', 'Kimi K3.1 Pro', 'Hy4 Flash'],
  },
]

const css = `
.pm-card { transition: transform .2s, box-shadow .2s; }
.pm-card:hover { transform: translateY(-3px); box-shadow: 0 14px 28px rgba(0, 0, 0, .28); }
@media (prefers-reduced-motion: reduce) { .pm-card { transition: none; } .pm-card:hover { transform: none; } }
`

// Shows the logo file from /public when it is there, otherwise a plain icon
function ProviderIcon({ logo, icon, accent }: { logo: string; icon: string; accent: string }) {
  const [hasLogo, setHasLogo] = useState(true)
  return (
    <span
      style={{
        width: 44,
        height: 44,
        flexShrink: 0,
        borderRadius: 6,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        color: '#FFFFFF',
        backgroundColor: hasLogo ? '#FFFFFF' : accent,
        border: hasLogo ? '1px solid rgba(var(--c-dark-rgb), 0.14)' : 'none',
      }}
    >
      {hasLogo ? (
        <img src={logo} alt="" onError={() => setHasLogo(false)} style={{ width: 28, height: 28, objectFit: 'contain' }} />
      ) : (
        <svg viewBox="0 0 24 24" width={23} height={23} fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d={icon} />
        </svg>
      )}
    </span>
  )
}

function LockIcon({ size = 14 }: { size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="5" y="11" width="14" height="9" rx="2" />
      <path d="M8 11V8a4 4 0 0 1 8 0v3" />
    </svg>
  )
}

// Sits inside the AI Provider card, under the save button
function PremiumModels() {
  return (
    <section aria-labelledby="premium-models-title" style={{ padding: 20, borderRadius: 6, backgroundColor: NAVY, display: 'flex', flexDirection: 'column', gap: 18 }}>
      <style>{css}</style>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h3 id="premium-models-title" style={{ margin: 0, fontSize: 18, fontWeight: 700, color: '#FFFFFF' }}>
            Premium Models
          </h3>
          <p style={{ margin: '4px 0 0', fontSize: 13, color: 'rgba(255, 255, 255, 0.78)' }}>Unlock paid models for all Intelligent Hub agents.</p>
        </div>
        <span
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
            padding: '6px 12px',
            borderRadius: 999,
            fontSize: 12,
            fontWeight: 700,
            color: NAVY,
            backgroundColor: '#FFB27A',
          }}
        >
          <LockIcon size={13} />
          Coming soon
        </span>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))', gap: 14 }}>
        {PREMIUM_PROVIDERS.map((p) => (
          <article key={p.name} className="pm-card" style={{ display: 'flex', flexDirection: 'column', borderRadius: 6, overflow: 'hidden', backgroundColor: '#FFFFFF' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: 16, backgroundColor: `${p.accent}14` }}>
              <ProviderIcon logo={p.logo} icon={p.icon} accent={p.accent} />
              <div style={{ minWidth: 0 }}>
                <h4 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: NAVY }}>{p.name}</h4>
                <p style={{ margin: '2px 0 0', fontSize: 12, color: MUTED }}>{p.subtitle}</p>
              </div>
            </div>

            <ul style={{ margin: 0, padding: '4px 16px', listStyle: 'none' }}>
              {p.models.map((m, i) => (
                <li
                  key={m}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 10,
                    padding: '11px 0',
                    borderTop: i === 0 ? 'none' : '1px solid rgba(var(--c-dark-rgb), 0.09)',
                    fontSize: 13.5,
                    fontWeight: 600,
                    color: NAVY,
                  }}
                >
                  {m}
                  <span style={{ display: 'flex', color: 'rgba(var(--c-dark-rgb), 0.45)' }}>
                    <LockIcon />
                  </span>
                </li>
              ))}
            </ul>

            <div style={{ marginTop: 'auto', padding: '8px 16px 16px' }}>
              <button
                type="button"
                disabled
                aria-label={`Pay now for ${p.name} models (coming soon)`}
                style={{
                  width: '100%',
                  height: 42,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 8,
                  borderRadius: 6,
                  border: `1px solid ${p.accent}40`,
                  backgroundColor: `${p.accent}14`,
                  color: p.accent,
                  fontSize: 14,
                  fontWeight: 700,
                  cursor: 'not-allowed',
                }}
              >
                <LockIcon />
                Pay Now
              </button>
            </div>
          </article>
        ))}
      </div>
    </section>
  )
}

export default PremiumModels

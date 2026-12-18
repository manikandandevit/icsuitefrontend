import { useEffect, useState } from 'react'
import { getBranding } from '../theme/branding'
import { PALETTES, applyPalette, type PaletteId } from '../theme/palettes'
import SaveBar from './SaveBar'
import { useBranding } from './useBranding'

const NAVY = 'var(--c-dark)'
const MUTED = 'rgba(var(--c-dark-rgb), 0.65)'

// Colors of the whole app. They preview at once and are kept for every user after saving.
function PaletteTab() {
  const { saved, saving, save } = useBranding()
  const [palette, setPalette] = useState<PaletteId>(saved.palette)

  useEffect(() => {
    applyPalette(palette)
    // Leaving without saving brings the saved colors back
    return () => applyPalette(getBranding().palette)
  }, [palette])

  return (
    <>
      <section>
        <h2 style={{ margin: 0, fontSize: 18, fontWeight: 700, color: NAVY }}>Color palette</h2>
        <p style={{ margin: '4px 0 16px', fontSize: 13, color: MUTED }}>Click a set to preview it. It changes the login page, navbar, sidebar and every page.</p>
        <div role="radiogroup" aria-label="Color palette" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: 14 }}>
          {PALETTES.map((p) => {
            const active = p.id === palette
            return (
              <button
                key={p.id}
                type="button"
                role="radio"
                aria-checked={active}
                aria-label={p.name}
                onClick={() => setPalette(p.id)}
                style={{ position: 'relative', padding: 8, borderRadius: 8, border: active ? '2px solid var(--c-main)' : '2px solid rgba(var(--c-dark-rgb), 0.12)', backgroundColor: '#FFFFFF', cursor: 'pointer' }}
              >
                <span style={{ display: 'flex', height: 72, borderRadius: 5, overflow: 'hidden', width: '100%' }}>
                  {p.swatches.map((c, i) => (
                    <span key={c} style={{ flex: i === 0 ? 2 : 1, backgroundColor: c }} />
                  ))}
                </span>
                {active && (
                  <span style={{ position: 'absolute', top: -9, right: -9, width: 22, height: 22, borderRadius: '50%', backgroundColor: 'var(--c-main)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <svg viewBox="0 0 24 24" width={13} height={13} fill="none" stroke="#FFFFFF" strokeWidth={3.4} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="m5 12 5 5 9-10" />
                    </svg>
                  </span>
                )}
              </button>
            )
          })}
        </div>
      </section>
      <SaveBar changed={palette !== saved.palette} saving={saving} onCancel={() => setPalette(saved.palette)} onSave={() => save({ palette })} />
    </>
  )
}

export default PaletteTab

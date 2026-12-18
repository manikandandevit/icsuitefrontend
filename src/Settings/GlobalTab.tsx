import { useEffect, useState } from 'react'
import { API_BASE } from '../api/authApi'
import { settingsApi } from '../api/settingsApi'
import { toast } from '../components/Toast'
import { getBranding, setBranding } from '../theme/branding'
import { PALETTES, applyPalette, type PaletteId } from '../theme/palettes'

const NAVY = 'var(--c-dark)'
const MUTED = 'rgba(var(--c-dark-rgb), 0.65)'
const readFile = (file: File) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(new Error('Could not read this file'))
    reader.readAsDataURL(file)
  })

// undefined = not changed, null = back to the default image, text = new image
type ImageChange = string | null | undefined

type LogoFieldProps = {
  title: string
  hint: string
  saved: string | null
  fallback: string
  change: ImageChange
  onChange: (next: ImageChange) => void
}

function LogoField({ title, hint, saved, fallback, change, onChange }: LogoFieldProps) {
  const savedUrl = saved && `${API_BASE}${saved}`
  const shown = change === undefined ? savedUrl || fallback : change || fallback
  const isCustom = change === undefined ? Boolean(saved) : Boolean(change)

  const pick = async (file?: File) => {
    if (!file) return
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) return toast.error('Choose a PNG, JPG or WebP image')
    if (file.size > 1024 * 1024) return toast.error('Logo must be 1 MB or smaller')
    try {
      onChange(await readFile(file))
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not read this file')
    }
  }

  return (
    <div style={{ border: '1px solid rgba(var(--c-dark-rgb), 0.12)', borderRadius: 6, padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div>
        <div style={{ fontSize: 14, fontWeight: 700, color: NAVY }}>{title}</div>
        <div style={{ fontSize: 12, color: MUTED }}>{hint}</div>
      </div>
      <div style={{ height: 96, borderRadius: 6, backgroundColor: 'var(--c-tint-2)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 12 }}>
        <img src={shown} alt={`${title} preview`} style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }} />
      </div>
      <div style={{ display: 'flex', gap: 8 }}>
        <label className="gl-upload" style={{ height: 36, padding: '0 14px', borderRadius: 6, backgroundColor: 'var(--c-main)', color: '#FFFFFF', fontSize: 13, fontWeight: 600, cursor: 'pointer', display: 'inline-flex', alignItems: 'center' }}>
          Upload
          <input
            type="file"
            accept="image/png,image/jpeg,image/webp"
            className="sr-only"
            aria-label={`Upload ${title}`}
            onChange={(e) => {
              void pick(e.target.files?.[0])
              e.target.value = ''
            }}
          />
        </label>
        {isCustom && (
          <button
            type="button"
            onClick={() => onChange(saved ? null : undefined)}
            style={{ height: 36, padding: '0 14px', borderRadius: 6, border: '1px solid rgba(var(--c-dark-rgb), 0.2)', backgroundColor: '#FFFFFF', color: NAVY, fontSize: 13, fontWeight: 600, cursor: 'pointer' }}
          >
            Use default
          </button>
        )}
      </div>
    </div>
  )
}

// Logo and colors for the whole app. Colors preview at once and are kept for everyone after saving.
function GlobalTab() {
  const [saved, setSaved] = useState(getBranding)
  const [palette, setPalette] = useState<PaletteId>(saved.palette)
  const [logo, setLogo] = useState<ImageChange>(undefined)
  const [icon, setIcon] = useState<ImageChange>(undefined)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    applyPalette(palette)
    // Leaving without saving brings the saved colors back
    return () => applyPalette(getBranding().palette)
  }, [palette])

  const changed = palette !== saved.palette || logo !== undefined || icon !== undefined

  const reset = () => {
    setPalette(saved.palette)
    setLogo(undefined)
    setIcon(undefined)
  }

  const save = async () => {
    setSaving(true)
    try {
      const next = await settingsApi.updateBranding({ palette, logo, icon })
      setBranding(next)
      setSaved(next)
      setLogo(undefined)
      setIcon(undefined)
      toast.success('Saved for all users')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save')
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      <style>{`.gl-upload:focus-within { outline: 2px solid var(--c-dark); outline-offset: 2px; }`}</style>
      <section>
        <h2 style={{ margin: 0, fontSize: 18, fontWeight: 700, color: NAVY }}>Logo</h2>
        <p style={{ margin: '4px 0 16px', fontSize: 13, color: MUTED }}>Shown on the login page and above the sidebar. PNG, JPG or WebP, up to 1 MB.</p>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 14 }}>
          <LogoField title="Main logo" hint="Login page and open sidebar" saved={saved.logo} fallback="/Product%20Logo.png" change={logo} onChange={setLogo} />
          <LogoField title="Small icon" hint="Closed sidebar and browser tab. Empty: the main logo is used" saved={saved.icon} fallback={logo || (logo === undefined && saved.logo ? `${API_BASE}${saved.logo}` : '/Tabbar%20logo.png')} change={icon} onChange={setIcon} />
        </div>
      </section>

      <section style={{ paddingTop: 20, borderTop: '1px solid rgba(var(--c-dark-rgb), 0.12)' }}>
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

      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
        {changed && (
          <button type="button" onClick={reset} disabled={saving} style={{ height: 40, padding: '0 18px', borderRadius: 6, border: '1px solid rgba(var(--c-dark-rgb), 0.2)', backgroundColor: '#FFFFFF', color: NAVY, fontSize: 13, fontWeight: 600, cursor: 'pointer' }}>
            Cancel
          </button>
        )}
        <button type="button" onClick={save} disabled={!changed || saving} style={{ height: 40, padding: '0 22px', borderRadius: 6, border: 0, backgroundColor: 'var(--c-dark)', color: '#FFFFFF', fontSize: 13, fontWeight: 600, cursor: changed ? 'pointer' : 'not-allowed', opacity: changed && !saving ? 1 : 0.5 }}>
          {saving ? 'Saving...' : 'Save changes'}
        </button>
      </div>
    </>
  )
}

export default GlobalTab

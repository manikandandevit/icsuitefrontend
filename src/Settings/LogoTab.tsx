import { useState } from 'react'
import { API_BASE } from '../api/authApi'
import { toast } from '../components/Toast'
import SaveBar from './SaveBar'
import { useBranding } from './useBranding'

const NAVY = 'var(--c-text)'
const MUTED = 'rgba(var(--c-text-rgb), 0.65)'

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
    <div style={{ border: '1px solid rgba(var(--c-text-rgb), 0.12)', borderRadius: 6, padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div>
        <div style={{ fontSize: 14, fontWeight: 700, color: NAVY }}>{title}</div>
        <div style={{ fontSize: 12, color: MUTED }}>{hint}</div>
      </div>
      <div style={{ height: 96, borderRadius: 6, backgroundColor: 'var(--c-tint-2)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 12 }}>
        <img src={shown} alt={`${title} preview`} style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }} />
      </div>
      <div style={{ display: 'flex', gap: 8 }}>
        <label className="gl-upload" style={{ height: 36, padding: '0 14px', borderRadius: 6, backgroundColor: 'var(--c-main)', color: 'var(--c-button-ink)', fontSize: 13, fontWeight: 600, cursor: 'pointer', display: 'inline-flex', alignItems: 'center' }}>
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
            style={{ height: 36, padding: '0 14px', borderRadius: 6, border: '1px solid rgba(var(--c-text-rgb), 0.2)', backgroundColor: 'var(--c-card)', color: NAVY, fontSize: 13, fontWeight: 600, cursor: 'pointer' }}
          >
            Use default
          </button>
        )}
      </div>
    </div>
  )
}

// Logo of the whole app, kept for every user after saving
function LogoTab() {
  const { saved, saving, save } = useBranding()
  const [logo, setLogo] = useState<ImageChange>(undefined)
  const [icon, setIcon] = useState<ImageChange>(undefined)

  const reset = () => {
    setLogo(undefined)
    setIcon(undefined)
  }

  return (
    <>
      <style>{`.gl-upload:focus-within { outline: 2px solid var(--c-text); outline-offset: 2px; }`}</style>
      <section>
        <h2 style={{ margin: 0, fontSize: 18, fontWeight: 700, color: NAVY }}>Logo</h2>
        <p style={{ margin: '4px 0 16px', fontSize: 13, color: MUTED }}>Shown on the login page and above the sidebar. PNG, JPG or WebP, up to 1 MB.</p>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 14 }}>
          <LogoField title="Main logo" hint="Login page and open sidebar" saved={saved.logo} fallback="/Product%20Logo.png" change={logo} onChange={setLogo} />
          <LogoField title="Small icon" hint="Closed sidebar and browser tab. Empty: the main logo is used" saved={saved.icon} fallback={logo || (logo === undefined && saved.logo ? `${API_BASE}${saved.logo}` : '/Tabbar%20logo.png')} change={icon} onChange={setIcon} />
        </div>
      </section>
      <SaveBar changed={logo !== undefined || icon !== undefined} saving={saving} onCancel={reset} onSave={async () => (await save({ logo, icon })) && reset()} />
    </>
  )
}

export default LogoTab

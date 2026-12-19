import { useEffect, useState } from 'react'
import { getBranding } from '../theme/branding'
import { COLOR_GROUPS, PALETTES, applyPalette, contrast, partColors, type ColorKey, type OwnColors, type PaletteId } from '../theme/palettes'
import { toast } from '../components/Toast'
import SaveBar from './SaveBar'
import { useBranding } from './useBranding'

const NAVY = 'var(--c-text)'
const MUTED = 'rgba(var(--c-text-rgb), 0.65)'

// Colors that are read on top of each other, with the group they are shown in
const PAIRS: { group: string; ink: ColorKey | null; back: ColorKey }[] = [
  { group: 'Sidebar', ink: 'sidebarText', back: 'sidebar' },
  { group: 'Navbar', ink: 'navbarText', back: 'navbar' },
  { group: 'Buttons', ink: 'buttonText', back: 'button' },
  { group: 'Pages', ink: 'text', back: 'card' },
  { group: 'Text fields', ink: 'fieldText', back: 'field' },
  { group: 'Toast', ink: 'toastText', back: 'toast' },
  // Text on banners is always white
  { group: 'Others', ink: null, back: 'banner' },
]

// One toast of each kind, to see the colors before saving
const showToasts = () => {
  toast.success('This is a success message')
  toast.error('This is an error message')
  toast.info('This is an info message')
}

const KEYS = COLOR_GROUPS.flatMap((g) => g.parts.map((part): ColorKey => part.key))

// Reads "#0047FF", "0047ff" or "#04F". Returns null when it is not a color code.
function parseHex(text: string) {
  const code = text.trim().replace(/^#/, '')
  if (/^[0-9a-f]{6}$/i.test(code)) return `#${code.toUpperCase()}`
  if (/^[0-9a-f]{3}$/i.test(code)) return `#${[...code].map((c) => c + c).join('').toUpperCase()}`
  return null
}

// A color box and its hex code. Changing one changes the other.
function ColorField({ name, label, value, onChange }: { name: string; label: string; value: string; onChange: (hex: string) => void }) {
  // What is being typed, kept until it is a full color code
  const [draft, setDraft] = useState<string | null>(null)
  const wrong = draft !== null && !parseHex(draft)

  return (
    <div className="pt-row">
      <input
        type="color"
        className="pt-color"
        aria-label={`${name} color`}
        value={value.toLowerCase()}
        onChange={(e) => {
          setDraft(null)
          onChange(e.target.value.toUpperCase())
        }}
      />
      <span style={{ flex: 1, minWidth: 0, fontSize: 13, color: NAVY, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{label}</span>
      <input
        type="text"
        className="pt-hex"
        aria-label={`${name} hex code`}
        aria-invalid={wrong}
        title={wrong ? 'Type a code like #0047FF' : undefined}
        spellCheck={false}
        maxLength={7}
        value={draft ?? value}
        onChange={(e) => {
          setDraft(e.target.value)
          const hex = parseHex(e.target.value)
          if (hex) onChange(hex)
        }}
        onBlur={() => setDraft(null)}
      />
    </div>
  )
}

const css = `
.pt-head { position: sticky; top: 0; z-index: 1; display: flex; align-items: center; justify-content: space-between; gap: 16px; margin-top: -16px; padding: 16px 0 14px; background: var(--c-card); }
.pt-wrap { container-type: inline-size; }
.pt-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 14px; }
.pt-group { display: flex; flex-direction: column; gap: 10px; padding: 14px; border: 1px solid rgba(var(--c-text-rgb), 0.14); border-radius: 8px; }
.pt-parts { display: grid; gap: 10px; }
/* A card over the full width. 44px lines its columns up with the cards above (their padding, border and gap). */
.pt-wide { grid-column: 1 / -1; }
.pt-wide .pt-parts { grid-template-columns: repeat(3, minmax(0, 1fr)); column-gap: 44px; }
.pt-row { display: flex; align-items: center; gap: 10px; }
.pt-color { flex: none; box-sizing: border-box; width: 38px; height: 32px; padding: 3px; border: 1px solid rgba(var(--c-text-rgb), 0.25); border-radius: 6px; background: #FFFFFF; cursor: pointer; }
.pt-color::-webkit-color-swatch-wrapper { padding: 0; }
.pt-color::-webkit-color-swatch { border: 1px solid rgba(0, 0, 0, 0.12); border-radius: 3px; }
.pt-hex { flex: none; box-sizing: border-box; width: 88px; height: 32px; padding: 0 8px; border: 1px solid rgba(var(--c-text-rgb), 0.2); border-radius: 6px; outline: 0; font-size: 13px; color: var(--c-text); background: var(--c-card); }
.pt-hex:focus, .pt-color:focus-visible { border-color: var(--c-main); }
.pt-hex[aria-invalid="true"] { border-color: #C62828; }
.pt-show { justify-self: start; height: 32px; padding: 0 14px; border: 1px solid var(--c-main); border-radius: 6px; background: var(--c-card); color: var(--c-main-ink); font-size: 13px; font-weight: 600; white-space: nowrap; cursor: pointer; }
.pt-show:hover { background: rgba(var(--c-main-rgb), 0.08); }
.pt-show:focus-visible, .pt-reset:focus-visible { outline: 2px solid var(--c-main); outline-offset: 2px; }
@container (max-width: 780px) { .pt-grid, .pt-wide .pt-parts { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
@container (max-width: 470px) { .pt-grid, .pt-wide .pt-parts { grid-template-columns: minmax(0, 1fr); } }
.pt-reset { padding: 0; border: 0; background: none; color: var(--c-main-ink); font-size: 12px; font-weight: 600; cursor: pointer; }
`

// Colors of the whole app. They preview at once and are kept for every user after saving.
function PaletteTab() {
  const { saved, saving, save } = useBranding()
  // Changes that are not saved yet
  const [draft, setDraft] = useState<{ palette: PaletteId; colors: OwnColors } | null>(null)
  const { palette, colors: own } = draft ?? saved
  const colors = partColors(palette, own)
  const changed = palette !== saved.palette || KEYS.some((key) => (own[key] ?? null) !== (saved.colors[key] ?? null))
  const isOwn = KEYS.some((key) => own[key])

  useEffect(() => {
    applyPalette(palette, own)
  }, [palette, own])

  // Leaving without saving brings the saved colors back
  useEffect(
    () => () => {
      const branding = getBranding()
      applyPalette(branding.palette, branding.colors)
    },
    [],
  )

  const setOwn = (changes: OwnColors) => setDraft({ palette, colors: { ...own, ...changes } })

  const saveDraft = async () => {
    if (await save({ palette, colors: own })) setDraft(null)
  }

  return (
    <>
      <style>{css}</style>
      <section>
        <div className="pt-head">
          <div>
            <h2 style={{ margin: 0, fontSize: 18, fontWeight: 700, color: NAVY }}>Color palette</h2>
            <p style={{ margin: '4px 0 0', fontSize: 13, color: MUTED }}>Pick a color or type its hex code, then save it for all users.</p>
          </div>
          <SaveBar changed={changed} saving={saving} onCancel={() => setDraft(null)} onSave={saveDraft} />
        </div>
        <div className="pt-wrap">
          <div className="pt-grid">
            {COLOR_GROUPS.map(({ title, parts }) => {
              const pair = PAIRS.find((p) => p.group === title)
              const hardToRead = pair && contrast(pair.ink ? colors[pair.ink] : '#FFFFFF', colors[pair.back]) < 3
              return (
                <div key={title} className={parts.length > 3 ? 'pt-group pt-wide' : 'pt-group'}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <h3 style={{ margin: 0, fontSize: 14, fontWeight: 700, color: NAVY }}>{title}</h3>
                    {parts.some(({ key }) => own[key]) && (
                      <button type="button" className="pt-reset" aria-label={`Reset ${title}`} onClick={() => setOwn(Object.fromEntries(parts.map(({ key }) => [key, null])))}>
                        Reset
                      </button>
                    )}
                  </div>
                  <div className="pt-parts">
                    {parts.map(({ key, label }) => (
                      <ColorField key={key} name={`${title} ${label}`} label={label} value={colors[key]} onChange={(hex) => setOwn({ [key]: hex })} />
                    ))}
                    {title === 'Toast' && (
                      <button type="button" className="pt-show" onClick={showToasts}>
                        Show example
                      </button>
                    )}
                  </div>
                  {hardToRead && <div style={{ fontSize: 12, color: '#B45309' }}>{pair.ink ? 'The text is hard to read on this background.' : 'White banner text is hard to read on this color.'}</div>}
                </div>
              )
            })}
          </div>
        </div>
      </section>

      <section>
        <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: NAVY }}>Ready color sets</h3>
        <p style={{ margin: '4px 0 16px', fontSize: 13, color: MUTED }}>A set replaces all the colors above.</p>
        <div role="radiogroup" aria-label="Ready color sets" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: 14 }}>
          {PALETTES.map((p) => {
            const active = p.id === palette && !isOwn
            return (
              <button
                key={p.id}
                type="button"
                role="radio"
                aria-checked={active}
                aria-label={p.name}
                onClick={() => setDraft({ palette: p.id, colors: {} })}
                style={{ position: 'relative', padding: 8, borderRadius: 8, border: active ? '2px solid var(--c-main)' : '2px solid rgba(var(--c-text-rgb), 0.12)', backgroundColor: 'var(--c-card)', cursor: 'pointer' }}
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
    </>
  )
}

export default PaletteTab

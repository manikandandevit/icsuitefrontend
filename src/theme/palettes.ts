// The colors of the whole app. Pages use them as CSS variables, e.g. var(--c-main) or rgba(var(--c-dark-rgb), 0.14).
// Palette ids must match PALETTE_IDS in backend/src/modules/settings/branding.model.js

export type PaletteId =
  | 'default'
  | 'teal'
  | 'blue'
  | 'green'
  | 'orange'
  | 'ocean'
  | 'sage'
  | 'lavender'
  | 'mist'
  | 'aurora'
  | 'emerald'
  | 'berry'
  | 'coffee'
  | 'graphite'
  | 'coral'

type Colors = {
  main: string // buttons, active menu item
  mainInk: string // main color used as text on white, dark enough to read
  mainStrong: string // button hover
  mainLight: string
  dark: string // sidebar, navbar, headings
  dark2: string // second color in dark gradients
  dark3: string // sidebar tooltip
  accent: string // highlights
  accent2: string
  accentSoft: string // used see-through behind accent text
  accentGlow: string
  tint: string // light page and table backgrounds
  tint2: string
  page: string
  banner1: string // end colors of the banner gradients
  banner2: string
  banner3: string
}

// The name is only read out by screen readers
export type Palette = { id: PaletteId; name: string; swatches: string[]; colors: Colors }

const vandenOrange = { accent: '#ED8B00', accent2: '#FF9D0D', accentSoft: '#ED8B00', accentGlow: '#FF9D0D' }

export const PALETTES: Palette[] = [
  {
    id: 'default',
    name: 'Current',
    swatches: ['#0B1F4D', '#0047FF', '#FF6B00', '#EEF4FF'],
    colors: {
      main: '#0047FF', mainInk: '#0047FF', mainStrong: '#0039CC', mainLight: '#3B82F6',
      dark: '#0B1F4D', dark2: '#1E3A8A', dark3: '#0F2A6B',
      accent: '#FF6B00', accent2: '#FF8A33', accentSoft: '#F57C00', accentGlow: '#FFB347',
      tint: '#EEF4FF', tint2: '#F4F7FC', page: '#FDFBF9',
      banner1: '#6D4C41', banner2: '#4E342E', banner3: '#C0581A',
    },
  },
  {
    id: 'teal',
    name: 'Teal',
    swatches: ['#205959', '#0097A9', '#ED8B00', '#E6F5F7'],
    colors: {
      main: '#0097A9', mainInk: '#007684', mainStrong: '#007684', mainLight: '#4DB6C3',
      dark: '#205959', dark2: '#308686', dark3: '#2A7070', ...vandenOrange,
      tint: '#E6F5F7', tint2: '#F2F9FA', page: '#FAFCFC',
      banner1: '#0097A9', banner2: '#205959', banner3: '#0097A9',
    },
  },
  {
    id: 'blue',
    name: 'Blue',
    swatches: ['#000066', '#0070C0', '#FF9D0D', '#E6F1F9'],
    colors: {
      main: '#0070C0', mainInk: '#0070C0', mainStrong: '#005A9A', mainLight: '#4D9BD3',
      dark: '#000066', dark2: '#1F3C94', dark3: '#1A1A75', ...vandenOrange,
      tint: '#E6F1F9', tint2: '#F2F7FB', page: '#FAFBFD',
      banner1: '#0070C0', banner2: '#000066', banner3: '#0070C0',
    },
  },
  {
    id: 'green',
    name: 'Green',
    swatches: ['#205959', '#308686', '#FF9D0D', '#EAF3F3'],
    colors: {
      main: '#308686', mainInk: '#2A7575', mainStrong: '#205959', mainLight: '#6EAAAA',
      dark: '#205959', dark2: '#2B7272', dark3: '#2A6B6B', ...vandenOrange,
      tint: '#EAF3F3', tint2: '#F4F8F8', page: '#FAFCFB',
      banner1: '#308686', banner2: '#205959', banner3: '#308686',
    },
  },
  {
    id: 'orange',
    name: 'Orange',
    swatches: ['#000066', '#ED8B00', '#FF9D0D', '#FDF3E5'],
    colors: {
      // Slightly deeper than #ED8B00, so white button text stays readable
      main: '#C77400', mainInk: '#A05D00', mainStrong: '#A05D00', mainLight: '#FF9D0D',
      dark: '#000066', dark2: '#33338A', dark3: '#1A1A75', ...vandenOrange,
      tint: '#FDF3E5', tint2: '#FEF9F2', page: '#FEFCF9',
      banner1: '#C77400', banner2: '#000066', banner3: '#C77400',
    },
  },
  // Soft, cool sets
  {
    id: 'ocean',
    name: 'Ocean',
    swatches: ['#0C3547', '#0E7490', '#5CCFC0', '#E4F3F7'],
    colors: {
      main: '#0E7490', mainInk: '#0E6A84', mainStrong: '#155E75', mainLight: '#67B7CC',
      dark: '#0C3547', dark2: '#14607A', dark3: '#104459',
      accent: '#0D9488', accent2: '#5CCFC0', accentSoft: '#0D9488', accentGlow: '#5CCFC0',
      tint: '#E4F3F7', tint2: '#F1F9FB', page: '#FAFDFD',
      banner1: '#0E7C86', banner2: '#0F4A5F', banner3: '#0E7490',
    },
  },
  {
    id: 'sage',
    name: 'Sage',
    swatches: ['#2A3F33', '#4B7459', '#D9BC94', '#EAF2EC'],
    colors: {
      main: '#4B7459', mainInk: '#436A50', mainStrong: '#3C5F48', mainLight: '#8FB39B',
      dark: '#2A3F33', dark2: '#446353', dark3: '#35503F',
      accent: '#A3774A', accent2: '#D9BC94', accentSoft: '#A3774A', accentGlow: '#D9BC94',
      tint: '#EAF2EC', tint2: '#F4F8F5', page: '#FBFCFA',
      banner1: '#6C8F76', banner2: '#34503F', banner3: '#4B7459',
    },
  },
  {
    id: 'lavender',
    name: 'Lavender',
    swatches: ['#332E52', '#695EA6', '#E3B5D6', '#EFEDF8'],
    colors: {
      main: '#695EA6', mainInk: '#62579D', mainStrong: '#564C8C', mainLight: '#A79FD3',
      dark: '#332E52', dark2: '#554C86', dark3: '#403A66',
      accent: '#A55F8E', accent2: '#E3B5D6', accentSoft: '#A55F8E', accentGlow: '#E3B5D6',
      tint: '#EFEDF8', tint2: '#F7F6FC', page: '#FCFBFE',
      banner1: '#7F74B8', banner2: '#443C70', banner3: '#695EA6',
    },
  },
  {
    id: 'mist',
    name: 'Mist',
    swatches: ['#26364A', '#47698A', '#9FD3D6', '#E9F0F6'],
    colors: {
      main: '#47698A', mainInk: '#42627F', mainStrong: '#39566F', mainLight: '#8FAFCB',
      dark: '#26364A', dark2: '#436080', dark3: '#31455D',
      accent: '#3F8287', accent2: '#9FD3D6', accentSoft: '#3F8287', accentGlow: '#9FD3D6',
      tint: '#E9F0F6', tint2: '#F4F7FA', page: '#FAFCFD',
      banner1: '#5F86A8', banner2: '#304863', banner3: '#47698A',
    },
  },
  {
    id: 'aurora',
    name: 'Aurora',
    swatches: ['#10383A', '#13776A', '#A9C4F5', '#E3F4F0'],
    colors: {
      main: '#13776A', mainInk: '#116C60', mainStrong: '#0F5E54', mainLight: '#6DBDB0',
      dark: '#10383A', dark2: '#1B6260', dark3: '#174A4B',
      accent: '#5378C2', accent2: '#A9C4F5', accentSoft: '#5378C2', accentGlow: '#A9C4F5',
      tint: '#E3F4F0', tint2: '#F1FAF8', page: '#FAFDFC',
      banner1: '#3F78A8', banner2: '#155053', banner3: '#13776A',
    },
  },
  {
    id: 'emerald',
    name: 'Emerald',
    swatches: ['#0B3D2E', '#1B7F5C', '#DDB765', '#E6F5EF'],
    colors: {
      main: '#1B7F5C', mainInk: '#18724F', mainStrong: '#14624A', mainLight: '#6CB99D',
      dark: '#0B3D2E', dark2: '#15604A', dark3: '#114C3A',
      accent: '#A87B2D', accent2: '#E8C982', accentSoft: '#A87B2D', accentGlow: '#E8C982',
      tint: '#E6F5EF', tint2: '#F3FAF7', page: '#FBFDFC',
      banner1: '#1F7A66', banner2: '#0F4A38', banner3: '#1B7F5C',
    },
  },
  {
    id: 'berry',
    name: 'Berry',
    swatches: ['#3A1730', '#9C3A6E', '#F2AE9A', '#F9ECF3'],
    colors: {
      main: '#9C3A6E', mainInk: '#92356A', mainStrong: '#7F2E5A', mainLight: '#CB82AA',
      dark: '#3A1730', dark2: '#6B2A55', dark3: '#4A1F3D',
      accent: '#C25B4A', accent2: '#F6B9A8', accentSoft: '#C25B4A', accentGlow: '#F6B9A8',
      tint: '#F9ECF3', tint2: '#FCF6F9', page: '#FEFBFD',
      banner1: '#A04A5E', banner2: '#4A1F3D', banner3: '#9C3A6E',
    },
  },
  {
    id: 'coffee',
    name: 'Coffee',
    swatches: ['#33241D', '#86583A', '#E3C49F', '#F6EEE7'],
    colors: {
      main: '#86583A', mainInk: '#7D5135', mainStrong: '#6F4830', mainLight: '#BD9679',
      dark: '#33241D', dark2: '#5C4233', dark3: '#443027',
      accent: '#4F7F73', accent2: '#E3C49F', accentSoft: '#4F7F73', accentGlow: '#E3C49F',
      tint: '#F6EEE7', tint2: '#FBF7F3', page: '#FEFCFA',
      banner1: '#7A5A44', banner2: '#443027', banner3: '#86583A',
    },
  },
  {
    id: 'graphite',
    name: 'Graphite',
    swatches: ['#1E232B', '#3E5C86', '#F2B84B', '#EDF1F6'],
    colors: {
      main: '#3E5C86', mainInk: '#3A567D', mainStrong: '#334C6F', mainLight: '#8CA3C2',
      dark: '#1E232B', dark2: '#3A4350', dark3: '#2A313B',
      accent: '#B4690E', accent2: '#F2B84B', accentSoft: '#B4690E', accentGlow: '#F2B84B',
      tint: '#EDF1F6', tint2: '#F6F8FA', page: '#FCFCFD',
      banner1: '#4A5A70', banner2: '#2A313B', banner3: '#3E5C86',
    },
  },
  {
    id: 'coral',
    name: 'Coral',
    swatches: ['#2B2D42', '#BF4F38', '#F9C784', '#FCEFEB'],
    colors: {
      main: '#BF4F38', mainInk: '#B24832', mainStrong: '#9C412E', mainLight: '#E09A88',
      dark: '#2B2D42', dark2: '#4A4E6D', dark3: '#383B55',
      accent: '#B3701A', accent2: '#F9C784', accentSoft: '#B3701A', accentGlow: '#F9C784',
      tint: '#FCEFEB', tint2: '#FDF7F5', page: '#FFFCFB',
      banner1: '#A8543F', banner2: '#383B55', banner3: '#BF4F38',
    },
  },
]

const cssName = (key: string) => `--c-${key.replace(/[A-Z0-9]/g, (c) => `-${c.toLowerCase()}`)}`
// The parts of the app that can have an own color, in the order shown in Settings.
// The keys must match COLOR_KEYS in backend/src/modules/settings/branding.model.js
export const COLOR_GROUPS = [
  { title: 'Sidebar', parts: [{ key: 'sidebar', label: 'Background' }, { key: 'sidebarText', label: 'Text' }, { key: 'sidebarActive', label: 'Selected' }] },
  { title: 'Navbar', parts: [{ key: 'navbar', label: 'Background' }, { key: 'navbarText', label: 'Text' }] },
  { title: 'Buttons', parts: [{ key: 'button', label: 'Background' }, { key: 'buttonText', label: 'Text' }] },
  { title: 'Pages', parts: [{ key: 'page', label: 'Background' }, { key: 'card', label: 'Cards' }, { key: 'text', label: 'Text' }] },
  { title: 'Text fields', parts: [{ key: 'field', label: 'Background' }, { key: 'fieldText', label: 'Text' }, { key: 'fieldBorder', label: 'Border' }] },
  { title: 'Others', parts: [{ key: 'banner', label: 'Banners' }, { key: 'table', label: 'Table head' }, { key: 'accent', label: 'Highlights' }] },
  {
    title: 'Toast',
    parts: [
      { key: 'toast', label: 'Background' },
      { key: 'toastText', label: 'Text' },
      { key: 'toastSuccess', label: 'Success' },
      { key: 'toastError', label: 'Error' },
      { key: 'toastInfo', label: 'Info' },
    ],
  },
] as const

export type ColorKey = (typeof COLOR_GROUPS)[number]['parts'][number]['key']
/** Own colors on top of the palette. A part that is left out or null uses the palette. */
export type OwnColors = Partial<Record<ColorKey, string | null>>

const WHITE = '#FFFFFF'
const channels = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
const toRgb = (hex: string) => channels(hex).join(', ')

// Mixes a color with another one, amount 0 to 1
const mix = (hex: string, other: string, amount: number) =>
  `#${channels(hex)
    .map((c, i) => Math.round(c + (channels(other)[i] - c) * amount).toString(16).padStart(2, '0'))
    .join('')}`.toUpperCase()

const luminance = (hex: string) => {
  const [r, g, b] = channels(hex).map((c) => (c / 255 <= 0.04045 ? c / 255 / 12.92 : ((c / 255 + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

// How well two colors can be told apart, 1 (same) to 21 (black on white)
export function contrast(a: string, b: string) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}

// White text, or dark text when the background is too light for white
const inkOn = (hex: string) => (contrast(hex, WHITE) >= 3 ? WHITE : '#111827')

// The color made dark or light enough to read as text on a background
function asText(hex: string, background: string) {
  let ink = hex
  for (let i = 0; i < 30 && contrast(ink, background) < 4.5; i++) ink = mix(ink, inkOn(background), 0.1)
  return ink
}

const paletteOf = (id: PaletteId) => PALETTES.find((p) => p.id === id) ?? PALETTES[0]

/** The color of every part: the own color, or else one that fits the palette and the other own colors */
export function partColors(id: PaletteId, own: OwnColors): Record<ColorKey, string> {
  const p = paletteOf(id).colors
  const sidebar = own.sidebar ?? p.dark
  const navbar = own.navbar ?? p.dark
  const button = own.button ?? p.main
  const card = own.card ?? WHITE
  const text = own.text ?? (contrast(p.dark, card) >= 4.5 ? p.dark : inkOn(card))
  const field = own.field ?? card
  const toast = own.toast ?? card
  return {
    sidebar,
    sidebarText: own.sidebarText ?? inkOn(sidebar),
    // The button color, unless that can't be seen on the sidebar
    sidebarActive: own.sidebarActive ?? (contrast(button, sidebar) >= 1.3 ? button : mix(sidebar, inkOn(sidebar), 0.2)),
    navbar,
    navbarText: own.navbarText ?? inkOn(navbar),
    button,
    buttonText: own.buttonText ?? (own.button ? inkOn(button) : WHITE),
    page: own.page ?? p.page,
    card,
    text,
    field,
    fieldText: own.fieldText ?? (contrast(text, field) >= 3 ? text : inkOn(field)),
    fieldBorder: own.fieldBorder ?? mix(card, text, 0.2),
    banner: own.banner ?? p.dark,
    table: own.table ?? (own.card ? mix(card, text, 0.07) : p.tint2),
    accent: own.accent ?? p.accent,
    toast,
    toastText: own.toastText ?? (contrast(text, toast) >= 3 ? text : inkOn(toast)),
    toastSuccess: own.toastSuccess ?? '#16A34A',
    toastError: own.toastError ?? '#DC2626',
    toastInfo: own.toastInfo ?? button,
  }
}

export function applyPalette(id: PaletteId, own: OwnColors = {}) {
  const base = paletteOf(id).colors
  const part = partColors(id, own)
  const colors = { ...base, page: part.page, tint2: part.table, accent: part.accent, dark: part.banner }
  if (own.button) {
    colors.main = own.button
    colors.mainStrong = mix(own.button, '#000000', 0.18)
    colors.mainLight = mix(own.button, WHITE, 0.4)
  }
  if (own.button || own.card) colors.mainInk = asText(own.button ?? base.mainInk, part.card)
  if (own.card || own.table) colors.tint = mix(part.table, part.text, 0.04)
  if (own.accent) {
    colors.accentSoft = own.accent
    colors.accent2 = mix(own.accent, WHITE, 0.25)
    colors.accentGlow = mix(own.accent, WHITE, 0.35)
  }
  if (own.banner) {
    colors.dark2 = mix(own.banner, WHITE, 0.14)
    colors.dark3 = mix(own.banner, WHITE, 0.08)
    colors.banner1 = mix(own.banner, WHITE, 0.2)
    colors.banner2 = mix(own.banner, '#000000', 0.2)
    colors.banner3 = colors.banner1
  }

  const rootElement = document.documentElement
  const root = rootElement.style
  for (const [key, hex] of Object.entries({ ...colors, text: part.text })) {
    root.setProperty(cssName(key), hex)
    root.setProperty(`${cssName(key)}-rgb`, toRgb(hex))
  }

  // Without an own button color, buttons keep the dark and accent colors of the palette
  root.setProperty('--c-button', own.button ?? base.dark)
  root.setProperty('--c-button-2', own.button ?? base.accent)
  root.setProperty('--c-button-ink', part.buttonText)
  root.setProperty('--c-navbar', part.navbar)
  root.setProperty('--c-navbar-ink', part.navbarText)
  root.setProperty('--c-sidebar', part.sidebar)
  root.setProperty('--c-sidebar-ink', part.sidebarText)
  root.setProperty('--c-sidebar-hover', `rgba(${toRgb(part.sidebarText)}, 0.1)`)
  root.setProperty('--c-sidebar-active', part.sidebarActive)
  root.setProperty('--c-sidebar-active-ink', contrast(part.sidebarText, part.sidebarActive) >= 3 ? part.sidebarText : inkOn(part.sidebarActive))
  root.setProperty('--c-body', own.page ?? WHITE)
  root.setProperty('--c-card', part.card)
  root.setProperty('--c-toast', part.toast)
  root.setProperty('--c-toast-ink', part.toastText)
  root.setProperty('--c-toast-success', part.toastSuccess)
  root.setProperty('--c-toast-error', part.toastError)
  root.setProperty('--c-toast-info', part.toastInfo)
  root.setProperty('--c-table-head', own.table ?? 'rgba(var(--c-text-rgb), 0.04)')

  // index.css colors the text fields only when one of these is on, so fields keep their own look by default
  root.setProperty('--c-field', part.field)
  root.setProperty('--c-field-ink', part.fieldText)
  root.setProperty('--c-field-line', part.fieldBorder)
  rootElement.toggleAttribute('data-own-field', Boolean(own.field || own.fieldText || own.card || own.text))
  rootElement.toggleAttribute('data-own-field-line', Boolean(own.fieldBorder || own.card))
}

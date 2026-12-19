import { useEffect, useId, useRef, useState, type ReactNode } from 'react'

// Lightweight animated SVG charts (no chart library needed)

export const T = {
  brown: 'var(--c-text)',
  brown2: 'var(--c-dark-2)',
  brown3: 'var(--c-banner-1)',
  tan: 'var(--c-main)',
  orange: 'var(--c-accent)',
  amber: 'var(--c-accent-2)',
  cream: 'var(--c-tint-2)',
  green: '#2E7D32',
  muted: 'rgba(var(--c-text-rgb), 0.6)',
  border: 'rgba(var(--c-text-rgb), 0.12)',
}

export const PALETTE = ['var(--c-accent)', 'var(--c-dark-2)', 'var(--c-main)', 'var(--c-accent-2)', '#8D6E63', '#2E7D32']

export const chartCss = `
@keyframes cc-draw { from { stroke-dashoffset: var(--len); } to { stroke-dashoffset: 0; } }
@keyframes cc-fade { from { opacity: 0; } to { opacity: 1; } }
@keyframes cc-grow-y { from { transform: scaleY(0); } to { transform: scaleY(1); } }
@keyframes cc-grow-x { from { transform: scaleX(0); } to { transform: scaleX(1); } }
@keyframes cc-rise { from { opacity: 0; transform: translateY(14px); } to { opacity: 1; transform: none; } }
@keyframes cc-pulse { 0%, 100% { opacity: 1; } 50% { opacity: .4; } }
@keyframes cc-float { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-8px); } }
@keyframes cc-spin { to { transform: rotate(360deg); } }
@keyframes cc-shine { from { transform: translateX(-100%); } to { transform: translateX(200%); } }
.cc-draw { stroke-dasharray: var(--len); animation: cc-draw 1.4s cubic-bezier(.2,.7,.2,1) forwards; }
.cc-fade { opacity: 0; animation: cc-fade .8s ease-out .6s forwards; }
.cc-bar-y { transform-box: fill-box; transform-origin: bottom; animation: cc-grow-y .8s cubic-bezier(.2,.7,.2,1) both; }
.cc-bar-x { transform-origin: left; animation: cc-grow-x .9s cubic-bezier(.2,.7,.2,1) both; }
.cc-rise { opacity: 0; animation: cc-rise .6s cubic-bezier(.2,.7,.2,1) forwards; }
.cc-pulse { animation: cc-pulse 1.8s ease-in-out infinite; }
.cc-float { animation: cc-float 6s ease-in-out infinite; }
.cc-spin { animation: cc-spin 18s linear infinite; }
.cc-card { transition: transform .2s, box-shadow .2s; }
.cc-card { position: relative; }
.cc-card:hover { transform: translateY(-4px); box-shadow: 0 16px 32px rgba(var(--c-dark-rgb),.14) !important; border-color: rgba(var(--c-accent-soft-rgb),.35) !important; }
.cc-card::before { content: ''; position: absolute; inset: 0; border-radius: inherit; pointer-events: none; background: linear-gradient(110deg, transparent 30%, rgba(255,255,255,.35) 50%, transparent 70%); background-size: 250% 100%; background-position: 150% 0; transition: background-position .8s ease; }
.cc-card:hover::before { background-position: -50% 0; }
.cc-dot { transition: r .15s; }
.cc-dot:hover { r: 6; }
@media (prefers-reduced-motion: reduce) {
  .cc-draw, .cc-fade, .cc-bar-y, .cc-bar-x, .cc-rise, .cc-pulse, .cc-float, .cc-spin { animation: none; opacity: 1; stroke-dasharray: none; }
}
`

// Counts up from 0 to the value
export function AnimatedNumber({ value, duration = 1100, format = (n: number) => String(Math.round(n)) }: { value: number; duration?: number; format?: (n: number) => string }) {
  const [shown, setShown] = useState(0)
  const from = useRef(0)
  useEffect(() => {
    const start = performance.now()
    const begin = from.current
    let raf = 0
    const tick = (t: number) => {
      const p = Math.min(1, (t - start) / duration)
      const eased = 1 - Math.pow(1 - p, 3)
      setShown(begin + (value - begin) * eased)
      if (p < 1) raf = requestAnimationFrame(tick)
      else from.current = value
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [value, duration])
  return <>{format(shown)}</>
}

type Point = { label: string; value: number; short?: string }

const smoothPath = (pts: [number, number][]) =>
  pts.reduce((d, [x, y], i, a) => {
    if (i === 0) return `M${x},${y}`
    const [px, py] = a[i - 1]
    const cx = (px + x) / 2
    return `${d} C${cx},${py} ${cx},${y} ${x},${y}`
  }, '')

// Smooth area/line chart with hover tooltip
export function AreaChart({
  data,
  height = 200,
  color = T.orange,
  grid = T.border,
  text = T.muted,
  showAxis = true,
}: {
  data: Point[]
  height?: number
  color?: string
  grid?: string
  text?: string
  showAxis?: boolean
}) {
  const id = useId().replace(/:/g, '')
  const [hover, setHover] = useState<number | null>(null)
  const W = 600
  const H = height
  const padX = showAxis ? 28 : 6
  const padTop = 16
  const padBottom = showAxis ? 26 : 6
  const max = Math.max(1, ...data.map((d) => d.value))
  const niceMax = Math.ceil(max * 1.15)
  const step = data.length > 1 ? (W - padX * 2) / (data.length - 1) : 0
  const pts: [number, number][] = data.map((d, i) => [padX + i * step, padTop + (H - padTop - padBottom) * (1 - d.value / niceMax)])
  const line = smoothPath(pts)
  const area = `${line} L${pts[pts.length - 1]?.[0] ?? 0},${H - padBottom} L${padX},${H - padBottom} Z`

  return (
    <div style={{ position: 'relative', width: '100%' }}>
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" height={H} preserveAspectRatio="none" style={{ display: 'block', overflow: 'visible' }}>
        <defs>
          <linearGradient id={`g${id}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity={0.35} />
            <stop offset="100%" stopColor={color} stopOpacity={0} />
          </linearGradient>
        </defs>
        {showAxis &&
          [0, 0.5, 1].map((f) => {
            const y = padTop + (H - padTop - padBottom) * f
            return (
              <g key={f}>
                <line x1={padX} x2={W - padX} y1={y} y2={y} stroke={grid} strokeDasharray="4 4" vectorEffect="non-scaling-stroke" />
                <text x={4} y={y + 4} fontSize={10} fill={text}>
                  {Math.round(niceMax * (1 - f))}
                </text>
              </g>
            )
          })}
        <path d={area} fill={`url(#g${id})`} className="cc-fade" />
        <path d={line} fill="none" stroke={color} strokeWidth={2.5} strokeLinecap="round" className="cc-draw" vectorEffect="non-scaling-stroke" style={{ ['--len' as string]: 2000 }} pathLength={2000} />
        {pts.map(([x], i) => (
          <g key={i} onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}>
            <rect x={x - step / 2} y={0} width={Math.max(step, 10)} height={H} fill="transparent" />
            {hover === i && <line x1={x} x2={x} y1={padTop} y2={H - padBottom} stroke={color} strokeOpacity={0.4} vectorEffect="non-scaling-stroke" />}
          </g>
        ))}
        {showAxis &&
          data.map((d, i) =>
            i % Math.ceil(data.length / 7) === 0 || i === data.length - 1 ? (
              <text key={i} x={pts[i][0]} y={H - 6} fontSize={10} fill={text} textAnchor="middle">
                {d.short ?? d.label}
              </text>
            ) : null,
          )}
      </svg>
      {/* Dots drawn in HTML so they stay round when the SVG stretches */}
      {pts.map(([x, y], i) => (
        <span
          key={i}
          style={{
            position: 'absolute',
            left: `${(x / W) * 100}%`,
            top: y,
            width: hover === i ? 11 : 7,
            height: hover === i ? 11 : 7,
            transform: 'translate(-50%, -50%)',
            borderRadius: '50%',
            backgroundColor: '#FFFFFF',
            border: `2px solid ${color}`,
            transition: 'all .15s',
            pointerEvents: 'none',
            opacity: hover === i || data.length <= 14 ? 1 : 0,
          }}
        />
      ))}
      {hover !== null && (
        <div
          style={{
            position: 'absolute',
            left: `${(pts[hover][0] / W) * 100}%`,
            top: pts[hover][1] - 12,
            transform: 'translate(-50%, -100%)',
            padding: '5px 9px',
            borderRadius: 6,
            backgroundColor: 'var(--c-dark)',
            color: '#FFFFFF',
            fontSize: 11,
            fontWeight: 600,
            whiteSpace: 'nowrap',
            pointerEvents: 'none',
            boxShadow: '0 6px 14px rgba(0,0,0,.2)',
          }}
        >
          {data[hover].label}: {data[hover].value}
        </div>
      )}
    </div>
  )
}

// Vertical bars
export function BarChart({ data, height = 180, colors = PALETTE, text = T.muted, track = 'rgba(var(--c-text-rgb),.06)' }: { data: Point[]; height?: number; colors?: string[]; text?: string; track?: string }) {
  const max = Math.max(1, ...data.map((d) => d.value))
  return (
    <div style={{ display: 'flex', alignItems: 'flex-end', gap: 10, height, paddingTop: 18 }}>
      {data.map((d, i) => (
        <div key={d.label} title={`${d.label}: ${d.value}`} style={{ flex: 1, minWidth: 0, height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
          <div style={{ position: 'relative', flex: 1, width: '100%', maxWidth: 46, borderRadius: 8, backgroundColor: track, display: 'flex', alignItems: 'flex-end' }}>
            <div
              className="cc-bar-y"
              style={{ animationDelay: `${i * 0.08}s`, width: '100%', height: `${Math.max(3, (d.value / max) * 100)}%`, borderRadius: 8, backgroundImage: `linear-gradient(180deg, ${colors[i % colors.length]}, color-mix(in srgb, ${colors[i % colors.length]} 80%, transparent))`, transformOrigin: 'bottom' }}
            />
            <span style={{ position: 'absolute', top: -18, left: 0, right: 0, textAlign: 'center', fontSize: 11, fontWeight: 700, color: text }}>{d.value}</span>
          </div>
          <span style={{ fontSize: 11, color: text, maxWidth: '100%', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{d.short ?? d.label}</span>
        </div>
      ))}
    </div>
  )
}

// Horizontal bars (leaderboards)
export function HBarList({ data, color = T.orange, text = T.brown, sub = T.muted, track = 'rgba(var(--c-text-rgb),.07)', unit = '' }: { data: Point[]; color?: string; text?: string; sub?: string; track?: string; unit?: string }) {
  const max = Math.max(1, ...data.map((d) => d.value))
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      {data.map((d, i) => (
        <div key={d.label + i} style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
            <span style={{ color: text, fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{d.label}</span>
            <span style={{ color: sub, fontWeight: 600 }}>
              {d.value}
              {unit}
            </span>
          </div>
          <div style={{ height: 8, borderRadius: 4, backgroundColor: track, overflow: 'hidden' }}>
            <div className="cc-bar-x" style={{ animationDelay: `${i * 0.08}s`, height: '100%', width: `${Math.max(2, (d.value / max) * 100)}%`, borderRadius: 4, backgroundImage: `linear-gradient(90deg, ${color}, color-mix(in srgb, ${color} 60%, transparent))` }} />
          </div>
        </div>
      ))}
    </div>
  )
}

// Donut with legend
export function Donut({
  data,
  size = 150,
  thickness = 18,
  colors = PALETTE,
  center,
  centerLabel,
  text = T.brown,
  sub = T.muted,
  track = 'rgba(var(--c-text-rgb),.08)',
  legend = true,
}: {
  data: Point[]
  size?: number
  thickness?: number
  colors?: string[]
  center?: ReactNode
  centerLabel?: string
  text?: string
  sub?: string
  track?: string
  legend?: boolean
}) {
  const total = data.reduce((s, d) => s + d.value, 0)
  const r = (size - thickness) / 2
  const c = 2 * Math.PI * r
  let offset = 0
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 20, flexWrap: 'wrap' }}>
      <div style={{ position: 'relative', width: size, height: size, flexShrink: 0 }}>
        <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
          <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={track} strokeWidth={thickness} />
          {total > 0 &&
            data.map((d, i) => {
              const len = (d.value / total) * c
              const el = (
                <circle
                  key={d.label}
                  cx={size / 2}
                  cy={size / 2}
                  r={r}
                  fill="none"
                  stroke={colors[i % colors.length]}
                  strokeWidth={thickness}
                  strokeDasharray={`${len} ${c - len}`}
                  strokeDashoffset={-offset}
                  className="cc-fade"
                  style={{ animationDelay: `${0.2 + i * 0.12}s` }}
                >
                  <title>
                    {d.label}: {d.value}
                  </title>
                </circle>
              )
              offset += len
              return el
            })}
        </svg>
        <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
          <span style={{ fontSize: 24, fontWeight: 800, color: text }}>{center ?? <AnimatedNumber value={total} />}</span>
          {centerLabel && <span style={{ fontSize: 11, color: sub }}>{centerLabel}</span>}
        </div>
      </div>
      {legend && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, minWidth: 120 }}>
          {data.map((d, i) => (
            <div key={d.label} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13 }}>
              <span style={{ width: 10, height: 10, borderRadius: 3, backgroundColor: colors[i % colors.length] }} />
              <span style={{ color: text, flex: 1 }}>{d.label}</span>
              <span style={{ color: sub, fontWeight: 700 }}>{d.value}</span>
            </div>
          ))}
          {total === 0 && <span style={{ fontSize: 12, color: sub }}>No data yet</span>}
        </div>
      )}
    </div>
  )
}

// Semi-circle / full radial gauge for percentages
export function Gauge({ value, size = 140, thickness = 12, color = T.orange, track = 'rgba(var(--c-text-rgb),.08)', label, text = T.brown, sub = T.muted }: { value: number; size?: number; thickness?: number; color?: string; track?: string; label?: string; text?: string; sub?: string }) {
  const id = useId().replace(/:/g, '')
  const r = (size - thickness) / 2
  const c = 2 * Math.PI * r
  const pct = Math.max(0, Math.min(100, value))
  // Start empty, then grow to the value so the ring animates in
  const [drawn, setDrawn] = useState(0)
  useEffect(() => {
    const t = setTimeout(() => setDrawn(pct), 50)
    return () => clearTimeout(t)
  }, [pct])
  return (
    <div style={{ position: 'relative', width: size, height: size }}>
      <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
        <defs>
          <linearGradient id={`ga${id}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={T.amber} />
            <stop offset="100%" stopColor={color} />
          </linearGradient>
        </defs>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={track} strokeWidth={thickness} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={`url(#ga${id})`}
          strokeWidth={thickness}
          strokeLinecap="round"
          strokeDasharray={`${(drawn / 100) * c} ${c}`}
          style={{ transition: 'stroke-dasharray 1.3s cubic-bezier(.2,.7,.2,1)' }}
        />
      </svg>
      <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
        <span style={{ fontSize: size / 5.5, fontWeight: 800, color: text }}>
          <AnimatedNumber value={pct} />%
        </span>
        {label && <span style={{ fontSize: 11, color: sub }}>{label}</span>}
      </div>
    </div>
  )
}

// Tiny trend line for KPI tiles
export function Sparkline({ values, width = 110, height = 34, color = T.orange }: { values: number[]; width?: number; height?: number; color?: string }) {
  const max = Math.max(1, ...values)
  const step = values.length > 1 ? width / (values.length - 1) : 0
  const pts: [number, number][] = values.map((v, i) => [i * step, height - 3 - (v / max) * (height - 6)])
  const d = smoothPath(pts)
  return (
    <svg width={width} height={height} style={{ display: 'block', overflow: 'visible' }}>
      <path d={`${d} L${width},${height} L0,${height} Z`} fill={color} opacity={0.12} className="cc-fade" />
      <path d={d} fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" className="cc-draw" pathLength={300} style={{ ['--len' as string]: 300 }} />
    </svg>
  )
}

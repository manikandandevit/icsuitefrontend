import { useTick } from './useTick'
import { useLogos } from '../theme/branding'

// Left side: CSuite hub with orbiting agents, plus small agent chats underneath

const nodes = [
  { name: 'Email', icon: '✉️' },
  { name: 'Meetings', icon: '📅' },
  { name: 'Reports', icon: '📊' },
  { name: 'Finance', icon: '💰' },
  { name: 'Support', icon: '💬' },
  { name: 'Research', icon: '🔎' },
]
const R = 130 // orbit radius
const SIZE = 360 // network box size

const chats = [
  {
    name: 'Email Agent',
    icon: '✉️',
    accent: 'bg-orange-400',
    ask: "Summarise today's emails",
    reply: '3 need a reply today. Drafts are ready.',
    place: '-rotate-3 translate-y-2',
    delay: 0,
  },
  {
    name: 'Meeting Agent',
    icon: '📅',
    accent: 'bg-emerald-400',
    ask: 'Book a call with design',
    reply: 'Thursday 3 PM. Invites sent.',
    place: 'rotate-2 -translate-y-3',
    delay: 30,
  },
  {
    name: 'Report Agent',
    icon: '📊',
    accent: 'bg-sky-400',
    ask: "This week's sales report",
    reply: 'Sales up 18%. Report is ready.',
    place: '-rotate-2 translate-y-4',
    delay: 60,
  },
]
const PAUSE = 70

function MiniChat({ chat, tick }: { chat: (typeof chats)[number]; tick: number }) {
  const cycle = chat.reply.length + PAUSE
  const t = tick - chat.delay
  const pos = t < 0 ? 0 : t % cycle
  const shown = Math.min(pos, chat.reply.length)
  const typing = t >= 0 && pos < chat.reply.length

  return (
    <div className={`w-[190px] shrink-0 overflow-hidden rounded-md bg-[color:var(--c-dark)] shadow-2xl transition-transform hover:rotate-0 ${chat.place}`}>
      <div className="flex items-center gap-1.5 border-b border-white/10 px-3 py-1.5">
        <span className="text-sm">{chat.icon}</span>
        <span className="text-xs text-white/70">{chat.name}</span>
        <span className={`ml-auto h-2 w-2 rounded-full ${chat.accent} ${typing ? 'animate-pulse' : ''}`} />
      </div>
      <div className="space-y-1.5 p-3 text-xs">
        <div className="ml-auto w-fit max-w-[85%] rounded-md bg-[color:var(--c-main)] px-2 py-1 text-white">{chat.ask}</div>
        <div className="min-h-[36px] w-fit max-w-[90%] rounded-md bg-white/10 px-2 py-1 text-white">
          {chat.reply.slice(0, shown)}
          {typing && <span className="ml-0.5 inline-block h-3 w-1 animate-pulse bg-orange-400 align-middle" />}
        </div>
      </div>
    </div>
  )
}

export default function LeftDesign() {
  const { logo, icon } = useLogos()
  const active = useTick(1200) % nodes.length
  const typeTick = useTick(40)
  const c = SIZE / 2

  return (
    <div className="relative flex h-full w-full flex-col items-center justify-center overflow-hidden bg-[color:var(--c-tint)]">
      <img
        src={logo}
        alt="CSuite"
        className="pointer-events-none absolute left-6 top-5 z-10 h-[44px] w-auto select-none object-contain"
      />

      <div className="relative animate-[spin_60s_linear_infinite]" style={{ width: SIZE, height: SIZE }}>
        <svg className="absolute inset-0" viewBox={`0 0 ${SIZE} ${SIZE}`}>
          {nodes.map((_, i) => {
            const a = (i / nodes.length) * Math.PI * 2
            const x = c + Math.cos(a) * R
            const y = c + Math.sin(a) * R
            return (
              <g key={i}>
                <line x1={c} y1={c} x2={x} y2={y} stroke="var(--c-main)" strokeOpacity={i === active ? 0.75 : 0.2} strokeWidth={i === active ? 3 : 2} strokeDasharray="6 6" />
                {i === active && (
                  <circle r="6" fill="var(--c-accent)">
                    <animateMotion dur="1.2s" repeatCount="indefinite" path={`M${c},${c} L${x},${y}`} />
                  </circle>
                )}
              </g>
            )
          })}
        </svg>

        <div className="absolute left-1/2 top-1/2 flex h-24 w-24 -translate-x-1/2 -translate-y-1/2 items-center justify-center overflow-hidden rounded-full bg-white shadow-2xl ring-4 ring-[color:var(--c-main)]/25">
          <img src={icon} alt="CSuite" className="h-16 w-16 object-contain animate-[spin_60s_linear_infinite_reverse]" />
        </div>

        {nodes.map((n, i) => {
          const a = (i / nodes.length) * Math.PI * 2
          return (
            <div key={n.name} className="absolute" style={{ left: c + Math.cos(a) * R, top: c + Math.sin(a) * R, transform: 'translate(-50%, -50%)' }}>
              <div
                className={`flex animate-[spin_60s_linear_infinite_reverse] flex-col items-center rounded-xl px-3 py-2 shadow-lg transition-colors ${i === active ? 'bg-[color:var(--c-main)] text-white' : 'bg-[color:var(--c-dark)] text-white'}`}
              >
                <span className="text-xl">{n.icon}</span>
                <span className="text-xs">{n.name}</span>
              </div>
            </div>
          )
        })}
      </div>

      <div className="relative mt-6 flex gap-4">
        {chats.map((ch) => (
          <MiniChat key={ch.name} chat={ch} tick={typeTick} />
        ))}
      </div>
    </div>
  )
}

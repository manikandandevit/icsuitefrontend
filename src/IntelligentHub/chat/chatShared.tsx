import { useCallback, useEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react'
import { agentChatApi, type AgentItem, type ChatDetail, type ChatSummary } from '../../api/agentApi'
import { toast } from '../../components/Toast'
import AiIcon from '../AiIcon'

// Shared colours for all four chat designs
export const C = {
  brown: 'var(--c-text)',
  brown2: 'var(--c-dark-2)',
  tan: 'var(--c-main)',
  orange: 'var(--c-accent)',
  amber: 'var(--c-accent-2)',
  cream: 'var(--c-tint-2)',
  muted: 'rgba(var(--c-text-rgb), 0.6)',
  border: 'rgba(var(--c-text-rgb), 0.12)',
}

type Group = 'Today' | 'Yesterday' | 'Previous 7 days' | 'Older'

const groupOf = (iso: string): Group => {
  const d = new Date(iso)
  const start = new Date()
  start.setHours(0, 0, 0, 0)
  const diffDays = (start.getTime() - new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()) / 86400000
  if (diffDays <= 0) return 'Today'
  if (diffDays === 1) return 'Yesterday'
  if (diffDays < 7) return 'Previous 7 days'
  return 'Older'
}

// Browser speech recognition (Chrome / Edge). Typed loosely because it is not in TypeScript's DOM types.
type SpeechResultList = ArrayLike<{ isFinal: boolean; 0: { transcript: string } }>
type Recognition = {
  lang: string
  continuous: boolean
  interimResults: boolean
  start: () => void
  stop: () => void
  onresult: ((e: { results: SpeechResultList }) => void) | null
  onerror: ((e: { error: string }) => void) | null
  onend: (() => void) | null
}
const getRecognitionCtor = (): (new () => Recognition) | null => {
  const w = window as unknown as { SpeechRecognition?: new () => Recognition; webkitSpeechRecognition?: new () => Recognition }
  return w.SpeechRecognition || w.webkitSpeechRecognition || null
}
export const speechSupported = () => typeof window !== 'undefined' && getRecognitionCtor() !== null

const errMsg = (err: unknown, fallback: string) => (err instanceof Error ? err.message : fallback)

// All chat behaviour: history, messages, rename/delete and voice typing. Everything is saved through the API.
export function useAgentChat(agentId: string | null) {
  const [chats, setChats] = useState<ChatSummary[]>([])
  const [active, setActive] = useState<ChatDetail | null>(null)
  const [loading, setLoading] = useState(true)
  const [input, setInput] = useState('')
  const [sending, setSending] = useState(false)
  const [listening, setListening] = useState(false)
  const [search, setSearch] = useState('')
  const recognition = useRef<Recognition | null>(null)
  const inputRef = useRef('')
  inputRef.current = input

  const summaryOf = (c: ChatDetail): ChatSummary => ({ id: c.id, title: c.title, createdAt: c.createdAt, updatedAt: c.updatedAt })

  const newChat = useCallback(async () => {
    if (!agentId) return
    try {
      const chat = await agentChatApi.create(agentId)
      setChats((list) => [summaryOf(chat), ...list])
      setActive(chat)
      setInput('')
    } catch (err) {
      toast.error(errMsg(err, 'Failed to start a new chat'))
    }
  }, [agentId])

  // First load: open the latest chat, or start one (which begins with the agent's greeting)
  useEffect(() => {
    if (!agentId) {
      setLoading(false)
      return
    }
    let cancelled = false
    ;(async () => {
      try {
        const list = await agentChatApi.list(agentId)
        if (cancelled) return
        if (list.length === 0) {
          const chat = await agentChatApi.create(agentId)
          if (cancelled) return
          setChats([summaryOf(chat)])
          setActive(chat)
        } else {
          setChats(list)
          const chat = await agentChatApi.get(agentId, list[0].id)
          if (!cancelled) setActive(chat)
        }
      } catch (err) {
        toast.error(errMsg(err, 'Failed to load chats'))
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [agentId])

  useEffect(() => () => recognition.current?.stop(), [])

  const openChat = async (id: string) => {
    if (!agentId || id === active?.id) return
    try {
      setActive(await agentChatApi.get(agentId, id))
      setInput('')
    } catch (err) {
      toast.error(errMsg(err, 'Failed to open chat'))
    }
  }

  const send = async (text = input) => {
    const t = text.trim()
    if (!t || sending || !agentId || !active) return
    recognition.current?.stop()
    const chatId = active.id
    const temp = { id: `tmp-${Date.now()}`, role: 'user' as const, text: t, createdAt: new Date().toISOString() }
    setActive((c) => (c && c.id === chatId ? { ...c, messages: [...c.messages, temp] } : c))
    setInput('')
    setSending(true)
    try {
      const updated = await agentChatApi.send(agentId, chatId, t)
      setActive((c) => (c && c.id === chatId ? updated : c))
      setChats((list) => [summaryOf(updated), ...list.filter((c) => c.id !== chatId)])
    } catch (err) {
      setActive((c) => (c && c.id === chatId ? { ...c, messages: c.messages.filter((m) => m.id !== temp.id) } : c))
      setInput(t)
      toast.error(errMsg(err, 'Failed to send message'))
    } finally {
      setSending(false)
    }
  }

  const renameChat = async (id: string, title: string) => {
    const t = title.trim()
    const current = chats.find((c) => c.id === id)
    if (!agentId || !t || !current || t === current.title) return
    setChats((list) => list.map((c) => (c.id === id ? { ...c, title: t } : c)))
    try {
      const updated = await agentChatApi.rename(agentId, id, t)
      setActive((c) => (c && c.id === id ? { ...c, title: updated.title } : c))
    } catch (err) {
      setChats((list) => list.map((c) => (c.id === id ? { ...c, title: current.title } : c)))
      toast.error(errMsg(err, 'Failed to rename chat'))
    }
  }

  const deleteChat = async (id: string) => {
    if (!agentId) return
    try {
      await agentChatApi.remove(agentId, id)
      const rest = chats.filter((c) => c.id !== id)
      setChats(rest)
      toast.success('Chat deleted')
      if (active?.id === id) {
        if (rest[0]) setActive(await agentChatApi.get(agentId, rest[0].id))
        else await newChat()
      }
    } catch (err) {
      toast.error(errMsg(err, 'Failed to delete chat'))
    }
  }

  const resolveApproval = async (messageId: string, decision: 'approve' | 'reject') => {
    if (!agentId || !active || sending) return
    setSending(true)
    try {
      const updated = await agentChatApi.resolveApproval(agentId, active.id, messageId, decision)
      setActive(updated)
      toast.success(decision === 'approve' ? 'Action approved & executed' : 'Action rejected')
    } catch (err) {
      toast.error(errMsg(err, 'Failed to process approval'))
    } finally {
      setSending(false)
    }
  }

  // Voice typing: English speech is written into the input live while you talk
  const toggleMic = () => {
    if (listening) {
      recognition.current?.stop()
      return
    }
    const Ctor = getRecognitionCtor()
    if (!Ctor) {
      toast.error('Voice typing is not supported in this browser. Please use Chrome or Edge.')
      return
    }
    const rec = new Ctor()
    rec.lang = 'en-US'
    rec.continuous = true
    rec.interimResults = true
    const base = inputRef.current.trim() ? `${inputRef.current.trim()} ` : ''
    rec.onresult = (e) => {
      let transcript = ''
      for (let i = 0; i < e.results.length; i++) transcript += e.results[i][0].transcript
      setInput(base + transcript.trimStart())
    }
    rec.onerror = (e) => {
      if (e.error === 'not-allowed' || e.error === 'service-not-allowed') toast.error('Microphone access was blocked. Allow it in the browser to use voice typing.')
      else if (e.error !== 'no-speech' && e.error !== 'aborted') toast.error(`Voice typing stopped: ${e.error}`)
    }
    rec.onend = () => {
      setListening(false)
      recognition.current = null
    }
    recognition.current = rec
    try {
      rec.start()
      setListening(true)
    } catch {
      toast.error('Could not start voice typing')
    }
  }

  const filtered = chats.filter((c) => c.title.toLowerCase().includes(search.trim().toLowerCase()))
  const groups = (['Today', 'Yesterday', 'Previous 7 days', 'Older'] as const)
    .map((g) => ({ label: g, items: filtered.filter((c) => groupOf(c.updatedAt) === g) }))
    .filter((g) => g.items.length > 0)

  return { loading, chats, groups, active, openChat, input, setInput, sending, listening, search, setSearch, send, resolveApproval, newChat, renameChat, deleteChat, toggleMic }
}

export type AgentChatState = ReturnType<typeof useAgentChat>
export type DesignProps = { chat: AgentChatState; agent: AgentItem | null; agentName: string }

// Keeps the message list scrolled to the newest message
export function useAutoScroll(dep: unknown) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    ref.current?.scrollTo({ top: ref.current.scrollHeight, behavior: 'smooth' })
  }, [dep])
  return ref
}

// ---------- icons ----------
const Svg = ({ d, size = 18, stroke = 'currentColor', width = 2 }: { d: string; size?: number; stroke?: string; width?: number }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke={stroke} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={d} />
  </svg>
)

export const Icons = {
  send: (s = 18) => <Svg size={s} d="M5 12h14M13 6l6 6-6 6" />,
  sendPlane: (s = 18) => <Svg size={s} d="M22 2 11 13M22 2l-7 20-4-9-9-4 20-7Z" />,
  mic: (s = 18) => <Svg size={s} d="M12 3a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3ZM5 11a7 7 0 0 0 14 0M12 18v3" />,
  plus: (s = 18) => <Svg size={s} d="M12 5v14M5 12h14" />,
  search: (s = 16) => <Svg size={s} d="M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14ZM20 20l-3.5-3.5" />,
  chat: (s = 16) => <Svg size={s} d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12Z" />,
  trash: (s = 15) => <Svg size={s} d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" />,
  edit: (s = 14) => <Svg size={s} d="M4 20h4L19 9l-4-4L4 16v4ZM14 6l4 4" />,
  check: (s = 14) => <Svg size={s} d="m5 12 5 5 9-10" />,
  menu: (s = 18) => <Svg size={s} d="M4 6h16M4 12h16M4 18h16" />,
  back: (s = 16) => <Svg size={s} d="M15 18l-6-6 6-6" />,
  copy: (s = 14) => <Svg size={s} d="M9 9h10v10H9zM5 15V5h10" />,
  like: (s = 14) => <Svg size={s} d="M7 10v10H4V10h3Zm0 0 4-7a2 2 0 0 1 2 2v4h5a2 2 0 0 1 2 2.3l-1.2 7A2 2 0 0 1 16.8 20H7" />,
}

export function Sparkle({ size = 20, color = '#FFFFFF' }: { size?: number; color?: string }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill={color} aria-hidden="true">
      <path d="M10 3.5c.4 3.4 2.6 5.6 6 6-3.4.4-5.6 2.6-6 6-.4-3.4-2.6-5.6-6-6 3.4-.4 5.6-2.6 6-6Z" />
      <path className="ch-twinkle" d="M18 2.5c.2 1.4 1.1 2.3 2.5 2.5-1.4.2-2.3 1.1-2.5 2.5-.2-1.4-1.1-2.3-2.5-2.5 1.4-.2 2.3-1.1 2.5-2.5Z" />
      <path className="ch-twinkle ch-twinkle-2" d="M17.5 15c.25 1.7 1.3 2.75 3 3-1.7.25-2.75 1.3-3 3-.25-1.7-1.3-2.75-3-3 1.7-.25 2.75-1.3 3-3Z" />
    </svg>
  )
}

export function AgentAvatar({ size = 32, radius = 10 }: { size?: number; radius?: number }) {
  return (
    <span
      style={{
        width: size,
        height: size,
        flexShrink: 0,
        borderRadius: radius,
        backgroundImage: `linear-gradient(135deg, var(--c-dark) 0%, ${C.brown2} 100%)`,
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <AiIcon size={Math.round(size * 0.62)} />
    </span>
  )
}

export function TypingDots({ color = C.tan }: { color?: string }) {
  return (
    <span style={{ display: 'inline-flex', gap: 4, alignItems: 'center', height: 18 }} aria-label="Agent is typing">
      {[0, 1, 2].map((i) => (
        <span key={i} className="ch-dot" style={{ width: 7, height: 7, borderRadius: '50%', backgroundColor: color, animationDelay: `${i * 0.15}s` }} />
      ))}
    </span>
  )
}

// Animated bars shown while the mic is "listening"
export function Waveform({ color = C.orange, bars = 18, height = 22 }: { color?: string; bars?: number; height?: number }) {
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3, height }} aria-label="Listening">
      {Array.from({ length: bars }, (_, i) => (
        <span key={i} className="ch-bar" style={{ width: 3, height, borderRadius: 2, backgroundColor: color, animationDelay: `${(i % 6) * 0.1}s` }} />
      ))}
    </span>
  )
}

export const chatCss = `
@keyframes ch-in { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: none; } }
@keyframes ch-dot { 0%, 80%, 100% { transform: translateY(0); opacity: .4; } 40% { transform: translateY(-5px); opacity: 1; } }
@keyframes ch-bar { 0%, 100% { transform: scaleY(.25); } 50% { transform: scaleY(1); } }
@keyframes ch-ring { 0% { box-shadow: 0 0 0 0 rgba(var(--c-accent-soft-rgb),.5); } 100% { box-shadow: 0 0 0 12px rgba(var(--c-accent-soft-rgb),0); } }
@keyframes ch-twinkle { 0%, 100% { opacity: 1; transform: scale(1); } 50% { opacity: .35; transform: scale(.6); } }
@keyframes ch-float { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-6px); } }
.ch-in { animation: ch-in .3s cubic-bezier(.2,.7,.2,1); }
.ch-dot { animation: ch-dot 1s infinite ease-in-out; }
.ch-bar { transform-origin: center; animation: ch-bar .9s infinite ease-in-out; }
.ch-ring { animation: ch-ring 1.2s infinite; }
.ch-twinkle { transform-box: fill-box; transform-origin: center; animation: ch-twinkle 2.4s ease-in-out infinite; }
.ch-twinkle-2 { animation-delay: 1.2s; }
.ch-float { animation: ch-float 4s ease-in-out infinite; }
.ch-hist { transition: background-color .15s, color .15s; }
.ch-hist .ch-del { opacity: 0; transition: opacity .15s; }
.ch-hist:hover .ch-del { opacity: 1; }
.ch-btn { transition: transform .15s, filter .15s, background-color .15s; }
.ch-btn:hover:not(:disabled) { transform: translateY(-1px); filter: brightness(1.08); }
.ch-btn:disabled { opacity: .45; cursor: not-allowed; }
.ch-chip { transition: border-color .15s, background-color .15s, transform .15s; }
.ch-chip:hover { transform: translateY(-2px); border-color: ${C.orange} !important; }
.ch-scroll::-webkit-scrollbar { width: 6px; } .ch-scroll::-webkit-scrollbar-thumb { background: rgba(var(--c-text-rgb),.2); border-radius: 3px; }
.ch-input::placeholder { color: rgba(var(--c-text-rgb),.45); }
.ch-input-dark::placeholder { color: rgba(255,255,255,.5); }
@media (prefers-reduced-motion: reduce) {
  .ch-in, .ch-dot, .ch-bar, .ch-ring, .ch-twinkle, .ch-float { animation: none; }
}
`

export const roundBtn = (bg: string, color: string, size = 40): CSSProperties => ({
  width: size,
  height: size,
  flexShrink: 0,
  borderRadius: '50%',
  border: 'none',
  backgroundColor: bg,
  color,
  cursor: 'pointer',
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  padding: 0,
})

// Enter sends, Shift+Enter makes a new line
export const enterToSend = (send: () => void) => (e: KeyboardEvent) => {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault()
    send()
  }
}

import { useEffect, useState } from 'react'
import { agentSources } from './agentSteps'

const TYPE_MS = 70
const DELETE_MS = 35
const HOLD_MS = 1400

const reducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

// Types each source type an agent can use, waits, deletes it, then moves to the next one
function TypingAgent() {
  const [index, setIndex] = useState(0)
  const [text, setText] = useState('')
  const [deleting, setDeleting] = useState(false)

  const full = agentSources[index].label

  useEffect(() => {
    if (reducedMotion()) {
      setText(full)
      const t = setTimeout(() => setIndex((i) => (i + 1) % agentSources.length), 2500)
      return () => clearTimeout(t)
    }

    let t: ReturnType<typeof setTimeout>
    if (!deleting && text === full) {
      t = setTimeout(() => setDeleting(true), HOLD_MS)
    } else if (deleting && text === '') {
      setDeleting(false)
      setIndex((i) => (i + 1) % agentSources.length)
    } else {
      t = setTimeout(
        () => setText(deleting ? full.slice(0, text.length - 1) : full.slice(0, text.length + 1)),
        deleting ? DELETE_MS : TYPE_MS,
      )
    }
    return () => clearTimeout(t)
  }, [text, deleting, full])

  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
      <span
        key={index}
        className="ih-pop"
        style={{
          width: 30,
          height: 30,
          borderRadius: 6,
          backgroundColor: '#FFFFFF',
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          boxShadow: '0 4px 10px rgba(0, 0, 0, 0.25)',
        }}
      >
        {agentSources[index].icon(20)}
      </span>
      <span style={{ color: 'var(--c-accent-2)', fontWeight: 700 }}>
        {text}
        <span className="ih-caret" aria-hidden="true">
          |
        </span>
      </span>
    </span>
  )
}

export default TypingAgent

import { useEffect, useState } from 'react'

export type ToastType = 'success' | 'error' | 'info'

type ToastItem = {
  id: number
  type: ToastType
  message: string
}

type Listener = (item: ToastItem) => void

let nextId = 1
const listeners = new Set<Listener>()

function emit(type: ToastType, message: string) {
  if (!message) return
  const item: ToastItem = { id: nextId++, type, message }
  listeners.forEach((fn) => fn(item))
}

export const toast = {
  success: (message: string) => emit('success', message),
  error: (message: string) => emit('error', message),
  info: (message: string) => emit('info', message),
}

const ACCENT: Record<ToastType, string> = {
  success: 'var(--c-toast-success)',
  error: 'var(--c-toast-error)',
  info: 'var(--c-toast-info)',
}

export function ToastContainer() {
  const [items, setItems] = useState<ToastItem[]>([])

  useEffect(() => {
    const onToast: Listener = (item) => {
      setItems((prev) => [...prev, item])
      setTimeout(() => {
        setItems((prev) => prev.filter((t) => t.id !== item.id))
      }, 3500)
    }
    listeners.add(onToast)
    return () => {
      listeners.delete(onToast)
    }
  }, [])

  if (items.length === 0) return null

  return (
    <div
      aria-live="polite"
      style={{
        position: 'fixed',
        top: 20,
        right: 20,
        zIndex: 9999,
        display: 'flex',
        flexDirection: 'column',
        gap: 10,
        maxWidth: 360,
        width: 'calc(100vw - 40px)',
        pointerEvents: 'none',
      }}
    >
      {items.map((item) => (
        <div
          key={item.id}
          role="alert"
          style={{
            pointerEvents: 'auto',
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            minHeight: 48,
            padding: '10px 14px',
            borderRadius: 8,
            backgroundColor: 'var(--c-toast)',
            color: 'var(--c-toast-ink)',
            border: '1px solid color-mix(in srgb, var(--c-toast-ink) 12%, transparent)',
            borderLeft: `4px solid ${ACCENT[item.type]}`,
            boxShadow: '0 10px 25px rgba(var(--c-dark-rgb), 0.14)',
            fontSize: 13,
            fontWeight: 600,
          }}
        >
          <span
            style={{
              width: 8,
              height: 8,
              borderRadius: '50%',
              backgroundColor: ACCENT[item.type],
              flexShrink: 0,
            }}
          />
          <span style={{ flex: 1, lineHeight: 1.35 }}>{item.message}</span>
          <button
            type="button"
            aria-label="Close notification"
            onClick={() => setItems((prev) => prev.filter((t) => t.id !== item.id))}
            style={{
              border: 0,
              background: 'transparent',
              color: 'var(--c-toast-ink)',
              cursor: 'pointer',
              fontSize: 16,
              lineHeight: 1,
              padding: '0 2px',
              opacity: 0.75,
            }}
          >
            ×
          </button>
        </div>
      ))}
    </div>
  )
}

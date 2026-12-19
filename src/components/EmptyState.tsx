import type { ReactNode } from 'react'

type Props = { children: ReactNode; error?: boolean }

// "Nothing found" or "Loading" message in the middle of the free space of its parent.
// The parent has to be a flex column to let it grow.
function EmptyState({ children, error }: Props) {
  return (
    <div
      role="status"
      style={{
        flex: '1 0 auto',
        minHeight: 160,
        boxSizing: 'border-box',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 20,
        textAlign: 'center',
        fontSize: 14,
        color: error ? '#C62828' : 'rgba(var(--c-text-rgb), 0.65)',
      }}
    >
      <div style={{ maxWidth: 560 }}>{children}</div>
    </div>
  )
}

export default EmptyState

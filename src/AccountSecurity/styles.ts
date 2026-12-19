import type { CSSProperties } from 'react'

export const BROWN = 'var(--c-text)'
export const ORANGE = 'var(--c-accent)'
export const MUTED = 'rgba(var(--c-text-rgb), 0.6)'

export const card: CSSProperties = {
  backgroundColor: 'var(--c-card)',
  border: '1px solid rgba(var(--c-text-rgb), 0.12)',
  borderRadius: 6,
  padding: 24,
  display: 'flex',
  flexDirection: 'column',
  gap: 16,
  boxSizing: 'border-box',
}

export const cardTitle: CSSProperties = {
  margin: 0,
  fontSize: 16,
  fontWeight: 700,
  color: BROWN,
}

export const cardText: CSSProperties = {
  margin: 0,
  fontSize: 13,
  lineHeight: 1.5,
  color: MUTED,
}

export const primaryButton = (disabled = false): CSSProperties => ({
  height: 42,
  padding: '0 20px',
  border: 0,
  borderRadius: 4,
  fontSize: 14,
  fontWeight: 600,
  color: '#FFFFFF',
  backgroundColor: 'var(--c-button)',
  cursor: disabled ? 'not-allowed' : 'pointer',
  opacity: disabled ? 0.5 : 1,
})

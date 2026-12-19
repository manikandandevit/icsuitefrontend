import { useState } from 'react'
import { BROWN } from './styles'

type Props = {
  id: string
  label: string
  value: string
  onChange: (value: string) => void
  error?: string
}

// Password input with a lock icon and a Show / Hide button
function PasswordField({ id, label, value, onChange, error }: Props) {
  const [show, setShow] = useState(false)

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
      <label htmlFor={id} style={{ fontSize: 13, fontWeight: 500, color: BROWN }}>
        {label}
      </label>
      <div style={{ position: 'relative' }}>
        <svg
          viewBox="0 0 24 24"
          fill="rgba(var(--c-text-rgb), 0.55)"
          aria-hidden="true"
          style={{ position: 'absolute', left: 12, top: '50%', width: 18, height: 18, transform: 'translateY(-50%)', pointerEvents: 'none' }}
        >
          <path fillRule="evenodd" clipRule="evenodd" d="M12 1.5a5.25 5.25 0 0 0-5.25 5.25v3a3 3 0 0 0-3 3v6.75a3 3 0 0 0 3 3h10.5a3 3 0 0 0 3-3v-6.75a3 3 0 0 0-3-3v-3c0-2.9-2.35-5.25-5.25-5.25Zm3.75 8.25v-3a3.75 3.75 0 1 0-7.5 0v3h7.5Z" />
        </svg>
        <input
          id={id}
          type={show ? 'text' : 'password'}
          autoComplete="new-password"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          style={{
            height: 44,
            width: '100%',
            boxSizing: 'border-box',
            padding: '0 64px 0 40px',
            border: `1px solid ${error ? '#C62828' : 'rgba(var(--c-text-rgb), 0.25)'}`,
            borderRadius: 4,
            fontSize: 14,
            color: BROWN,
            outline: 'none',
          }}
        />
        <button
          type="button"
          onClick={() => setShow((s) => !s)}
          style={{
            position: 'absolute',
            right: 10,
            top: '50%',
            transform: 'translateY(-50%)',
            border: 0,
            background: 'transparent',
            cursor: 'pointer',
            fontSize: 12,
            fontWeight: 600,
            color: 'rgba(var(--c-text-rgb), 0.7)',
          }}
        >
          {show ? 'Hide' : 'Show'}
        </button>
      </div>
      {error && <span style={{ fontSize: 12, color: '#C62828' }}>{error}</span>}
    </div>
  )
}

export default PasswordField

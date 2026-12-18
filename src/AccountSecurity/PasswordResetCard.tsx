import { useState, type FormEvent } from 'react'
import PasswordField from './PasswordField'
import { ORANGE, card, cardTitle, cardText, primaryButton } from './styles'
import { authApi } from '../api/authApi'
import { toast } from '../components/Toast'

const MIN_LENGTH = 8

// Card 2: change password connected to backend
function PasswordResetCard() {
  const [current, setCurrent] = useState('')
  const [next, setNext] = useState('')
  const [confirm, setConfirm] = useState('')
  const [saving, setSaving] = useState(false)

  const newError =
    next && next.length < MIN_LENGTH
      ? `Use at least ${MIN_LENGTH} characters`
      : next && next === current
        ? 'New password must be different from the current one'
        : undefined
  const confirmError = confirm && confirm !== next ? 'Passwords do not match' : undefined
  const canSubmit = Boolean(current && next && confirm && !newError && !confirmError && !saving)

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (!canSubmit) return
    setSaving(true)
    try {
      await authApi.changePassword(current, next)
      toast.success('Password updated successfully')
      setCurrent('')
      setNext('')
      setConfirm('')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to update password')
    } finally {
      setSaving(false)
    }
  }

  const edit = (setter: (v: string) => void) => (v: string) => {
    setter(v)
  }

  return (
    <form style={card} onSubmit={handleSubmit} autoComplete="off">
      <div style={{ display: 'flex', gap: 12 }}>
        <span
          style={{
            width: 40,
            height: 40,
            flexShrink: 0,
            borderRadius: '50%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: 'rgba(var(--c-accent-soft-rgb), 0.12)',
          }}
        >
          <svg viewBox="0 0 24 24" fill={ORANGE} aria-hidden="true" style={{ width: 20, height: 20 }}>
            <path d="M12.65 10A5.99 5.99 0 0 0 7 6a6 6 0 1 0 5.65 8H17v4h4v-4h2v-4H12.65ZM7 14a2 2 0 1 1 0-4 2 2 0 0 1 0 4Z" />
          </svg>
        </span>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
          <h2 style={cardTitle}>Reset password</h2>
          <p style={cardText}>Enter your current password, then choose a new one.</p>
        </div>
      </div>

      <PasswordField id="current-password" label="Current password" value={current} onChange={edit(setCurrent)} />
      <PasswordField id="new-password" label="New password" value={next} onChange={edit(setNext)} error={newError} />
      <PasswordField
        id="confirm-password"
        label="Confirm password"
        value={confirm}
        onChange={edit(setConfirm)}
        error={confirmError}
      />

      <button type="submit" disabled={!canSubmit} style={{ ...primaryButton(!canSubmit), alignSelf: 'flex-start' }}>
        {saving ? 'Updating...' : 'Update password'}
      </button>
    </form>
  )
}

export default PasswordResetCard

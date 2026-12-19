import { useEffect, useState } from 'react'
import QRCode from 'qrcode'
import { BROWN, ORANGE, MUTED, card, cardTitle, cardText, primaryButton } from './styles'
import { buildOtpAuthUrl, generateSecret, verifyCode } from './totp'
import { authApi, getStoredUser } from '../api/authApi'
import { toast } from '../components/Toast'

// Card 1: turn on/off two-factor authentication, persisted in backend.
function TwoFactorCard() {
  const stored = getStoredUser()
  const [userEmail, setUserEmail] = useState(stored?.email || 'user@csuite.com')
  const [enabled, setEnabled] = useState(Boolean(stored?.twoFactorEnabled))
  const [code, setCode] = useState('')
  const [verified, setVerified] = useState(Boolean(stored?.twoFactorEnabled))
  const [secret, setSecret] = useState('')
  const [qrUrl, setQrUrl] = useState('')
  const [error, setError] = useState('')
  const [checking, setChecking] = useState(false)

  useEffect(() => {
    authApi
      .getMe()
      .then((user) => {
        setUserEmail(user.email)
        setEnabled(user.twoFactorEnabled)
        setVerified(user.twoFactorEnabled)
      })
      .catch(() => {})
  }, [])

  const toggle = async () => {
    const turningOn = !enabled
    setEnabled(turningOn)
    setCode('')
    setVerified(false)
    setError('')
    setQrUrl('')
    setSecret('')
    if (!turningOn) {
      try {
        await authApi.disableTwoFactor()
        toast.success('Two-factor authentication disabled')
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Failed to disable 2FA')
      }
      return
    }

    const newSecret = generateSecret()
    setSecret(newSecret)
    const url = buildOtpAuthUrl(newSecret, userEmail)
    const dataUrl = await QRCode.toDataURL(url, {
      width: 240,
      margin: 1,
      color: { dark: '#0b1f4d', light: '#FFFFFF' },
    })
    setQrUrl(dataUrl)
  }

  const verify = async () => {
    setChecking(true)
    const ok = await verifyCode(secret, code)
    if (ok) {
      try {
        await authApi.enableTwoFactor(secret)
        setVerified(true)
        setError('')
        toast.success('Two-factor authentication enabled')
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Failed to save 2FA'
        setError(msg)
        toast.error(msg)
      }
    } else {
      const msg = 'Wrong code. Check the app and try again.'
      setError(msg)
      toast.error(msg)
    }
    setChecking(false)
  }

  return (
    <div style={card}>
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 16 }}>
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
              <path d="M12 1.5 3.75 4.88v6.07c0 5.1 3.52 9.86 8.25 11.05 4.73-1.19 8.25-5.95 8.25-11.05V4.88L12 1.5Zm-1.2 14.7-3.6-3.6 1.4-1.4 2.2 2.2 5-5 1.4 1.4-6.4 6.4Z" />
            </svg>
          </span>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <h2 style={cardTitle}>Two-factor authentication (2FA)</h2>
            <p style={cardText}>
              Add an extra step when you log in. After your password, you enter a 6-digit code from an
              authenticator app like Google Authenticator or Microsoft Authenticator.
            </p>
          </div>
        </div>

        {/* On / off switch */}
        <button
          type="button"
          role="switch"
          aria-checked={enabled}
          aria-label="Enable two-factor authentication"
          onClick={toggle}
          style={{
            position: 'relative',
            width: 46,
            height: 26,
            flexShrink: 0,
            border: 0,
            borderRadius: 999,
            cursor: 'pointer',
            backgroundColor: enabled ? 'var(--c-button-2)' : 'rgba(var(--c-text-rgb), 0.25)',
            transition: 'background-color 0.2s',
          }}
        >
          <span
            style={{
              position: 'absolute',
              top: 3,
              left: enabled ? 23 : 3,
              width: 20,
              height: 20,
              borderRadius: '50%',
              backgroundColor: '#FFFFFF',
              boxShadow: '0 1px 3px rgba(0, 0, 0, 0.3)',
              transition: 'left 0.2s',
            }}
          />
        </button>
      </div>

      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          fontSize: 13,
          fontWeight: 600,
          color: verified ? '#2E7D32' : enabled ? ORANGE : MUTED,
        }}
      >
        <span style={{ width: 8, height: 8, borderRadius: '50%', backgroundColor: 'currentColor' }} />
        {verified ? '2FA is on' : enabled ? 'Setup in progress' : '2FA is off'}
      </div>

      {/* Setup steps, shown after turning the switch on */}
      {enabled && !verified && (
        <div
          style={{
            display: 'flex',
            gap: 20,
            padding: 16,
            borderRadius: 4,
            backgroundColor: 'rgba(var(--c-text-rgb), 0.04)',
            flexWrap: 'wrap',
          }}
        >
          {/* QR code to scan with the authenticator app */}
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
            <div
              style={{
                width: 140,
                height: 140,
                flexShrink: 0,
                borderRadius: 4,
                border: '1px solid rgba(var(--c-text-rgb), 0.15)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 12,
                color: MUTED,
                backgroundColor: '#FFFFFF',
                overflow: 'hidden',
              }}
            >
              {qrUrl ? (
                <img src={qrUrl} alt="2FA QR code" style={{ width: 140, height: 140 }} />
              ) : (
                'Loading...'
              )}
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, flex: 1, minWidth: 180 }}>
            <p style={{ ...cardText, color: BROWN }}>
              1. Scan the QR code with your authenticator app.
              <br />
              2. Enter the 6-digit code it shows.
            </p>
            <p style={{ ...cardText, fontSize: 12 }}>
              Can't scan? Enter this key in the app:
              <br />
              <code style={{ fontSize: 12, fontWeight: 600, color: BROWN, wordBreak: 'break-all' }}>{secret}</code>
            </p>
            <input
              inputMode="numeric"
              maxLength={6}
              placeholder="000000"
              value={code}
              onChange={(e) => {
                setCode(e.target.value.replace(/\D/g, ''))
                setError('')
              }}
              style={{
                height: 42,
                width: '100%',
                maxWidth: 200,
                padding: '0 12px',
                boxSizing: 'border-box',
                border: '1px solid rgba(var(--c-text-rgb), 0.25)',
                borderRadius: 4,
                fontSize: 18,
                letterSpacing: 6,
                color: BROWN,
                outline: 'none',
              }}
            />
            {error && <span style={{ fontSize: 12, color: '#C62828' }}>{error}</span>}
            <button
              type="button"
              disabled={code.length !== 6 || checking}
              onClick={verify}
              style={{ ...primaryButton(code.length !== 6 || checking), alignSelf: 'flex-start' }}
            >
              {checking ? 'Checking...' : 'Verify and turn on'}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

export default TwoFactorCard

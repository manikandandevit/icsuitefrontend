import { useEffect, useRef, useState, type ChangeEvent, type CSSProperties, type ReactNode } from 'react'
import AppLayout from '../Layout/AppLayout'
import { authApi, getStoredUser, type AuthUser } from '../api/authApi'
import { toast } from '../components/Toast'

function resizeImageToDataUrl(file: File, maxSize = 512): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = () => reject(new Error('Failed to read image file'))
    reader.onload = () => {
      const img = new Image()
      img.onerror = () => reject(new Error('Invalid image file'))
      img.onload = () => {
        const scale = Math.min(1, maxSize / Math.max(img.width, img.height))
        const w = Math.max(1, Math.round(img.width * scale))
        const h = Math.max(1, Math.round(img.height * scale))
        const canvas = document.createElement('canvas')
        canvas.width = w
        canvas.height = h
        const ctx = canvas.getContext('2d')
        if (!ctx) return reject(new Error('Canvas not supported'))
        ctx.drawImage(img, 0, 0, w, h)
        resolve(canvas.toDataURL('image/jpeg', 0.9))
      }
      img.src = reader.result as string
    }
    reader.readAsDataURL(file)
  })
}

const BROWN = 'var(--c-text)'
const ORANGE = 'var(--c-accent)'

const COUNTRY_CODES = [
  { label: 'India (+91)', code: '+91' },
  { label: 'USA (+1)', code: '+1' },
  { label: 'UK (+44)', code: '+44' },
  { label: 'UAE (+971)', code: '+971' },
  { label: 'Singapore (+65)', code: '+65' },
  { label: 'Malaysia (+60)', code: '+60' },
  { label: 'Saudi Arabia (+966)', code: '+966' },
  { label: 'Australia (+61)', code: '+61' },
  { label: 'Germany (+49)', code: '+49' },
]

function splitMobileNumber(full: string): { code: string; number: string } {
  const trimmed = (full || '').trim()
  if (!trimmed) return { code: '+91', number: '' }
  const match = COUNTRY_CODES.find((c) => trimmed.startsWith(c.code))
  if (match) {
    return { code: match.code, number: trimmed.slice(match.code.length).trim() }
  }
  const generic = trimmed.match(/^(\+\d{1,4})\s*(.*)$/)
  if (generic) return { code: generic[1], number: generic[2] }
  return { code: '+91', number: trimmed }
}

const formatDate = (iso: string | null) =>
  iso
    ? new Date(iso).toLocaleString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
    : '—'

function Badge({ children, good = true }: { children: ReactNode; good?: boolean }) {
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 6,
        padding: '3px 10px',
        borderRadius: 999,
        fontSize: 12,
        fontWeight: 600,
        color: good ? '#2E7D32' : '#C62828',
        backgroundColor: good ? 'rgba(46, 125, 50, 0.10)' : 'rgba(198, 40, 40, 0.10)',
      }}
    >
      <span style={{ width: 6, height: 6, borderRadius: '50%', backgroundColor: 'currentColor' }} />
      {children}
    </span>
  )
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
      <span style={{ fontSize: 12, fontWeight: 500, color: 'rgba(var(--c-text-rgb), 0.55)' }}>{label}</span>
      <span style={{ fontSize: 14, fontWeight: 600, color: BROWN, wordBreak: 'break-word' }}>{children}</span>
    </div>
  )
}

const card: CSSProperties = {
  backgroundColor: 'var(--c-card)',
  border: '1px solid rgba(var(--c-text-rgb), 0.12)',
  borderRadius: 6,
  padding: 24,
}

const cardTitle: CSSProperties = {
  margin: '0 0 20px',
  fontSize: 15,
  fontWeight: 600,
  color: BROWN,
}

const grid: CSSProperties = {
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))',
  gap: 20,
}

function Profile() {
  const [user, setUser] = useState<AuthUser | null>(() => getStoredUser())
  const [error, setError] = useState('')
  const [editing, setEditing] = useState(false)
  const [userNameInput, setUserNameInput] = useState('')
  const [countryCode, setCountryCode] = useState('+91')
  const [mobileInput, setMobileInput] = useState('')
  const [imageInput, setImageInput] = useState('')
  const [saving, setSaving] = useState(false)
  const [previewOpen, setPreviewOpen] = useState(false)
  const [countryOpen, setCountryOpen] = useState(false)
  const countryRef = useRef<HTMLDivElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    authApi
      .getMe()
      .then((me) => {
        setUser(me)
        if (!me.isProfileCompleted) {
          const parsed = splitMobileNumber(me.mobileNumber || '')
          setUserNameInput(me.userName)
          setCountryCode(parsed.code)
          setMobileInput(parsed.number)
          setImageInput(me.profileImage || '')
          setEditing(true)
        }
      })
      .catch((err) => {
        const msg = err instanceof Error ? err.message : 'Failed to load profile'
        setError(msg)
        toast.error(msg)
      })
  }, [])

  useEffect(() => {
    if (!countryOpen) return
    const onClick = (e: MouseEvent) => {
      if (!countryRef.current?.contains(e.target as Node)) setCountryOpen(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setCountryOpen(false)
    }
    document.addEventListener('mousedown', onClick)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onClick)
      document.removeEventListener('keydown', onKey)
    }
  }, [countryOpen])

  if (!user) {
    return (
      <AppLayout title="Profile">
        <div style={{ padding: 32, color: error ? '#C62828' : BROWN }}>
          {error || 'Loading profile...'}
        </div>
      </AppLayout>
    )
  }

  const startEdit = () => {
    const parsed = splitMobileNumber(user.mobileNumber || '')
    setUserNameInput(user.userName)
    setCountryCode(parsed.code)
    setMobileInput(parsed.number)
    setImageInput(user.profileImage || '')
    setEditing(true)
  }

  const cancelEdit = () => {
    setEditing(false)
  }

  const handleImagePick = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    try {
      const dataUrl = await resizeImageToDataUrl(file)
      setImageInput(dataUrl)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not process image')
    } finally {
      e.target.value = ''
    }
  }

  const handleSave = async () => {
    const digits = mobileInput.trim()
    if (!user.isProfileCompleted && !digits) {
      toast.error('Mobile number is required to complete your profile')
      return
    }
    setSaving(true)
    const fullMobile = digits ? `${countryCode} ${digits}` : ''
    const wasIncomplete = !user.isProfileCompleted
    try {
      const updated = await authApi.updateProfile({
        userName: userNameInput.trim(),
        mobileNumber: fullMobile,
        profileImage: imageInput,
      })
      setUser(updated)
      setEditing(false)
      if (wasIncomplete && updated.isProfileCompleted) {
        toast.success('Profile completed! Redirecting to Command Center...')
        setTimeout(() => {
          window.location.href = '/command-center'
        }, 800)
      } else {
        toast.success('Profile updated successfully')
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to update profile')
    } finally {
      setSaving(false)
    }
  }

  const activeImage = editing ? imageInput : user.profileImage
  const initial = user.userName.charAt(0).toUpperCase()

  return (
    <AppLayout title="Profile">
      <div style={{ padding: 32, display: 'flex', flexDirection: 'column', gap: 20, width: '100%', boxSizing: 'border-box' }}>
        {!user.isProfileCompleted && (
          <div
            style={{
              padding: '12px 16px',
              borderRadius: 6,
              backgroundColor: 'rgba(var(--c-main-rgb), 0.22)',
              border: '1px solid rgba(var(--c-text-rgb), 0.25)',
              color: BROWN,
              fontSize: 13,
              fontWeight: 600,
            }}
          >
            Welcome! Please complete your required profile details (User name &amp; Mobile number) and save to continue.
          </div>
        )}

        {/* Header: picture, name, email, type */}
        <div style={{ ...card, display: 'flex', alignItems: 'center', gap: 24 }}>
          {activeImage ? (
            <img
              src={activeImage}
              alt={user.userName}
              title="Click to view full image"
              onClick={() => setPreviewOpen(true)}
              style={{
                width: 96,
                height: 96,
                borderRadius: '50%',
                objectFit: 'cover',
                objectPosition: 'top center',
                border: `3px solid ${ORANGE}`,
                boxShadow: '0 4px 12px rgba(var(--c-dark-rgb), 0.18)',
                cursor: 'pointer',
                flexShrink: 0,
              }}
            />
          ) : (
            <div
              style={{
                width: 96,
                height: 96,
                borderRadius: '50%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 34,
                fontWeight: 700,
                color: '#FFFFFF',
                backgroundImage: 'linear-gradient(145deg, var(--c-accent-2), var(--c-accent))',
                boxShadow: '0 4px 12px rgba(var(--c-dark-rgb), 0.18)',
                flexShrink: 0,
              }}
            >
              {initial}
            </div>
          )}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <span style={{ fontSize: 18, fontWeight: 700, color: BROWN, textTransform: 'capitalize' }}>
              {user.userName}
            </span>
            <span style={{ fontSize: 14, color: 'rgba(var(--c-text-rgb), 0.7)' }}>{user.email}</span>
            <span
              style={{
                alignSelf: 'flex-start',
                padding: '3px 10px',
                borderRadius: 999,
                fontSize: 12,
                fontWeight: 600,
                color: '#FFFFFF',
                backgroundColor: 'var(--c-dark)',
              }}
            >
              {user.typeofUser}
            </span>
          </div>
        </div>

        {/* Account details */}
        <div style={card}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
            <h2 style={{ ...cardTitle, margin: 0 }}>Account details</h2>
            {!editing ? (
              <button
                type="button"
                onClick={startEdit}
                style={{
                  padding: '6px 14px',
                  borderRadius: 4,
                  border: `1px solid ${BROWN}`,
                  backgroundColor: 'transparent',
                  color: BROWN,
                  fontSize: 13,
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                Edit
              </button>
            ) : (
              <div style={{ display: 'flex', gap: 8 }}>
                {user.isProfileCompleted && (
                  <button
                    type="button"
                    onClick={cancelEdit}
                    disabled={saving}
                    style={{
                      padding: '6px 14px',
                      borderRadius: 4,
                      border: '1px solid rgba(var(--c-text-rgb), 0.25)',
                      backgroundColor: 'transparent',
                      color: BROWN,
                      fontSize: 13,
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    Cancel
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleSave}
                  disabled={saving}
                  style={{
                    padding: '6px 14px',
                    borderRadius: 4,
                    border: 0,
                    backgroundColor: 'var(--c-button)',
                    color: 'var(--c-button-ink)',
                    fontSize: 13,
                    fontWeight: 600,
                    cursor: 'pointer',
                    opacity: saving ? 0.6 : 1,
                  }}
                >
                  {saving ? 'Saving...' : 'Save'}
                </button>
              </div>
            )}
          </div>

          <div style={grid}>
            <Field label="User name">
              {editing ? (
                <input
                  type="text"
                  value={userNameInput}
                  onChange={(e) => setUserNameInput(e.target.value)}
                  style={{
                    height: 36,
                    padding: '0 10px',
                    borderRadius: 4,
                    border: '1px solid rgba(var(--c-text-rgb), 0.3)',
                    fontSize: 14,
                    fontWeight: 600,
                    color: BROWN,
                    outline: 'none',
                  }}
                />
              ) : (
                <span style={{ textTransform: 'capitalize' }}>{user.userName}</span>
              )}
            </Field>
            <Field label="Mobile number">
              {editing ? (
                <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                  <div ref={countryRef} style={{ position: 'relative' }}>
                    <button
                      type="button"
                      aria-haspopup="listbox"
                      aria-expanded={countryOpen}
                      onClick={() => setCountryOpen((o) => !o)}
                      style={{
                        height: 36,
                        minWidth: 112,
                        padding: '0 8px',
                        borderRadius: 4,
                        border: '1px solid rgba(var(--c-text-rgb), 0.3)',
                        backgroundColor: 'var(--c-card)',
                        fontSize: 13,
                        fontWeight: 600,
                        color: BROWN,
                        cursor: 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 6,
                      }}
                    >
                      <span>{COUNTRY_CODES.find((c) => c.code === countryCode)?.label || countryCode}</span>
                      <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" style={{ width: 15, height: 15, opacity: 0.65 }}>
                        <path d="M7 10l5 5 5-5H7Z" />
                      </svg>
                    </button>

                    {countryOpen && (
                      <div
                        role="listbox"
                        style={{
                          position: 'absolute',
                          top: 40,
                          left: 0,
                          zIndex: 50,
                          width: 175,
                          maxHeight: 210,
                          overflowY: 'auto',
                          padding: 6,
                          backgroundColor: 'var(--c-card)',
                          borderRadius: 6,
                          border: '1px solid rgba(var(--c-text-rgb), 0.14)',
                          boxShadow: '0 10px 25px rgba(0, 0, 0, 0.16)',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: 2,
                        }}
                      >
                        {COUNTRY_CODES.map((c) => {
                          const selected = countryCode === c.code
                          return (
                            <button
                              key={c.label}
                              type="button"
                              role="option"
                              aria-selected={selected}
                              onClick={() => {
                                setCountryCode(c.code)
                                setCountryOpen(false)
                              }}
                              className="transition-colors hover:bg-[color:var(--c-text)]/[0.06]"
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                width: '100%',
                                padding: '7px 10px',
                                border: 0,
                                borderRadius: 4,
                                cursor: 'pointer',
                                fontSize: 12,
                                fontWeight: selected ? 600 : 500,
                                color: BROWN,
                                backgroundColor: selected ? 'rgba(var(--c-main-rgb), 0.25)' : 'transparent',
                                textAlign: 'left',
                              }}
                            >
                              <span>{c.label}</span>
                              {selected && (
                                <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" style={{ width: 13, height: 13 }}>
                                  <path d="M9 16.17 4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41L9 16.17Z" />
                                </svg>
                              )}
                            </button>
                          )
                        })}
                      </div>
                    )}
                  </div>
                  <input
                    type="tel"
                    inputMode="numeric"
                    placeholder="Enter mobile number"
                    value={mobileInput}
                    onChange={(e) => setMobileInput(e.target.value.replace(/\D/g, ''))}
                    style={{
                      height: 36,
                      flex: 1,
                      minWidth: 110,
                      padding: '0 10px',
                      borderRadius: 4,
                      border: '1px solid rgba(var(--c-text-rgb), 0.3)',
                      fontSize: 14,
                      fontWeight: 600,
                      color: BROWN,
                      outline: 'none',
                    }}
                  />
                </div>
              ) : (
                user.mobileNumber || 'Not added'
              )}
            </Field>
            <Field label="Email">{user.email}</Field>
            <Field label="Profile image">
              {editing ? (
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                  {imageInput ? (
                    <img
                      src={imageInput}
                      alt={user.userName}
                      style={{
                        width: 40,
                        height: 40,
                        borderRadius: '50%',
                        objectFit: 'cover',
                        border: `2px solid ${ORANGE}`,
                      }}
                    />
                  ) : null}
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleImagePick}
                    style={{ display: 'none' }}
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    style={{
                      padding: '5px 10px',
                      borderRadius: 4,
                      border: `1px solid ${BROWN}`,
                      backgroundColor: 'transparent',
                      color: BROWN,
                      fontSize: 12,
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    {imageInput ? 'Change' : 'Upload'}
                  </button>
                  {imageInput && (
                    <button
                      type="button"
                      onClick={() => setImageInput('')}
                      style={{
                        padding: '5px 10px',
                        borderRadius: 4,
                        border: '1px solid rgba(198, 40, 40, 0.35)',
                        backgroundColor: 'transparent',
                        color: '#C62828',
                        fontSize: 12,
                        fontWeight: 600,
                        cursor: 'pointer',
                      }}
                    >
                      Remove
                    </button>
                  )}
                </div>
              ) : user.profileImage ? (
                <img
                  src={user.profileImage}
                  alt={user.userName}
                  title="Click to view full image"
                  onClick={() => setPreviewOpen(true)}
                  style={{
                    width: 48,
                    height: 48,
                    borderRadius: '50%',
                    objectFit: 'cover',
                    objectPosition: 'top center',
                    border: `2px solid ${ORANGE}`,
                    cursor: 'pointer',
                  }}
                />
              ) : (
                'Not uploaded'
              )}
            </Field>
            <Field label="Type of user">{user.typeofUser}</Field>
            <Field label="Role">
              {typeof user.role === 'object' && user.role ? user.role.name : '—'}
            </Field>
            <Field label="Account status">
              <Badge good={user.isActive}>{user.isActive ? 'Active' : 'Inactive'}</Badge>
            </Field>
            <Field label="Created at">{formatDate(user.createdAt)}</Field>
            <Field label="Last login at">{formatDate(user.lastLoginAt)}</Field>
          </div>
        </div>

        {/* Last login meta */}
        <div style={card}>
          <h2 style={cardTitle}>Last login details</h2>
          <div style={grid}>
            <Field label="IP address">{user.lastLoginMeta?.ip || '—'}</Field>
            <Field label="Device">{user.lastLoginMeta?.device || '—'}</Field>
            <Field label="Browser">{user.lastLoginMeta?.browser || '—'}</Field>
            <Field label="Location">{user.lastLoginMeta?.location || '—'}</Field>
          </div>
        </div>
      </div>

      {previewOpen && activeImage && (
        <div
          onClick={() => setPreviewOpen(false)}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 100,
            backgroundColor: 'rgba(0, 0, 0, 0.72)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 24,
            cursor: 'pointer',
          }}
        >
          <img
            src={activeImage}
            alt={user.userName}
            onClick={(e) => e.stopPropagation()}
            style={{
              maxWidth: '90vw',
              maxHeight: '85vh',
              borderRadius: 10,
              boxShadow: '0 20px 50px rgba(0, 0, 0, 0.45)',
              border: `3px solid ${ORANGE}`,
              cursor: 'default',
            }}
          />
        </div>
      )}
    </AppLayout>
  )
}

export default Profile

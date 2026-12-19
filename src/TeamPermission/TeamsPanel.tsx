import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import { teamsApi, type TeamUserItem } from '../api/teamsApi'
import { roleApi, type RoleItem } from '../api/roleApi'
import { getStoredUser, hasPermission } from '../api/authApi'
import { toast } from '../components/Toast'

const BROWN = 'var(--c-text)'
const PAGE_SIZE = 7

type StatusFilter = 'all' | 'active' | 'inactive'

const STATUS_OPTIONS: { value: StatusFilter; label: string; dot?: string }[] = [
  { value: 'all', label: 'All Status' },
  { value: 'active', label: 'Active', dot: '#2E7D32' },
  { value: 'inactive', label: 'Inactive', dot: '#C62828' },
]

function TeamsPanel() {
  const currentUser = getStoredUser()
  const canAdd = hasPermission(currentUser, 'teams_permission', 'add')
  const canEdit = hasPermission(currentUser, 'teams_permission', 'edit')
  const canDelete = hasPermission(currentUser, 'teams_permission', 'delete')
  const showActions = canEdit || canDelete

  const [items, setItems] = useState<TeamUserItem[]>([])
  const [roles, setRoles] = useState<RoleItem[]>([])
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [total, setTotal] = useState(0)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all')
  const [filterOpen, setFilterOpen] = useState(false)
  const filterRef = useRef<HTMLDivElement>(null)
  const [loading, setLoading] = useState(true)
  const [togglingId, setTogglingId] = useState<string | null>(null)
  const [hoveredEmailId, setHoveredEmailId] = useState<string | null>(null)

  // Right-side Drawer state (Create / Edit User)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [editingUser, setEditingUser] = useState<TeamUserItem | null>(null)
  const [emailInput, setEmailInput] = useState('')
  const [passwordInput, setPasswordInput] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [roleInput, setRoleInput] = useState('')
  const [roleDropOpen, setRoleDropOpen] = useState(false)
  const roleDropRef = useRef<HTMLDivElement>(null)
  const [saving, setSaving] = useState(false)

  // Delete confirmation modal
  const [deletingUser, setDeletingUser] = useState<TeamUserItem | null>(null)
  const [deleting, setDeleting] = useState(false)

  const loadUsers = useCallback(
    async (targetPage: number, query: string, status: StatusFilter) => {
      setLoading(true)
      try {
        const res = await teamsApi.list(targetPage, PAGE_SIZE, query, status)
        setItems(res.items)
        setPage(res.page)
        setTotalPages(res.totalPages)
        setTotal(res.total)
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Failed to load users')
      } finally {
        setLoading(false)
      }
    },
    []
  )

  const loadActiveRoles = useCallback(async () => {
    try {
      const res = await roleApi.list(1, 50, '', 'active')
      setRoles(res.items)
    } catch {
      // ignore; toast shown only when drawer opens if empty
    }
  }, [])

  useEffect(() => {
    loadUsers(page, search, statusFilter)
  }, [loadUsers, page, search, statusFilter])

  useEffect(() => {
    loadActiveRoles()
  }, [loadActiveRoles])

  useEffect(() => {
    if (!filterOpen && !roleDropOpen) return
    const onClick = (e: MouseEvent) => {
      if (filterOpen && !filterRef.current?.contains(e.target as Node)) setFilterOpen(false)
      if (roleDropOpen && !roleDropRef.current?.contains(e.target as Node)) setRoleDropOpen(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setFilterOpen(false)
        setRoleDropOpen(false)
      }
    }
    document.addEventListener('mousedown', onClick)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onClick)
      document.removeEventListener('keydown', onKey)
    }
  }, [filterOpen, roleDropOpen])

  const openCreate = () => {
    loadActiveRoles()
    setEditingUser(null)
    setEmailInput('')
    setPasswordInput('')
    setShowPassword(false)
    setRoleInput('')
    setRoleDropOpen(false)
    setDrawerOpen(true)
  }

  const openEdit = (user: TeamUserItem) => {
    loadActiveRoles()
    setEditingUser(user)
    setEmailInput(user.email)
    setPasswordInput('')
    setShowPassword(false)
    setRoleInput(user.role?.id || '')
    setRoleDropOpen(false)
    setDrawerOpen(true)
  }

  const handleToggleStatus = async (user: TeamUserItem) => {
    setTogglingId(user.id)
    try {
      const updated = await teamsApi.update(user.id, { isActive: !user.isActive })
      setItems((prev) => prev.map((u) => (u.id === user.id ? updated : u)))
      toast.success(`User ${updated.isActive ? 'activated' : 'deactivated'}`)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to update status')
    } finally {
      setTogglingId(null)
    }
  }

  const handleSave = async (e: FormEvent) => {
    e.preventDefault()
    if (!emailInput.trim()) {
      toast.error('Email is required')
      return
    }
    if (!editingUser && passwordInput.length < 8) {
      toast.error('Password must be at least 8 characters')
      return
    }
    if (editingUser && passwordInput && passwordInput.length < 8) {
      toast.error('Password must be at least 8 characters')
      return
    }
    if (!roleInput) {
      toast.error('Please select a role')
      return
    }

    setSaving(true)
    try {
      if (editingUser) {
        await teamsApi.update(editingUser.id, {
          email: emailInput.trim(),
          password: passwordInput || undefined,
          role: roleInput,
        })
        toast.success('User updated successfully')
      } else {
        await teamsApi.create({
          email: emailInput.trim(),
          password: passwordInput,
          role: roleInput,
        })
        toast.success('User created successfully')
        setPage(1)
      }
      setDrawerOpen(false)
      loadUsers(editingUser ? page : 1, search, statusFilter)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save user')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async () => {
    if (!deletingUser) return
    setDeleting(true)
    try {
      await teamsApi.remove(deletingUser.id)
      toast.success('User deleted successfully')
      setDeletingUser(null)
      const nextPage = items.length === 1 && page > 1 ? page - 1 : page
      setPage(nextPage)
      loadUsers(nextPage, search, statusFilter)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to delete user')
    } finally {
      setDeleting(false)
    }
  }

  const selectedRoleName = roles.find((r) => r.id === roleInput)?.name || editingUser?.role?.name || ''

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      {/* Header: search, status filter, create button */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'flex-end',
          gap: 12,
          marginBottom: 12,
          flexWrap: 'wrap',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <input
            type="text"
            placeholder="Search user..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value)
              setPage(1)
            }}
            style={{
              height: 36,
              width: 190,
              padding: '0 10px',
              borderRadius: 4,
              border: '1px solid rgba(var(--c-text-rgb), 0.25)',
              fontSize: 13,
              color: BROWN,
              outline: 'none',
            }}
          />

          <div ref={filterRef} style={{ position: 'relative' }}>
            <button
              type="button"
              aria-haspopup="listbox"
              aria-expanded={filterOpen}
              onClick={() => setFilterOpen((o) => !o)}
              style={{
                height: 36,
                minWidth: 136,
                padding: '0 10px',
                borderRadius: 4,
                border: '1px solid rgba(var(--c-text-rgb), 0.25)',
                backgroundColor: 'var(--c-card)',
                fontSize: 13,
                fontWeight: 500,
                color: BROWN,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 8,
              }}
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}>
                {STATUS_OPTIONS.find((o) => o.value === statusFilter)?.dot && (
                  <span
                    style={{
                      width: 7,
                      height: 7,
                      borderRadius: '50%',
                      backgroundColor: STATUS_OPTIONS.find((o) => o.value === statusFilter)?.dot,
                    }}
                  />
                )}
                {STATUS_OPTIONS.find((o) => o.value === statusFilter)?.label}
              </span>
              <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" style={{ width: 16, height: 16, opacity: 0.65 }}>
                <path d="M7 10l5 5 5-5H7Z" />
              </svg>
            </button>

            {filterOpen && (
              <div
                role="listbox"
                style={{
                  position: 'absolute',
                  top: 40,
                  right: 0,
                  zIndex: 40,
                  width: 156,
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
                {STATUS_OPTIONS.map((opt) => {
                  const selected = statusFilter === opt.value
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      role="option"
                      aria-selected={selected}
                      onClick={() => {
                        setStatusFilter(opt.value)
                        setPage(1)
                        setFilterOpen(false)
                      }}
                      className="transition-colors hover:bg-[color:var(--c-text)]/[0.06]"
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        width: '100%',
                        padding: '8px 10px',
                        border: 0,
                        borderRadius: 4,
                        cursor: 'pointer',
                        fontSize: 13,
                        fontWeight: selected ? 600 : 500,
                        color: BROWN,
                        backgroundColor: selected ? 'rgba(var(--c-main-rgb), 0.25)' : 'transparent',
                        textAlign: 'left',
                      }}
                    >
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                        <span
                          style={{
                            width: 7,
                            height: 7,
                            borderRadius: '50%',
                            backgroundColor: opt.dot || BROWN,
                            opacity: opt.dot ? 1 : 0.45,
                          }}
                        />
                        {opt.label}
                      </span>
                      {selected && (
                        <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" style={{ width: 14, height: 14 }}>
                          <path d="M9 16.17 4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41L9 16.17Z" />
                        </svg>
                      )}
                    </button>
                  )
                })}
              </div>
            )}
          </div>

          {canAdd && (
            <button
              type="button"
              onClick={openCreate}
              style={{
                height: 36,
                padding: '0 14px',
                borderRadius: 4,
                border: 0,
                backgroundColor: 'var(--c-button)',
                color: 'var(--c-button-ink)',
                fontSize: 13,
                fontWeight: 600,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: 6,
              }}
            >
              + Create User
            </button>
          )}
        </div>
      </div>

      {/* Table / centered empty state with headers always visible */}
      <div
        style={{
          flex: loading || items.length === 0 ? 1 : '0 0 auto',
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column',
          border: '1px solid rgba(var(--c-text-rgb), 0.12)',
          borderRadius: 6,
        }}
      >
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
          <thead>
            <tr
              style={{
                backgroundColor: 'var(--c-table-head)',
                borderBottom: '1px solid rgba(var(--c-text-rgb), 0.12)',
                textAlign: 'left',
                color: 'rgba(var(--c-text-rgb), 0.7)',
              }}
            >
              <th style={{ padding: '12px 14px', fontWeight: 600, width: 64 }}>S.No</th>
              <th style={{ padding: '12px 14px', fontWeight: 600 }}>Email</th>
              <th style={{ padding: '12px 14px', fontWeight: 600 }}>Role</th>
              <th style={{ padding: '12px 14px', fontWeight: 600, width: 130 }}>Status</th>
              {showActions && (
                <th style={{ padding: '12px 14px', fontWeight: 600, width: 110, textAlign: 'right' }}>Actions</th>
              )}
            </tr>
          </thead>
          {!loading && items.length > 0 && (
            <tbody>
              {items.map((user, idx) => (
                <tr
                  key={user.id}
                  className="transition-colors hover:bg-[color:var(--c-text)]/[0.03]"
                  style={{
                    borderBottom: idx === items.length - 1 ? 0 : '1px solid rgba(var(--c-text-rgb), 0.08)',
                  }}
                >
                  <td style={{ padding: '14px 14px', color: 'rgba(var(--c-text-rgb), 0.65)', fontWeight: 500 }}>
                    {(page - 1) * PAGE_SIZE + idx + 1}
                  </td>
                  <td style={{ padding: '14px 14px', fontWeight: 600, color: BROWN, maxWidth: 220 }}>
                    <div
                      onMouseEnter={() => setHoveredEmailId(user.id)}
                      onMouseLeave={() => setHoveredEmailId(null)}
                      style={{ position: 'relative', display: 'inline-block', maxWidth: '100%' }}
                    >
                      <span
                        style={{
                          display: 'block',
                          maxWidth: '100%',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {user.email}
                      </span>
                      {hoveredEmailId === user.id && (
                        <div
                          role="tooltip"
                          style={{
                            position: 'absolute',
                            bottom: 'calc(100% + 6px)',
                            left: 0,
                            zIndex: 60,
                            padding: '6px 10px',
                            borderRadius: 4,
                            backgroundColor: 'var(--c-dark)',
                            color: '#FFFFFF',
                            fontSize: 12,
                            fontWeight: 500,
                            whiteSpace: 'nowrap',
                            boxShadow: '0 6px 16px rgba(0, 0, 0, 0.2)',
                            pointerEvents: 'none',
                          }}
                        >
                          {user.email}
                        </div>
                      )}
                    </div>
                  </td>
                  <td style={{ padding: '14px 14px', color: 'rgba(var(--c-text-rgb), 0.85)', fontWeight: 500 }}>
                    {user.role?.name || '—'}
                  </td>
                  <td style={{ padding: '14px 14px' }}>
                    <button
                      type="button"
                      disabled={!canEdit || togglingId === user.id}
                      onClick={() => canEdit && handleToggleStatus(user)}
                      title={canEdit ? 'Click to toggle status' : undefined}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 6,
                        padding: '3px 10px',
                        borderRadius: 999,
                        border: 0,
                        fontSize: 12,
                        fontWeight: 600,
                        cursor: !canEdit ? 'default' : togglingId === user.id ? 'wait' : 'pointer',
                        opacity: togglingId === user.id ? 0.6 : 1,
                        color: user.isActive ? '#2E7D32' : '#C62828',
                        backgroundColor: user.isActive ? 'rgba(46, 125, 50, 0.1)' : 'rgba(198, 40, 40, 0.1)',
                      }}
                    >
                      <span style={{ width: 6, height: 6, borderRadius: '50%', backgroundColor: 'currentColor' }} />
                      {user.isActive ? 'Active' : 'Inactive'}
                    </button>
                  </td>
                  {showActions && (
                    <td style={{ padding: '14px 14px', textAlign: 'right' }}>
                      <div style={{ display: 'inline-flex', gap: 8 }}>
                        {canEdit && (
                          <button
                            type="button"
                            aria-label="Edit user"
                            title="Edit"
                            onClick={() => openEdit(user)}
                            style={{
                              width: 30,
                              height: 30,
                              borderRadius: 4,
                              border: 0,
                              backgroundColor: 'var(--c-button)',
                              color: 'var(--c-button-ink)',
                              cursor: 'pointer',
                              display: 'inline-flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                            }}
                          >
                            <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" style={{ width: 15, height: 15 }}>
                              <path d="M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25ZM20.71 7.04a1 1 0 0 0 0-1.41l-2.34-2.34a1 1 0 0 0-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83Z" />
                            </svg>
                          </button>
                        )}
                        {canDelete && (
                          <button
                            type="button"
                            aria-label="Delete user"
                            title="Delete"
                            onClick={() => setDeletingUser(user)}
                            style={{
                              width: 30,
                              height: 30,
                              borderRadius: 4,
                              border: 0,
                              backgroundColor: '#C62828',
                              color: '#FFFFFF',
                              cursor: 'pointer',
                              display: 'inline-flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                            }}
                          >
                            <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" style={{ width: 15, height: 15 }}>
                              <path d="M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12ZM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4Z" />
                            </svg>
                          </button>
                        )}
                      </div>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          )}
        </table>

        {(loading || items.length === 0) && (
          <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 13, color: 'rgba(var(--c-text-rgb), 0.6)' }}>
            {loading
              ? 'Loading users...'
              : search || statusFilter !== 'all'
                ? 'No users match the current filter.'
                : 'No users found. Click "+ Create User" to add one.'}
          </div>
        )}
      </div>

      {/* Bottom pagination */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingTop: 12,
          marginTop: 'auto',
          borderTop: '1px solid rgba(var(--c-text-rgb), 0.12)',
          fontSize: 13,
          color: 'rgba(var(--c-text-rgb), 0.75)',
        }}
      >
        <span>
          Page <strong>{page}</strong> of <strong>{totalPages}</strong> ({total} users)
        </span>
        <div style={{ display: 'flex', gap: 8 }}>
          <button
            type="button"
            disabled={page <= 1 || loading}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            style={{
              height: 34,
              padding: '0 12px',
              borderRadius: 4,
              border: '1px solid rgba(var(--c-text-rgb), 0.25)',
              backgroundColor: 'var(--c-card)',
              color: BROWN,
              fontSize: 12,
              fontWeight: 600,
              cursor: page <= 1 ? 'not-allowed' : 'pointer',
              opacity: page <= 1 ? 0.45 : 1,
            }}
          >
            Previous
          </button>
          <button
            type="button"
            disabled={page >= totalPages || loading}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            style={{
              height: 34,
              padding: '0 12px',
              borderRadius: 4,
              border: 0,
              backgroundColor: 'var(--c-button)',
              color: 'var(--c-button-ink)',
              fontSize: 12,
              fontWeight: 600,
              cursor: page >= totalPages ? 'not-allowed' : 'pointer',
              opacity: page >= totalPages ? 0.45 : 1,
            }}
          >
            Next
          </button>
        </div>
      </div>

      {/* Right-Side Drawer below Navbar (smooth slide, no dimmed backdrop) */}
      <div
        onClick={() => !saving && setDrawerOpen(false)}
        style={{
          position: 'fixed',
          top: 68,
          left: 0,
          right: 0,
          bottom: 0,
          zIndex: 45,
          backgroundColor: 'transparent',
          display: 'flex',
          justifyContent: 'flex-end',
          pointerEvents: drawerOpen ? 'auto' : 'none',
        }}
      >
        <form
          onClick={(e) => e.stopPropagation()}
          onSubmit={handleSave}
          autoComplete="off"
          style={{
            width: 400,
            maxWidth: '90vw',
            height: '100%',
            backgroundColor: 'var(--c-card)',
            borderLeft: '1px solid rgba(var(--c-text-rgb), 0.16)',
            boxShadow: '-8px 0 28px rgba(var(--c-dark-rgb), 0.14)',
            display: 'flex',
            flexDirection: 'column',
            transform: drawerOpen ? 'translateX(0)' : 'translateX(100%)',
            transition: 'transform 0.35s cubic-bezier(0.22, 1, 0.36, 1)',
          }}
        >
            <div
              style={{
                padding: '18px 20px',
                borderBottom: '1px solid rgba(var(--c-text-rgb), 0.12)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: BROWN }}>
                {editingUser ? 'Edit User' : 'Create User'}
              </h3>
              <button
                type="button"
                aria-label="Close drawer"
                disabled={saving}
                onClick={() => setDrawerOpen(false)}
                style={{
                  border: 0,
                  background: 'transparent',
                  color: BROWN,
                  fontSize: 20,
                  lineHeight: 1,
                  cursor: 'pointer',
                  opacity: 0.7,
                }}
              >
                ×
              </button>
            </div>

            <div style={{ flex: 1, padding: 20, display: 'flex', flexDirection: 'column', gap: 16, overflowY: 'auto' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <label htmlFor="team-email" style={{ fontSize: 12, fontWeight: 600, color: BROWN }}>
                  Email
                </label>
                <input
                  id="team-email"
                  type="email"
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                  placeholder="user@csuite.com"
                  autoFocus
                  style={{
                    height: 38,
                    padding: '0 10px',
                    borderRadius: 4,
                    border: '1px solid rgba(var(--c-text-rgb), 0.3)',
                    fontSize: 13,
                    color: BROWN,
                    outline: 'none',
                  }}
                />
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <label htmlFor="team-password" style={{ fontSize: 12, fontWeight: 600, color: BROWN }}>
                  {editingUser ? 'New Password (optional)' : 'Password (min 8 chars)'}
                </label>
                <div style={{ position: 'relative' }}>
                  <input
                    id="team-password"
                    type={showPassword ? 'text' : 'password'}
                    value={passwordInput}
                    onChange={(e) => setPasswordInput(e.target.value)}
                    placeholder={editingUser ? 'Leave blank to keep current' : 'Enter password'}
                    autoComplete="new-password"
                    style={{
                      height: 38,
                      width: '100%',
                      boxSizing: 'border-box',
                      padding: '0 48px 0 10px',
                      borderRadius: 4,
                      border: '1px solid rgba(var(--c-text-rgb), 0.3)',
                      fontSize: 13,
                      color: BROWN,
                      outline: 'none',
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    style={{
                      position: 'absolute',
                      right: 10,
                      top: '50%',
                      transform: 'translateY(-50%)',
                      border: 0,
                      background: 'transparent',
                      color: 'rgba(var(--c-text-rgb), 0.7)',
                      fontSize: 11,
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    {showPassword ? 'Hide' : 'Show'}
                  </button>
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <label style={{ fontSize: 12, fontWeight: 600, color: BROWN }}>Role</label>
                <div ref={roleDropRef} style={{ position: 'relative' }}>
                  <button
                    type="button"
                    aria-haspopup="listbox"
                    aria-expanded={roleDropOpen}
                    onClick={() => setRoleDropOpen((o) => !o)}
                    style={{
                      height: 38,
                      width: '100%',
                      padding: '0 10px',
                      borderRadius: 4,
                      border: '1px solid rgba(var(--c-text-rgb), 0.3)',
                      backgroundColor: 'var(--c-card)',
                      fontSize: 13,
                      fontWeight: selectedRoleName ? 500 : 400,
                      color: selectedRoleName ? BROWN : 'rgba(var(--c-text-rgb), 0.5)',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                    }}
                  >
                    <span>{selectedRoleName || 'Select a role'}</span>
                    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" style={{ width: 16, height: 16, opacity: 0.65 }}>
                      <path d="M7 10l5 5 5-5H7Z" />
                    </svg>
                  </button>

                  {roleDropOpen && (
                    <div
                      role="listbox"
                      style={{
                        position: 'absolute',
                        top: 42,
                        left: 0,
                        right: 0,
                        zIndex: 50,
                        maxHeight: 200,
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
                      {roles.length === 0 ? (
                        <div style={{ padding: '8px 10px', fontSize: 12, color: 'rgba(var(--c-text-rgb), 0.6)' }}>
                          No active roles found
                        </div>
                      ) : (
                        roles.map((r) => {
                          const selected = roleInput === r.id
                          return (
                            <button
                              key={r.id}
                              type="button"
                              role="option"
                              aria-selected={selected}
                              onClick={() => {
                                setRoleInput(r.id)
                                setRoleDropOpen(false)
                              }}
                              className="transition-colors hover:bg-[color:var(--c-text)]/[0.06]"
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                width: '100%',
                                padding: '8px 10px',
                                border: 0,
                                borderRadius: 4,
                                cursor: 'pointer',
                                fontSize: 13,
                                fontWeight: selected ? 600 : 500,
                                color: BROWN,
                                backgroundColor: selected ? 'rgba(var(--c-main-rgb), 0.25)' : 'transparent',
                                textAlign: 'left',
                              }}
                            >
                              <span>{r.name}</span>
                              {selected && (
                                <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" style={{ width: 14, height: 14 }}>
                                  <path d="M9 16.17 4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41L9 16.17Z" />
                                </svg>
                              )}
                            </button>
                          )
                        })
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div
              style={{
                padding: '14px 20px',
                borderTop: '1px solid rgba(var(--c-text-rgb), 0.12)',
                display: 'flex',
                gap: 10,
              }}
            >
              <button
                type="button"
                disabled={saving}
                onClick={() => setDrawerOpen(false)}
                style={{
                  flex: 1,
                  height: 38,
                  borderRadius: 4,
                  border: `1px solid ${BROWN}`,
                  backgroundColor: 'var(--c-card)',
                  color: BROWN,
                  fontSize: 13,
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                style={{
                  flex: 1,
                  height: 38,
                  borderRadius: 4,
                  border: 0,
                  backgroundColor: 'var(--c-button)',
                  color: 'var(--c-button-ink)',
                  fontSize: 13,
                  fontWeight: 600,
                  cursor: 'pointer',
                  opacity: saving ? 0.65 : 1,
                }}
              >
                {saving ? 'Saving...' : editingUser ? 'Save' : 'Create User'}
              </button>
            </div>
          </form>
        </div>

      {/* Delete Confirmation Modal */}
      {deletingUser && (
        <div
          onClick={() => !deleting && setDeletingUser(null)}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 100,
            backgroundColor: 'rgba(0, 0, 0, 0.55)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 16,
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: '100%',
              maxWidth: 280,
              backgroundColor: 'var(--c-card)',
              borderRadius: 6,
              padding: 18,
              boxShadow: '0 14px 32px rgba(0, 0, 0, 0.28)',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              textAlign: 'center',
              gap: 10,
            }}
          >
            <span
              style={{
                width: 38,
                height: 38,
                borderRadius: '50%',
                backgroundColor: 'rgba(198, 40, 40, 0.12)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <svg viewBox="0 0 24 24" fill="#C62828" aria-hidden="true" style={{ width: 18, height: 18 }}>
                <path d="M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12ZM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4Z" />
              </svg>
            </span>

            <div>
              <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: BROWN }}>Are you sure?</h3>
              <p style={{ margin: '4px 0 0', fontSize: 12, color: 'rgba(var(--c-text-rgb), 0.7)' }}>
                Delete user "{deletingUser.email}"?
              </p>
            </div>

            <div style={{ display: 'flex', gap: 8, width: '100%', marginTop: 4 }}>
              <button
                type="button"
                disabled={deleting}
                onClick={() => setDeletingUser(null)}
                style={{
                  flex: 1,
                  height: 34,
                  borderRadius: 4,
                  border: `1px solid ${BROWN}`,
                  backgroundColor: 'var(--c-card)',
                  color: BROWN,
                  fontSize: 12,
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                No
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={handleDelete}
                style={{
                  flex: 1,
                  height: 34,
                  borderRadius: 4,
                  border: 0,
                  backgroundColor: 'var(--c-button)',
                  color: 'var(--c-button-ink)',
                  fontSize: 12,
                  fontWeight: 600,
                  cursor: 'pointer',
                  opacity: deleting ? 0.65 : 1,
                }}
              >
                {deleting ? 'Deleting...' : 'Yes'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default TeamsPanel

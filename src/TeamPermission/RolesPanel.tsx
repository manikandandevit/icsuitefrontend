import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import { roleApi, type RoleItem } from '../api/roleApi'
import { getStoredUser, hasPermission } from '../api/authApi'
import { toast } from '../components/Toast'

const BROWN = 'var(--c-text)'
const ORANGE = 'var(--c-accent)'
const PAGE_SIZE = 7

type StatusFilter = 'all' | 'active' | 'inactive'

const STATUS_OPTIONS: { value: StatusFilter; label: string; dot?: string }[] = [
  { value: 'all', label: 'All Status' },
  { value: 'active', label: 'Active', dot: '#2E7D32' },
  { value: 'inactive', label: 'Inactive', dot: '#C62828' },
]

function RolesPanel() {
  const currentUser = getStoredUser()
  const canAdd = hasPermission(currentUser, 'teams_permission', 'add')
  const canEdit = hasPermission(currentUser, 'teams_permission', 'edit')
  const canDelete = hasPermission(currentUser, 'teams_permission', 'delete')
  const showActions = canEdit || canDelete

  const [items, setItems] = useState<RoleItem[]>([])
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [total, setTotal] = useState(0)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all')
  const [filterOpen, setFilterOpen] = useState(false)
  const filterRef = useRef<HTMLDivElement>(null)
  const [loading, setLoading] = useState(true)

  // Create / Edit modal state
  const [formOpen, setFormOpen] = useState(false)
  const [editingRole, setEditingRole] = useState<RoleItem | null>(null)
  const [nameInput, setNameInput] = useState('')
  const [activeInput, setActiveInput] = useState(true)
  const [saving, setSaving] = useState(false)
  const [togglingId, setTogglingId] = useState<string | null>(null)

  // Delete modal state
  const [deletingRole, setDeletingRole] = useState<RoleItem | null>(null)
  const [deleting, setDeleting] = useState(false)

  const loadRoles = useCallback(
    async (targetPage: number, query: string, status: 'all' | 'active' | 'inactive') => {
      setLoading(true)
      try {
        const res = await roleApi.list(targetPage, PAGE_SIZE, query, status)
        setItems(res.items)
        setPage(res.page)
        setTotalPages(res.totalPages)
        setTotal(res.total)
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Failed to load roles')
      } finally {
        setLoading(false)
      }
    },
    []
  )

  useEffect(() => {
    loadRoles(page, search, statusFilter)
  }, [loadRoles, page, search, statusFilter])

  useEffect(() => {
    if (!filterOpen) return
    const onClick = (e: MouseEvent) => {
      if (!filterRef.current?.contains(e.target as Node)) setFilterOpen(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setFilterOpen(false)
    }
    document.addEventListener('mousedown', onClick)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onClick)
      document.removeEventListener('keydown', onKey)
    }
  }, [filterOpen])

  const openCreate = () => {
    setEditingRole(null)
    setNameInput('')
    setActiveInput(true)
    setFormOpen(true)
  }

  const openEdit = (role: RoleItem) => {
    setEditingRole(role)
    setNameInput(role.name)
    setActiveInput(role.isActive)
    setFormOpen(true)
  }

  const handleToggleStatus = async (role: RoleItem) => {
    setTogglingId(role.id)
    try {
      const updated = await roleApi.update(role.id, { isActive: !role.isActive })
      setItems((prev) => prev.map((r) => (r.id === role.id ? updated : r)))
      toast.success(`Role ${updated.isActive ? 'activated' : 'deactivated'}`)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to update status')
    } finally {
      setTogglingId(null)
    }
  }

  const handleSave = async (e: FormEvent) => {
    e.preventDefault()
    if (!nameInput.trim()) {
      toast.error('Role name is required')
      return
    }
    setSaving(true)
    try {
      if (editingRole) {
        await roleApi.update(editingRole.id, {
          name: nameInput.trim(),
          isActive: activeInput,
        })
        toast.success('Role updated successfully')
      } else {
        await roleApi.create({
          name: nameInput.trim(),
          isActive: activeInput,
        })
        toast.success('Role created successfully')
        setPage(1)
      }
      setFormOpen(false)
      loadRoles(editingRole ? page : 1, search, statusFilter)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save role')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async () => {
    if (!deletingRole) return
    setDeleting(true)
    try {
      await roleApi.remove(deletingRole.id)
      toast.success('Role deleted successfully')
      setDeletingRole(null)
      const nextPage = items.length === 1 && page > 1 ? page - 1 : page
      setPage(nextPage)
      loadRoles(nextPage, search, statusFilter)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to delete role')
    } finally {
      setDeleting(false)
    }
  }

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
            placeholder="Search role..."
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
              + Create Role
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
              <th style={{ padding: '12px 14px', fontWeight: 600, width: 68 }}>S.No</th>
              <th style={{ padding: '12px 14px', fontWeight: 600 }}>Role Name</th>
              <th style={{ padding: '12px 14px', fontWeight: 600, width: 140 }}>Status</th>
              {showActions && (
                <th style={{ padding: '12px 14px', fontWeight: 600, width: 160, textAlign: 'right' }}>Actions</th>
              )}
            </tr>
          </thead>
          {!loading && items.length > 0 && (
            <tbody>
              {items.map((role, idx) => (
                <tr
                  key={role.id}
                  className="transition-colors hover:bg-[color:var(--c-text)]/[0.03]"
                  style={{
                    borderBottom: idx === items.length - 1 ? 0 : '1px solid rgba(var(--c-text-rgb), 0.08)',
                  }}
                >
                  <td style={{ padding: '14px 14px', color: 'rgba(var(--c-text-rgb), 0.65)', fontWeight: 500 }}>
                    {(page - 1) * PAGE_SIZE + idx + 1}
                  </td>
                  <td style={{ padding: '14px 14px', fontWeight: 600, color: BROWN }}>{role.name}</td>
                  <td style={{ padding: '14px 14px' }}>
                    <button
                      type="button"
                      disabled={!canEdit || togglingId === role.id}
                      onClick={() => canEdit && handleToggleStatus(role)}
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
                        cursor: !canEdit ? 'default' : togglingId === role.id ? 'wait' : 'pointer',
                        opacity: togglingId === role.id ? 0.6 : 1,
                        color: role.isActive ? '#2E7D32' : '#C62828',
                        backgroundColor: role.isActive ? 'rgba(46, 125, 50, 0.1)' : 'rgba(198, 40, 40, 0.1)',
                      }}
                    >
                      <span style={{ width: 6, height: 6, borderRadius: '50%', backgroundColor: 'currentColor' }} />
                      {role.isActive ? 'Active' : 'Inactive'}
                    </button>
                  </td>
                  {showActions && (
                    <td style={{ padding: '14px 14px', textAlign: 'right' }}>
                      <div style={{ display: 'inline-flex', gap: 8 }}>
                        {canEdit && (
                          <button
                            type="button"
                            aria-label="Edit role"
                            title="Edit"
                            onClick={() => openEdit(role)}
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
                            aria-label="Delete role"
                            title="Delete"
                            onClick={() => setDeletingRole(role)}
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
              ? 'Loading roles...'
              : search || statusFilter !== 'all'
                ? 'No roles match the current filter.'
                : 'No roles found. Click "+ Create Role" to add one.'}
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
          Page <strong>{page}</strong> of <strong>{totalPages}</strong> ({total} roles)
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

      {/* Create / Edit Modal */}
      {formOpen && (
        <div
          onClick={() => !saving && setFormOpen(false)}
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
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleSave}
            style={{
              width: '100%',
              maxWidth: 380,
              backgroundColor: 'var(--c-card)',
              borderRadius: 6,
              padding: 20,
              boxShadow: '0 16px 40px rgba(0, 0, 0, 0.28)',
              display: 'flex',
              flexDirection: 'column',
              gap: 14,
            }}
          >
            <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: BROWN }}>
              {editingRole ? 'Edit Role' : 'Create Role'}
            </h3>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
              <label htmlFor="role-name" style={{ fontSize: 12, fontWeight: 600, color: BROWN }}>
                Role Name
              </label>
              <input
                id="role-name"
                type="text"
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                placeholder="e.g. Faculty"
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

            <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, color: BROWN, cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={activeInput}
                onChange={(e) => setActiveInput(e.target.checked)}
                style={{ accentColor: ORANGE }}
              />
              Active
            </label>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 4 }}>
              <button
                type="button"
                disabled={saving}
                onClick={() => setFormOpen(false)}
                style={{
                  height: 36,
                  padding: '0 14px',
                  borderRadius: 4,
                  border: '1px solid rgba(var(--c-text-rgb), 0.25)',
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
                  height: 36,
                  padding: '0 16px',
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
                {saving ? 'Saving...' : editingRole ? 'Save' : 'Create'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deletingRole && (
        <div
          onClick={() => !deleting && setDeletingRole(null)}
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
                Delete role "{deletingRole.name}"?
              </p>
            </div>

            <div style={{ display: 'flex', gap: 8, width: '100%', marginTop: 4 }}>
              <button
                type="button"
                disabled={deleting}
                onClick={() => setDeletingRole(null)}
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

export default RolesPanel

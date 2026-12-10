import { useCallback, useEffect, useRef, useState } from 'react'
import { getStoredUser, hasPermission, type ModulePermission, type PermissionAction } from '../api/authApi'
import { permissionsApi, type PermissionModule } from '../api/permissionsApi'
import { roleApi, type RoleItem } from '../api/roleApi'
import { toast } from '../components/Toast'

const BROWN = '#0B1F4D'

const MODULE_ACTION_LABELS: Record<string, { key: PermissionAction; label: string }[]> = {
  command_center: [
    { key: 'view', label: 'View' },
    { key: 'add', label: 'Add' },
    { key: 'edit', label: 'Edit' },
    { key: 'delete', label: 'Delete' },
  ],
  intelligent_hub: [
    { key: 'view', label: 'View' },
    { key: 'add', label: 'Add' },
    { key: 'edit', label: 'Edit' },
    { key: 'delete', label: 'Delete' },
  ],
  teams_permission: [
    { key: 'view', label: 'View' },
    { key: 'add', label: 'Add' },
    { key: 'edit', label: 'Edit' },
    { key: 'delete', label: 'Delete' },
  ],
  audit_log: [
    { key: 'view', label: 'View' },
    { key: 'delete', label: 'Delete' },
  ],
  knowledge_source: [
    { key: 'view', label: 'View' },
    { key: 'add', label: 'Connect' },
  ],
}

function PermissionPanel() {
  const canEdit = hasPermission(getStoredUser(), 'teams_permission', 'edit')
  const [roles, setRoles] = useState<RoleItem[]>([])
  const [selectedRoleId, setSelectedRoleId] = useState('')
  const [roleDropOpen, setRoleDropOpen] = useState(false)
  const roleDropRef = useRef<HTMLDivElement>(null)

  const [modules, setModules] = useState<PermissionModule[]>([])
  const [permissions, setPermissions] = useState<Record<string, ModulePermission>>({})
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  const loadRolePermissions = useCallback(async (roleId: string) => {
    if (!roleId) return
    setLoading(true)
    try {
      const res = await permissionsApi.getByRoleId(roleId)
      setModules(res.modules)
      setPermissions(res.permissions)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to load permissions')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    roleApi
      .list(1, 50, '', 'active')
      .then((res) => {
        setRoles(res.items)
        if (res.items.length > 0) {
          setSelectedRoleId(res.items[0].id)
          loadRolePermissions(res.items[0].id)
        } else {
          setLoading(false)
        }
      })
      .catch((err) => {
        toast.error(err instanceof Error ? err.message : 'Failed to load roles')
        setLoading(false)
      })
  }, [loadRolePermissions])

  useEffect(() => {
    if (!roleDropOpen) return
    const onClick = (e: MouseEvent) => {
      if (!roleDropRef.current?.contains(e.target as Node)) setRoleDropOpen(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setRoleDropOpen(false)
    }
    document.addEventListener('mousedown', onClick)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onClick)
      document.removeEventListener('keydown', onKey)
    }
  }, [roleDropOpen])

  const handleToggle = (moduleKey: string, action: PermissionAction) => {
    if (!canEdit) return
    setPermissions((prev) => {
      const curr = prev[moduleKey] || { view: false, add: false, edit: false, delete: false }
      const nextVal = !curr[action]
      if (action === 'view' && !nextVal) {
        return {
          ...prev,
          [moduleKey]: { view: false, add: false, edit: false, delete: false },
        }
      }
      if (action !== 'view' && nextVal) {
        return {
          ...prev,
          [moduleKey]: { ...curr, [action]: true, view: true },
        }
      }
      return {
        ...prev,
        [moduleKey]: { ...curr, [action]: nextVal },
      }
    })
  }

  const handleSave = async () => {
    if (!selectedRoleId || !canEdit) return
    setSaving(true)
    try {
      const res = await permissionsApi.updateByRoleId(selectedRoleId, permissions)
      setPermissions(res.permissions)
      toast.success(`Permissions saved for ${res.roleName}`)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save permissions')
    } finally {
      setSaving(false)
    }
  }

  const selectedRoleName = roles.find((r) => r.id === selectedRoleId)?.name || ''

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      {/* Header: Role dropdown + Save button */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'flex-end',
          gap: 10,
          marginBottom: 12,
          flexWrap: 'wrap',
        }}
      >
        <div ref={roleDropRef} style={{ position: 'relative' }}>
          <button
            type="button"
            aria-haspopup="listbox"
            aria-expanded={roleDropOpen}
            onClick={() => setRoleDropOpen((o) => !o)}
            style={{
              height: 36,
              minWidth: 200,
              padding: '0 10px',
              borderRadius: 4,
              border: '1px solid rgba(11, 31, 77, 0.25)',
              backgroundColor: '#FFFFFF',
              fontSize: 13,
              fontWeight: 500,
              color: selectedRoleName ? BROWN : 'rgba(11, 31, 77, 0.5)',
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 8,
            }}
          >
            <span>{selectedRoleName || 'Select Role'}</span>
            <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" style={{ width: 16, height: 16, opacity: 0.65 }}>
              <path d="M7 10l5 5 5-5H7Z" />
            </svg>
          </button>

          {roleDropOpen && (
            <div
              role="listbox"
              style={{
                position: 'absolute',
                top: 40,
                right: 0,
                zIndex: 40,
                width: 220,
                maxHeight: 220,
                overflowY: 'auto',
                padding: 6,
                backgroundColor: '#FFFFFF',
                borderRadius: 6,
                border: '1px solid rgba(11, 31, 77, 0.14)',
                boxShadow: '0 10px 25px rgba(0, 0, 0, 0.16)',
                display: 'flex',
                flexDirection: 'column',
                gap: 2,
              }}
            >
              {roles.length === 0 ? (
                <div style={{ padding: '8px 10px', fontSize: 12, color: 'rgba(11, 31, 77, 0.6)' }}>
                  No active roles found
                </div>
              ) : (
                roles.map((role) => {
                  const selected = selectedRoleId === role.id
                  return (
                    <button
                      key={role.id}
                      type="button"
                      role="option"
                      aria-selected={selected}
                      onClick={() => {
                        setSelectedRoleId(role.id)
                        setRoleDropOpen(false)
                        loadRolePermissions(role.id)
                      }}
                      className="transition-colors hover:bg-[#0B1F4D]/[0.06]"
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
                        backgroundColor: selected ? 'rgba(0, 71, 255, 0.25)' : 'transparent',
                        textAlign: 'left',
                      }}
                    >
                      <span>{role.name}</span>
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

        {canEdit && (
          <button
            type="button"
            disabled={saving || !selectedRoleId || loading}
            onClick={handleSave}
            style={{
              height: 36,
              padding: '0 16px',
              borderRadius: 4,
              border: 0,
              backgroundColor: BROWN,
              color: '#FFFFFF',
              fontSize: 13,
              fontWeight: 600,
              cursor: saving || !selectedRoleId ? 'not-allowed' : 'pointer',
              opacity: saving || !selectedRoleId ? 0.6 : 1,
            }}
          >
            {saving ? 'Saving...' : 'Save Permissions'}
          </button>
        )}
      </div>

      {/* Separate per-module permission rows */}
      <div
        style={{
          flex: loading || modules.length === 0 || !selectedRoleId ? 1 : '0 0 auto',
          overflowY: 'auto',
          display: 'flex',
          flexDirection: 'column',
          gap: 10,
        }}
      >
        {loading || !selectedRoleId || modules.length === 0 ? (
          <div
            style={{
              flex: 1,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: 13,
              color: 'rgba(11, 31, 77, 0.6)',
              border: '1px solid rgba(11, 31, 77, 0.12)',
              borderRadius: 6,
            }}
          >
            {loading ? 'Loading permissions...' : 'Select an active role to configure permissions.'}
          </div>
        ) : (
          modules.map((mod, idx) => {
            const perm = permissions[mod.key] || { view: false, add: false, edit: false, delete: false }
            const modActions = MODULE_ACTION_LABELS[mod.key] || [
              { key: 'view', label: 'View' },
              { key: 'add', label: 'Add' },
              { key: 'edit', label: 'Edit' },
              { key: 'delete', label: 'Delete' },
            ]

            return (
              <div
                key={mod.key}
                style={{
                  border: '1px solid rgba(11, 31, 77, 0.12)',
                  borderRadius: 6,
                  padding: '14px 16px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 16,
                  flexWrap: 'wrap',
                  backgroundColor: '#FFFFFF',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <span
                    style={{
                      width: 24,
                      height: 24,
                      borderRadius: 4,
                      backgroundColor: 'rgba(11, 31, 77, 0.06)',
                      color: BROWN,
                      fontSize: 12,
                      fontWeight: 700,
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    {idx + 1}
                  </span>
                  <span style={{ fontSize: 14, fontWeight: 700, color: BROWN }}>{mod.label}</span>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 18, flexWrap: 'wrap' }}>
                  {modActions.map((a) => (
                    <label
                      key={a.key}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 7,
                        fontSize: 13,
                        fontWeight: 500,
                        color: BROWN,
                        cursor: canEdit ? 'pointer' : 'not-allowed',
                        userSelect: 'none',
                      }}
                    >
                      <input
                        type="checkbox"
                        aria-label={`${mod.label} ${a.label}`}
                        checked={Boolean(perm[a.key])}
                        disabled={!canEdit}
                        onChange={() => handleToggle(mod.key, a.key)}
                        style={{
                          width: 16,
                          height: 16,
                          accentColor: BROWN,
                          cursor: canEdit ? 'pointer' : 'not-allowed',
                        }}
                      />
                      {a.label}
                    </label>
                  ))}
                </div>
              </div>
            )
          })
        )}
      </div>
    </div>
  )
}

export default PermissionPanel

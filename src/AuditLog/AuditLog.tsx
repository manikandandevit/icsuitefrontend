import { useCallback, useEffect, useRef, useState } from 'react'
import AppLayout from '../Layout/AppLayout'
import { auditLogApi, type AuditLogItem } from '../api/auditLogApi'
import { getStoredUser, hasPermission } from '../api/authApi'
import { toast } from '../components/Toast'

const BROWN = 'var(--c-text)'
const PAGE_SIZE = 7

const MODULE_OPTIONS = [
  { value: 'ALL', label: 'All Modules' },
  { value: 'AUTH', label: 'Auth' },
  { value: 'PROFILE', label: 'Profile' },
  { value: 'ACCOUNT_SECURITY', label: 'Account Security' },
  { value: 'ROLES', label: 'Roles' },
  { value: 'TEAMS', label: 'Teams' },
  { value: 'PERMISSIONS', label: 'Permissions' },
  { value: 'KNOWLEDGE_SOURCE', label: 'Knowledge Source' },
  { value: 'INTELLIGENT_HUB', label: 'Intelligent Hub' },
  { value: 'SETTINGS', label: 'Settings' },
]

type StatusFilter = 'ALL' | 'SUCCESS' | 'FAILED'

const STATUS_OPTIONS: { value: StatusFilter; label: string; dot?: string }[] = [
  { value: 'ALL', label: 'All Status' },
  { value: 'SUCCESS', label: 'Success', dot: '#2E7D32' },
  { value: 'FAILED', label: 'Failed', dot: '#C62828' },
]

const formatDateOnly = (iso: string) =>
  new Date(iso).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })

const formatTimeOnly = (iso: string) =>
  new Date(iso).toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
  })

function AuditLog() {
  const canDelete = hasPermission(getStoredUser(), 'audit_log', 'delete')
  const [items, setItems] = useState<AuditLogItem[]>([])
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [total, setTotal] = useState(0)
  const [search, setSearch] = useState('')
  const [moduleFilter, setModuleFilter] = useState('ALL')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL')
  const [moduleOpen, setModuleOpen] = useState(false)
  const [statusOpen, setStatusOpen] = useState(false)
  const moduleRef = useRef<HTMLDivElement>(null)
  const statusRef = useRef<HTMLDivElement>(null)
  const [loading, setLoading] = useState(true)

  // Right-side Drawer state
  const [selectedLog, setSelectedLog] = useState<AuditLogItem | null>(null)

  // Delete confirmation modal state
  const [deletingLog, setDeletingLog] = useState<AuditLogItem | null>(null)
  const [deleting, setDeleting] = useState(false)

  const loadLogs = useCallback(
    async (targetPage: number, query: string, mod: string, st: StatusFilter) => {
      setLoading(true)
      try {
        const res = await auditLogApi.list(targetPage, PAGE_SIZE, query, mod, st)
        setItems(res.items)
        setPage(res.page)
        setTotalPages(res.totalPages)
        setTotal(res.total)
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Failed to load audit logs')
      } finally {
        setLoading(false)
      }
    },
    []
  )

  useEffect(() => {
    loadLogs(page, search, moduleFilter, statusFilter)
  }, [loadLogs, page, search, moduleFilter, statusFilter])

  useEffect(() => {
    if (!moduleOpen && !statusOpen && !selectedLog && !deletingLog) return
    const onClick = (e: MouseEvent) => {
      if (moduleOpen && !moduleRef.current?.contains(e.target as Node)) setModuleOpen(false)
      if (statusOpen && !statusRef.current?.contains(e.target as Node)) setStatusOpen(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setModuleOpen(false)
        setStatusOpen(false)
        setSelectedLog(null)
        if (!deleting) setDeletingLog(null)
      }
    }
    document.addEventListener('mousedown', onClick)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onClick)
      document.removeEventListener('keydown', onKey)
    }
  }, [moduleOpen, statusOpen, selectedLog, deletingLog, deleting])

  const handleDelete = async () => {
    if (!deletingLog) return
    setDeleting(true)
    try {
      await auditLogApi.remove(deletingLog.id)
      toast.success('Audit log deleted')
      if (selectedLog?.id === deletingLog.id) setSelectedLog(null)
      setDeletingLog(null)
      const nextPage = items.length === 1 && page > 1 ? page - 1 : page
      setPage(nextPage)
      loadLogs(nextPage, search, moduleFilter, statusFilter)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to delete audit log')
    } finally {
      setDeleting(false)
    }
  }

  return (
    <AppLayout title="Audit Log">
      <div style={{ height: '100%', padding: 24, boxSizing: 'border-box' }}>
        <div
          style={{
            height: '100%',
            backgroundColor: 'var(--c-card)',
            border: '1px solid rgba(var(--c-text-rgb), 0.12)',
            borderRadius: 6,
            padding: 18,
            boxSizing: 'border-box',
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden',
          }}
        >
          {/* Top search & filters */}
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
            <input
              type="text"
              placeholder="Search user, action, target..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value)
                setPage(1)
              }}
              style={{
                height: 36,
                width: 220,
                padding: '0 10px',
                borderRadius: 4,
                border: '1px solid rgba(var(--c-text-rgb), 0.25)',
                fontSize: 13,
                color: BROWN,
                outline: 'none',
              }}
            />

            {/* Module filter */}
            <div ref={moduleRef} style={{ position: 'relative' }}>
              <button
                type="button"
                aria-haspopup="listbox"
                aria-expanded={moduleOpen}
                onClick={() => {
                  setModuleOpen((o) => !o)
                  setStatusOpen(false)
                }}
                style={{
                  height: 36,
                  minWidth: 155,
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
                <span>{MODULE_OPTIONS.find((o) => o.value === moduleFilter)?.label}</span>
                <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" style={{ width: 16, height: 16, opacity: 0.65 }}>
                  <path d="M7 10l5 5 5-5H7Z" />
                </svg>
              </button>

              {moduleOpen && (
                <div
                  role="listbox"
                  style={{
                    position: 'absolute',
                    top: 40,
                    right: 0,
                    zIndex: 40,
                    width: 175,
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
                  {MODULE_OPTIONS.map((opt) => {
                    const selected = moduleFilter === opt.value
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        role="option"
                        aria-selected={selected}
                        onClick={() => {
                          setModuleFilter(opt.value)
                          setPage(1)
                          setModuleOpen(false)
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
                        <span>{opt.label}</span>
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

            {/* Status filter */}
            <div ref={statusRef} style={{ position: 'relative' }}>
              <button
                type="button"
                aria-haspopup="listbox"
                aria-expanded={statusOpen}
                onClick={() => {
                  setStatusOpen((o) => !o)
                  setModuleOpen(false)
                }}
                style={{
                  height: 36,
                  minWidth: 130,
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

              {statusOpen && (
                <div
                  role="listbox"
                  style={{
                    position: 'absolute',
                    top: 40,
                    right: 0,
                    zIndex: 40,
                    width: 150,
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
                          setStatusOpen(false)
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
          </div>

          {/* Table with headers always visible */}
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
                  <th style={{ padding: '11px 14px', fontWeight: 600, width: 64 }}>S.No</th>
                  <th style={{ padding: '11px 14px', fontWeight: 600 }}>User Name</th>
                  <th style={{ padding: '11px 14px', fontWeight: 600 }}>Role</th>
                  <th style={{ padding: '11px 14px', fontWeight: 600 }}>Action</th>
                  <th style={{ padding: '11px 14px', fontWeight: 600 }}>AI / Tokens</th>
                  <th style={{ padding: '11px 14px', fontWeight: 600, width: 120 }}>Status</th>
                  <th style={{ padding: '11px 14px', fontWeight: 600, width: 140 }}>Date &amp; Time</th>
                  <th style={{ padding: '11px 14px', fontWeight: 600, width: 100, textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              {!loading && items.length > 0 && (
                <tbody>
                  {items.map((log, idx) => (
                    <tr
                      key={log.id}
                      className="transition-colors hover:bg-[color:var(--c-text)]/[0.03]"
                      style={{ borderBottom: idx === items.length - 1 ? 0 : '1px solid rgba(var(--c-text-rgb), 0.08)' }}
                    >
                      <td style={{ padding: '11px 14px', color: 'rgba(var(--c-text-rgb), 0.65)', fontWeight: 500 }}>
                        {(page - 1) * PAGE_SIZE + idx + 1}
                      </td>
                      <td style={{ padding: '11px 14px', fontWeight: 600, color: BROWN, textTransform: 'capitalize' }}>
                        {log.userName}
                      </td>
                      <td style={{ padding: '11px 14px', color: 'rgba(var(--c-text-rgb), 0.85)', fontWeight: 500 }}>
                        {log.roleName || '—'}
                      </td>
                      <td style={{ padding: '11px 14px', color: BROWN, fontWeight: 500 }}>{log.action}</td>
                      <td style={{ padding: '10px 14px', lineHeight: 1.35 }}>
                        {log.aiUsage && log.aiUsage.totalTokens > 0 ? (
                          <div>
                            <div style={{ fontSize: 12, fontWeight: 700, color: BROWN }}>
                              {log.aiUsage.totalTokens.toLocaleString()} tokens
                            </div>
                            <div style={{ fontSize: 11, color: 'rgba(var(--c-text-rgb), 0.65)' }}>
                              {log.aiUsage.provider.toUpperCase()} · {log.aiUsage.model}
                            </div>
                          </div>
                        ) : (
                          <span style={{ color: 'rgba(var(--c-text-rgb), 0.4)' }}>—</span>
                        )}
                      </td>
                      <td style={{ padding: '11px 14px' }}>
                        <span
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 5,
                            padding: '2px 9px',
                            borderRadius: 999,
                            fontSize: 11,
                            fontWeight: 600,
                            color: log.status === 'SUCCESS' ? '#2E7D32' : '#C62828',
                            backgroundColor:
                              log.status === 'SUCCESS' ? 'rgba(46, 125, 50, 0.1)' : 'rgba(198, 40, 40, 0.1)',
                          }}
                        >
                          <span style={{ width: 6, height: 6, borderRadius: '50%', backgroundColor: 'currentColor' }} />
                          {log.status}
                        </span>
                      </td>
                      <td style={{ padding: '10px 14px', lineHeight: 1.35 }}>
                        <div style={{ fontSize: 12, fontWeight: 600, color: BROWN }}>
                          {formatDateOnly(log.createdAt)}
                        </div>
                        <div style={{ fontSize: 11, color: 'rgba(var(--c-text-rgb), 0.65)' }}>
                          {formatTimeOnly(log.createdAt)}
                        </div>
                      </td>
                      <td style={{ padding: '11px 14px', textAlign: 'right' }}>
                        <div style={{ display: 'inline-flex', gap: 8 }}>
                          <button
                            type="button"
                            aria-label="View details"
                            title="View Details"
                            onClick={() => setSelectedLog(log)}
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
                            <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" style={{ width: 17, height: 17 }}>
                              <path d="M7 10l5 5 5-5H7Z" />
                            </svg>
                          </button>
                          {canDelete && (
                            <button
                              type="button"
                              aria-label="Delete log"
                              title="Delete"
                              onClick={() => setDeletingLog(log)}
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
                    </tr>
                  ))}
                </tbody>
              )}
            </table>

            {(loading || items.length === 0) && (
              <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 13, color: 'rgba(var(--c-text-rgb), 0.6)' }}>
                {loading ? 'Loading audit logs...' : 'No audit logs found.'}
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
              Page <strong>{page}</strong> of <strong>{totalPages}</strong> ({total} logs)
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
        </div>
      </div>

      {/* Right-Side Details Drawer below Navbar (smooth slide, no dimmed backdrop) */}
      <div
        onClick={() => setSelectedLog(null)}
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
          pointerEvents: selectedLog ? 'auto' : 'none',
        }}
      >
        <div
          onClick={(e) => e.stopPropagation()}
          style={{
            width: 400,
            maxWidth: '90vw',
            height: '100%',
            backgroundColor: 'var(--c-card)',
            borderLeft: '1px solid rgba(var(--c-text-rgb), 0.16)',
            boxShadow: '-8px 0 28px rgba(var(--c-dark-rgb), 0.14)',
            display: 'flex',
            flexDirection: 'column',
            transform: selectedLog ? 'translateX(0)' : 'translateX(100%)',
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
            <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: BROWN }}>Audit Log Details</h3>
            <button
              type="button"
              aria-label="Close drawer"
              onClick={() => setSelectedLog(null)}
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

          {selectedLog && (
            <div style={{ flex: 1, padding: 20, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 16 }}>
              <DetailRow label="User Name" value={selectedLog.userName} capitalize />
              <DetailRow label="Role" value={selectedLog.roleName || '—'} />
              <DetailRow label="Module" value={selectedLog.module} />
              <DetailRow label="Action" value={selectedLog.action} />
              <DetailRow label="Target" value={selectedLog.target || '—'} />
              <DetailRow label="Status" value={selectedLog.status} />
              <DetailRow
                label="Date & Time"
                value={`${formatDateOnly(selectedLog.createdAt)} • ${formatTimeOnly(selectedLog.createdAt)}`}
              />

              {selectedLog.aiUsage && selectedLog.aiUsage.totalTokens > 0 && (
                <div style={{ borderTop: '1px solid rgba(var(--c-text-rgb), 0.12)', paddingTop: 14, display: 'flex', flexDirection: 'column', gap: 12 }}>
                  <span style={{ fontSize: 12, fontWeight: 700, color: BROWN, textTransform: 'uppercase', letterSpacing: 0.5 }}>
                    AI &amp; Token Usage
                  </span>
                  <DetailRow label="AI Provider" value={selectedLog.aiUsage.provider.toUpperCase()} />
                  <DetailRow label="Model" value={selectedLog.aiUsage.model || '—'} />
                  <DetailRow label="Prompt Tokens" value={selectedLog.aiUsage.promptTokens.toLocaleString()} />
                  <DetailRow label="Completion Tokens" value={selectedLog.aiUsage.completionTokens.toLocaleString()} />
                  <DetailRow label="Total Tokens" value={selectedLog.aiUsage.totalTokens.toLocaleString()} />
                </div>
              )}

              <div style={{ borderTop: '1px solid rgba(var(--c-text-rgb), 0.12)', paddingTop: 14, display: 'flex', flexDirection: 'column', gap: 12 }}>
                <span style={{ fontSize: 12, fontWeight: 700, color: BROWN, textTransform: 'uppercase', letterSpacing: 0.5 }}>
                  Meta Details
                </span>
                <DetailRow label="IP Address" value={selectedLog.meta?.ip || '—'} />
                <DetailRow label="Device" value={selectedLog.meta?.device || '—'} />
                <DetailRow label="Browser" value={selectedLog.meta?.browser || '—'} />
                <DetailRow label="Location" value={selectedLog.meta?.location || '—'} />
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Delete Confirmation Modal */}
      {deletingLog && (
        <div
          onClick={() => !deleting && setDeletingLog(null)}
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
                Delete this audit log entry?
              </p>
            </div>

            <div style={{ display: 'flex', gap: 8, width: '100%', marginTop: 4 }}>
              <button
                type="button"
                disabled={deleting}
                onClick={() => setDeletingLog(null)}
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
    </AppLayout>
  )
}

function DetailRow({ label, value, capitalize = false }: { label: string; value: string; capitalize?: boolean }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
      <span style={{ fontSize: 11, fontWeight: 500, color: 'rgba(var(--c-text-rgb), 0.55)' }}>{label}</span>
      <span
        style={{
          fontSize: 13,
          fontWeight: 600,
          color: BROWN,
          wordBreak: 'break-word',
          textTransform: capitalize ? 'capitalize' : undefined,
        }}
      >
        {value}
      </span>
    </div>
  )
}

export default AuditLog

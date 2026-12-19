import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { agentActionApi, type AgentActionItem, type AgentUser } from '../../api/agentApi'
import { getStoredUser } from '../../api/authApi'
import DueDate from '../../components/DueDate'
import { toast } from '../../components/Toast'
import { C, Icons } from './chatShared'

const fileToBase64 = (file: File): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result || ''))
    reader.onerror = () => reject(new Error('Failed to read file'))
    reader.readAsDataURL(file)
  })

const fmtDate = (iso?: string | null) => {
  if (!iso) return ''
  return new Date(iso).toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

const fmtBytes = (bytes: number) => {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

type AssignWorkModalProps = {
  open: boolean
  agentId: string
  chatId?: string | null
  initialText?: string
  onClose: () => void
  onCreated: (action: AgentActionItem) => void
}

export function AssignWorkModal({
  open,
  agentId,
  chatId = null,
  initialText = '',
  onClose,
  onCreated,
}: AssignWorkModalProps) {
  const currentUser = useMemo(() => getStoredUser(), [])
  const [assignees, setAssignees] = useState<AgentUser[]>([])
  const [loadingUsers, setLoadingUsers] = useState(false)
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [assignedTo, setAssignedTo] = useState('')
  const [dueAt, setDueAt] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!open) return
    const clean = initialText.trim()
    const firstLine = clean.split('\n')[0] || ''
    setTitle(firstLine.slice(0, 120))
    setDescription(clean)
    setDueAt('')
    setSaving(false)
    setLoadingUsers(true)
    agentActionApi
      .assignees(agentId)
      .then((list) => {
        setAssignees(list)
        const preferred = list.find((u) => u.id !== currentUser?.id) || list[0]
        setAssignedTo(preferred?.id || '')
      })
      .catch((err) => toast.error(err instanceof Error ? err.message : 'Failed to load users'))
      .finally(() => setLoadingUsers(false))
  }, [open, agentId, initialText, currentUser?.id])

  if (!open) return null

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!title.trim() || !assignedTo) return
    setSaving(true)
    try {
      const created = await agentActionApi.create(agentId, {
        title: title.trim(),
        description: description.trim(),
        assignedTo,
        chatId,
        dueAt: dueAt ? new Date(dueAt).toISOString() : null,
      })
      toast.success('Work assigned successfully')
      onCreated(created)
      onClose()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to assign work')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 60,
        backgroundColor: 'rgba(var(--c-text-rgb),0.35)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16,
      }}
    >
      <form
        onClick={(e) => e.stopPropagation()}
        onSubmit={submit}
        style={{
          width: '100%',
          maxWidth: 480,
          backgroundColor: 'var(--c-card)',
          borderRadius: 14,
          border: `1px solid ${C.border}`,
          boxShadow: '0 20px 50px rgba(var(--c-dark-rgb),0.2)',
          padding: 20,
          display: 'flex',
          flexDirection: 'column',
          gap: 14,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <span style={{ fontSize: 16, fontWeight: 700, color: C.brown }}>Assign Work</span>
          <button
            type="button"
            onClick={onClose}
            style={{ border: 'none', background: 'transparent', color: C.muted, cursor: 'pointer', fontSize: 18, lineHeight: 1 }}
          >
            ×
          </button>
        </div>

        <label style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
          <span style={{ fontSize: 12, fontWeight: 600, color: C.brown }}>Assign To (Agent Access Users)</span>
          <select
            value={assignedTo}
            onChange={(e) => setAssignedTo(e.target.value)}
            disabled={loadingUsers || assignees.length === 0}
            required
            style={{
              height: 38,
              padding: '0 10px',
              borderRadius: 8,
              border: `1px solid ${C.border}`,
              fontSize: 13,
              color: C.brown,
              backgroundColor: 'var(--c-card)',
              outline: 'none',
            }}
          >
            {loadingUsers ? (
              <option value="">Loading users...</option>
            ) : assignees.length === 0 ? (
              <option value="">No accessible users found</option>
            ) : (
              assignees.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.userName || u.email} {u.id === currentUser?.id ? '(You)' : `(${u.email})`}
                </option>
              ))
            )}
          </select>
        </label>

        <label style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
          <span style={{ fontSize: 12, fontWeight: 600, color: C.brown }}>Task Title</span>
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            maxLength={200}
            required
            placeholder="e.g. Check last month ONOV weather report"
            style={{
              height: 38,
              padding: '0 10px',
              borderRadius: 8,
              border: `1px solid ${C.border}`,
              fontSize: 13,
              color: C.brown,
              outline: 'none',
            }}
          />
        </label>

        <label style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
          <span style={{ fontSize: 12, fontWeight: 600, color: C.brown }}>Details / Context</span>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={4}
            maxLength={4000}
            placeholder="Add details or instructions for the assignee..."
            style={{
              padding: '8px 10px',
              borderRadius: 8,
              border: `1px solid ${C.border}`,
              fontSize: 13,
              color: C.brown,
              fontFamily: 'inherit',
              resize: 'vertical',
              outline: 'none',
            }}
          />
        </label>

        <label style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
          <span style={{ fontSize: 12, fontWeight: 600, color: C.brown }}>
            Due Date <span style={{ fontWeight: 500, color: C.muted }}>(optional)</span>
          </span>
          <input
            type="datetime-local"
            value={dueAt}
            onChange={(e) => setDueAt(e.target.value)}
            style={{ height: 38, boxSizing: 'border-box', padding: '0 10px', borderRadius: 8, border: `1px solid ${C.border}`, fontSize: 13, color: C.brown, backgroundColor: 'var(--c-card)', outline: 'none' }}
          />
        </label>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 4 }}>
          <button
            type="button"
            onClick={onClose}
            style={{
              height: 36,
              padding: '0 14px',
              borderRadius: 8,
              border: `1px solid ${C.border}`,
              backgroundColor: 'var(--c-card)',
              color: C.brown,
              fontWeight: 600,
              fontSize: 13,
              cursor: 'pointer',
            }}
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving || !title.trim() || !assignedTo}
            style={{
              height: 36,
              padding: '0 16px',
              borderRadius: 8,
              border: 'none',
              backgroundColor: 'var(--c-button-2)',
              color: 'var(--c-button-ink)',
              fontWeight: 600,
              fontSize: 13,
              cursor: saving ? 'not-allowed' : 'pointer',
              opacity: saving ? 0.7 : 1,
            }}
          >
            {saving ? 'Assigning...' : 'Assign Work'}
          </button>
        </div>
      </form>
    </div>
  )
}

type AgentActionsPanelProps = {
  agentId?: string
  agentName: string
  onBack: () => void
  onCountChange?: (pendingCount: number) => void
}

export function AgentActionsPanel({ agentId, agentName, onBack, onCountChange }: AgentActionsPanelProps) {
  const currentUser = useMemo(() => getStoredUser(), [])
  const [actions, setActions] = useState<AgentActionItem[]>([])
  const [loading, setLoading] = useState(true)
  const [tab, setTab] = useState<'all' | 'to_me' | 'by_me'>('all')
  const [selected, setSelected] = useState<AgentActionItem | null>(null)
  const [assignOpen, setAssignOpen] = useState(false)

  // Complete form state
  const [reviewText, setReviewText] = useState('')
  const [pendingFiles, setPendingFiles] = useState<{ fileName: string; mimeType: string; dataBase64: string; size: number }[]>([])
  const [completing, setCompleting] = useState(false)

  const onCountChangeRef = useRef(onCountChange)
  onCountChangeRef.current = onCountChange

  const load = useCallback(async () => {
    if (!agentId) return
    setLoading(true)
    try {
      const list = await agentActionApi.list(agentId)
      setActions(list)
      onCountChangeRef.current?.(list.filter((a) => a.status === 'pending').length)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to load actions')
    } finally {
      setLoading(false)
    }
  }, [agentId])

  useEffect(() => {
    load()
  }, [load])

  const filtered = useMemo(() => {
    if (tab === 'to_me') return actions.filter((a) => a.assignedTo?.id === currentUser?.id)
    if (tab === 'by_me') return actions.filter((a) => a.assignedBy?.id === currentUser?.id)
    return actions
  }, [actions, tab, currentUser?.id])

  const toMePending = useMemo(
    () => actions.filter((a) => a.status === 'pending' && a.assignedTo?.id === currentUser?.id).length,
    [actions, currentUser?.id],
  )

  const openDetail = (item: AgentActionItem) => {
    setSelected(item)
    setReviewText(item.reviewText || '')
    setPendingFiles([])
  }

  const handleFilePick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || [])
    e.target.value = ''
    if (!files.length) return
    if (pendingFiles.length + files.length > 5) {
      toast.error('Maximum 5 attachments allowed')
      return
    }
    try {
      const converted = await Promise.all(
        files.map(async (f) => {
          const isAllowed = f.type.startsWith('image/') || f.type === 'application/pdf'
          if (!isAllowed) throw new Error(`${f.name}: Only images and PDFs are allowed`)
          if (f.size > 10 * 1024 * 1024) throw new Error(`${f.name}: Must be under 10 MB`)
          return {
            fileName: f.name,
            mimeType: f.type,
            dataBase64: await fileToBase64(f),
            size: f.size,
          }
        }),
      )
      setPendingFiles((prev) => [...prev, ...converted])
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to attach file')
    }
  }

  const handleComplete = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!agentId || !selected || !reviewText.trim()) return
    setCompleting(true)
    try {
      const updated = await agentActionApi.complete(agentId, selected.id, {
        reviewText: reviewText.trim(),
        attachments: pendingFiles.map(({ fileName, mimeType, dataBase64 }) => ({
          fileName,
          mimeType,
          dataBase64,
        })),
      })
      toast.success('Action marked as completed')
      setActions((prev) => {
        const next = prev.map((a) => (a.id === updated.id ? updated : a))
        onCountChange?.(next.filter((a) => a.status === 'pending').length)
        return next
      })
      setSelected(updated)
      setPendingFiles([])
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to complete action')
    } finally {
      setCompleting(false)
    }
  }

  const handleDelete = async (item: AgentActionItem) => {
    if (!agentId) return
    try {
      await agentActionApi.remove(agentId, item.id)
      toast.success('Action deleted')
      setActions((prev) => {
        const next = prev.filter((a) => a.id !== item.id)
        onCountChange?.(next.filter((a) => a.status === 'pending').length)
        return next
      })
      if (selected?.id === item.id) setSelected(null)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to delete action')
    }
  }

  const canCompleteSelected =
    selected &&
    selected.status === 'pending' &&
    (selected.assignedTo?.id === currentUser?.id || currentUser?.typeofUser === 'superadmin')

  const canDeleteSelected =
    selected && (selected.assignedBy?.id === currentUser?.id || currentUser?.typeofUser === 'superadmin')

  const tabBtn = (key: 'all' | 'to_me' | 'by_me', label: string, badge?: number) => {
    const active = tab === key
    return (
      <button
        type="button"
        onClick={() => setTab(key)}
        style={{
          height: 32,
          padding: '0 12px',
          borderRadius: 8,
          border: `1px solid ${active ? C.brown : C.border}`,
          backgroundColor: active ? 'var(--c-button)' : 'var(--c-card)',
          color: active ? 'var(--c-button-ink)' : C.brown,
          fontWeight: 600,
          fontSize: 12,
          cursor: 'pointer',
          display: 'inline-flex',
          alignItems: 'center',
          gap: 6,
        }}
      >
        {label}
        {typeof badge === 'number' && badge > 0 && (
          <span
            style={{
              padding: '1px 6px',
              borderRadius: 999,
              fontSize: 11,
              backgroundColor: active ? C.orange : 'rgba(var(--c-accent-soft-rgb),0.15)',
              color: active ? '#FFFFFF' : C.orange,
            }}
          >
            {badge}
          </span>
        )}
      </button>
    )
  }

  return (
    <div className="ch-in" style={{ minHeight: '100%', boxSizing: 'border-box', display: 'flex', flexDirection: 'column', padding: '18px 24px', gap: 14 }}>
      {/* Top toolbar */}
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          {tabBtn('all', `All (${actions.length})`)}
          {tabBtn('to_me', 'Assigned to Me', toMePending)}
          {tabBtn('by_me', 'Assigned by Me')}
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <button
            type="button"
            onClick={onBack}
            style={{
              height: 34,
              padding: '0 12px',
              borderRadius: 8,
              border: `1px solid ${C.border}`,
              backgroundColor: 'var(--c-card)',
              color: C.brown,
              fontWeight: 600,
              fontSize: 12,
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
            }}
          >
            {Icons.back()} Back to chat
          </button>
          {agentId && (
            <button
              type="button"
              onClick={() => setAssignOpen(true)}
              style={{
                height: 34,
                padding: '0 14px',
                borderRadius: 8,
                border: 'none',
                backgroundColor: 'var(--c-button-2)',
                color: 'var(--c-button-ink)',
                fontWeight: 600,
                fontSize: 12,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
              }}
            >
              {Icons.plus(14)} Assign Work
            </button>
          )}
        </div>
      </div>

      {/* Action list */}
      {loading ? (
        <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', color: C.muted, fontSize: 14 }}>
          Loading actions...
        </div>
      ) : filtered.length === 0 ? (
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 8, padding: 32, textAlign: 'center' }}>
          <span style={{ fontSize: 16, fontWeight: 700, color: C.brown }}>No Actions Found</span>
          <span style={{ fontSize: 13, color: C.muted }}>
            Assign work from {agentName}&apos;s chat messages or click &ldquo;Assign Work&rdquo;.
          </span>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {filtered.map((item) => {
            const isCompleted = item.status === 'completed'
            const isMine = item.assignedTo?.id === currentUser?.id
            return (
              <div
                key={item.id}
                onClick={() => openDetail(item)}
                style={{
                  padding: '14px 16px',
                  borderRadius: 12,
                  border: `1px solid ${C.border}`,
                  backgroundColor: 'var(--c-card)',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 14,
                  transition: 'box-shadow .15s',
                }}
              >
                <div style={{ minWidth: 0, flex: 1, display: 'flex', flexDirection: 'column', gap: 4 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <span style={{ fontWeight: 700, fontSize: 14, color: C.brown }}>{item.title}</span>
                    <span
                      style={{
                        padding: '2px 8px',
                        borderRadius: 999,
                        fontSize: 11,
                        fontWeight: 700,
                        backgroundColor: isCompleted ? 'rgba(46,125,50,0.12)' : 'rgba(var(--c-accent-soft-rgb),0.14)',
                        color: isCompleted ? '#2E7D32' : '#E65100',
                      }}
                    >
                      {isCompleted ? 'Completed' : 'Pending'}
                    </span>
                  </div>
                  {item.description && (
                    <span style={{ fontSize: 12, color: C.muted, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {item.description}
                    </span>
                  )}
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, fontSize: 11, color: C.muted, marginTop: 2 }}>
                    <span>By: <strong style={{ color: C.brown }}>{item.assignedBy?.userName || item.assignedBy?.email}</strong></span>
                    <span>To: <strong style={{ color: C.brown }}>{item.assignedTo?.userName || item.assignedTo?.email}</strong></span>
                    <span>{fmtDate(item.createdAt)}</span>
                    {item.dueAt && !isCompleted && <DueDate dueAt={item.dueAt} />}
                    {item.attachments.length > 0 && <span>📎 {item.attachments.length} file(s)</span>}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation()
                    openDetail(item)
                  }}
                  style={{
                    height: 32,
                    padding: '0 12px',
                    borderRadius: 8,
                    border: `1px solid ${C.border}`,
                    backgroundColor: !isCompleted && isMine ? 'var(--c-button-2)' : C.cream,
                    color: !isCompleted && isMine ? 'var(--c-button-ink)' : C.brown,
                    fontWeight: 600,
                    fontSize: 12,
                    cursor: 'pointer',
                    flexShrink: 0,
                  }}
                >
                  {!isCompleted && isMine ? 'Review & Complete' : 'View'}
                </button>
              </div>
            )
          })}
        </div>
      )}

      {/* Detail & Complete Modal */}
      {selected && (
        <div
          onClick={() => setSelected(null)}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 60,
            backgroundColor: 'rgba(var(--c-text-rgb),0.35)',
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
              maxWidth: 540,
              maxHeight: '88vh',
              overflowY: 'auto',
              backgroundColor: 'var(--c-card)',
              borderRadius: 14,
              border: `1px solid ${C.border}`,
              boxShadow: '0 20px 50px rgba(var(--c-dark-rgb),0.2)',
              padding: 22,
              display: 'flex',
              flexDirection: 'column',
              gap: 14,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 10 }}>
              <div>
                <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: C.brown }}>{selected.title}</h3>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginTop: 6, fontSize: 12, color: C.muted }}>
                  <span>By: <strong style={{ color: C.brown }}>{selected.assignedBy?.userName || selected.assignedBy?.email}</strong></span>
                  <span>To: <strong style={{ color: C.brown }}>{selected.assignedTo?.userName || selected.assignedTo?.email}</strong></span>
                  <span>{fmtDate(selected.createdAt)}</span>
                  {selected.dueAt && selected.status !== 'completed' && <DueDate dueAt={selected.dueAt} />}
                </div>
              </div>
              <span
                style={{
                  padding: '3px 10px',
                  borderRadius: 999,
                  fontSize: 11,
                  fontWeight: 700,
                  backgroundColor: selected.status === 'completed' ? 'rgba(46,125,50,0.12)' : 'rgba(var(--c-accent-soft-rgb),0.14)',
                  color: selected.status === 'completed' ? '#2E7D32' : '#E65100',
                  flexShrink: 0,
                }}
              >
                {selected.status === 'completed' ? 'Completed' : 'Pending'}
              </span>
            </div>

            {selected.description && (
              <div style={{ padding: 12, borderRadius: 10, backgroundColor: C.cream, fontSize: 13, color: C.brown, whiteSpace: 'pre-wrap', lineHeight: 1.55 }}>
                {selected.description}
              </div>
            )}

            {selected.status === 'completed' ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10, borderTop: `1px solid ${C.border}`, paddingTop: 12 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: C.muted }}>
                  <strong style={{ color: C.brown }}>Assignee Review</strong>
                  {selected.completedAt && <span>Completed {fmtDate(selected.completedAt)}</span>}
                </div>
                <div style={{ padding: 12, borderRadius: 10, border: `1px solid ${C.border}`, fontSize: 13, color: C.brown, whiteSpace: 'pre-wrap', lineHeight: 1.55 }}>
                  {selected.reviewText || 'No review notes.'}
                </div>
                {selected.attachments.length > 0 && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    <strong style={{ fontSize: 12, color: C.brown }}>Attachments ({selected.attachments.length})</strong>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                      {selected.attachments.map((att) => (
                        <button
                          key={att.fileName}
                          type="button"
                          onClick={() =>
                            agentId &&
                            agentActionApi
                              .openAttachment(agentId, selected.id, att.fileName, att.originalName)
                              .catch((err) => toast.error(err instanceof Error ? err.message : 'Failed to open file'))
                          }
                          style={{
                            padding: '6px 10px',
                            borderRadius: 8,
                            border: `1px solid ${C.border}`,
                            backgroundColor: C.cream,
                            color: C.brown,
                            fontSize: 12,
                            fontWeight: 600,
                            cursor: 'pointer',
                          }}
                        >
                          📎 {att.originalName} ({fmtBytes(att.size)})
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ) : canCompleteSelected ? (
              <form onSubmit={handleComplete} style={{ display: 'flex', flexDirection: 'column', gap: 12, borderTop: `1px solid ${C.border}`, paddingTop: 12 }}>
                <label style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                  <span style={{ fontSize: 12, fontWeight: 700, color: C.brown }}>Your Review / Findings *</span>
                  <textarea
                    value={reviewText}
                    onChange={(e) => setReviewText(e.target.value)}
                    rows={3}
                    required
                    maxLength={4000}
                    placeholder="Write your review or findings before marking complete..."
                    style={{
                      padding: '8px 10px',
                      borderRadius: 8,
                      border: `1px solid ${C.border}`,
                      fontSize: 13,
                      color: C.brown,
                      fontFamily: 'inherit',
                      resize: 'vertical',
                      outline: 'none',
                    }}
                  />
                </label>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <span style={{ fontSize: 12, fontWeight: 700, color: C.brown }}>Attach Image or PDF (Optional, max 5)</span>
                  <input type="file" accept="image/*,application/pdf" multiple onChange={handleFilePick} style={{ fontSize: 12, color: C.brown }} />
                  {pendingFiles.length > 0 && (
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                      {pendingFiles.map((f, idx) => (
                        <span
                          key={`${f.fileName}-${idx}`}
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 6,
                            padding: '4px 8px',
                            borderRadius: 6,
                            backgroundColor: C.cream,
                            border: `1px solid ${C.border}`,
                            fontSize: 11,
                            color: C.brown,
                          }}
                        >
                          {f.fileName} ({fmtBytes(f.size)})
                          <button
                            type="button"
                            onClick={() => setPendingFiles((prev) => prev.filter((_, i) => i !== idx))}
                            style={{ border: 'none', background: 'transparent', color: C.muted, cursor: 'pointer', fontWeight: 700 }}
                          >
                            ×
                          </button>
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                  <button
                    type="submit"
                    disabled={completing || !reviewText.trim()}
                    style={{
                      height: 36,
                      padding: '0 16px',
                      borderRadius: 8,
                      border: 'none',
                      backgroundColor: '#2E7D32',
                      color: '#FFFFFF',
                      fontWeight: 600,
                      fontSize: 13,
                      cursor: completing ? 'not-allowed' : 'pointer',
                      opacity: completing ? 0.7 : 1,
                    }}
                  >
                    {completing ? 'Completing...' : 'Mark as Complete'}
                  </button>
                </div>
              </form>
            ) : (
              <div style={{ padding: 10, borderRadius: 8, backgroundColor: 'rgba(var(--c-accent-soft-rgb),0.08)', fontSize: 12, color: C.brown }}>
                Waiting for <strong>{selected.assignedTo?.userName || selected.assignedTo?.email}</strong> to review and mark as complete.
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 4 }}>
              {canDeleteSelected ? (
                <button
                  type="button"
                  onClick={() => handleDelete(selected)}
                  style={{
                    height: 32,
                    padding: '0 12px',
                    borderRadius: 8,
                    border: '1px solid rgba(198,40,40,0.3)',
                    backgroundColor: 'var(--c-card)',
                    color: '#C62828',
                    fontWeight: 600,
                    fontSize: 12,
                    cursor: 'pointer',
                  }}
                >
                  Delete Action
                </button>
              ) : (
                <span />
              )}
              <button
                type="button"
                onClick={() => setSelected(null)}
                style={{
                  height: 32,
                  padding: '0 14px',
                  borderRadius: 8,
                  border: `1px solid ${C.border}`,
                  backgroundColor: 'var(--c-card)',
                  color: C.brown,
                  fontWeight: 600,
                  fontSize: 12,
                  cursor: 'pointer',
                }}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {agentId && (
        <AssignWorkModal
          open={assignOpen}
          agentId={agentId}
          onClose={() => setAssignOpen(false)}
          onCreated={(created) => {
            setActions((prev) => {
              const next = [created, ...prev]
              onCountChange?.(next.filter((a) => a.status === 'pending').length)
              return next
            })
          }}
        />
      )}
    </div>
  )
}

import { useEffect, useRef, useState } from 'react'
import { MAX_APPROVERS, approvalApi, type Approver } from '../api/approvalApi'
import { getStoredUser, hasPermission } from '../api/authApi'
import { lifecycleApi, type LifecycleStage } from '../api/lifecycleApi'
import Dropdown from '../components/Dropdown'
import { toast } from '../components/Toast'
import EmptyState from '../components/EmptyState'

const NAVY = 'var(--c-text)'
const MUTED = 'rgba(var(--c-text-rgb), 0.65)'
const BORDER = '1px solid rgba(var(--c-text-rgb), 0.14)'
const PAGE_SIZE = 8

type Row = { key: number; approverId: string; stageId: string }

const css = `
.af-x { width: 30px; height: 30px; flex-shrink: 0; display: inline-flex; align-items: center; justify-content: center; border: 1px solid rgba(220, 38, 38, 0.3); border-radius: 4px; background: var(--c-card); color: #C62828; cursor: pointer; }
.af-x:hover { background: rgba(220, 38, 38, 0.06); }
.af-grid { display: grid; grid-template-columns: minmax(180px, 1fr) minmax(180px, 1fr) 80px; align-items: center; column-gap: 12px; }
`

// Who approves a new agent: one row per lifecycle stage. The same person can have several rows.
// The rows are approved one by one, in the order of their stage.
// First letter capital, the rest small: mani -> Mani
const nameCase = (name: string) => name.charAt(0).toUpperCase() + name.slice(1).toLowerCase()

function ApproversPanel({ onOpenLifecycle }: { onOpenLifecycle?: () => void }) {
  const canEdit = hasPermission(getStoredUser(), 'teams_permission', 'edit')
  const [people, setPeople] = useState<Approver[]>([])
  const [stages, setStages] = useState<LifecycleStage[]>([])
  const [rows, setRows] = useState<Row[]>([])
  const [note, setNote] = useState('Loading approvers...')
  const [saving, setSaving] = useState(false)
  const nextKey = useRef(1)
  const [page, setPage] = useState(1)

  const toRows = (approvers: Approver[], list: Approver[], activeStages: LifecycleStage[]) =>
    approvers.map((a) => ({
      key: nextKey.current++,
      // Someone who was removed or made inactive has to be picked again
      approverId: list.some((p) => p.id === a.id) ? a.id : '',
      stageId: (a.stages || []).map((s) => s.id).find((id) => activeStages.some((s) => s.id === id)) || '',
    }))

  useEffect(() => {
    Promise.all([approvalApi.getPeople(), approvalApi.getFlow(), lifecycleApi.list()])
      .then(([list, flow, allStages]) => {
        const activeStages = allStages.filter((s) => s.isActive)
        setPeople(list)
        setStages(activeStages)
        setRows(toRows(flow.approvers, list, activeStages))
        setNote('')
      })
      .catch((err) => setNote(err instanceof Error ? err.message : 'Failed to load approvers'))
  }, [])

  const complete = rows.length > 0 && rows.every((r) => r.approverId && r.stageId)
  // Approval order: by the order of each row's stage
  const stageOrder = (r: Row) => stages.find((s) => s.id === r.stageId)?.order ?? Infinity
  const order = rows.filter((r) => r.stageId).sort((a, b) => stageOrder(a) - stageOrder(b))
  const lastKey = order.at(-1)?.key

  const update = (key: number, changes: Partial<Row>) => setRows((list) => list.map((r) => (r.key === key ? { ...r, ...changes } : r)))
  const totalPages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE))
  const current = Math.min(page, totalPages)
  const pageRows = rows.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE)

  // A new row goes to the end, so the last page opens to show it
  const addRow = () => {
    setRows((list) => [...list, { key: nextKey.current++, approverId: '', stageId: '' }])
    setPage(Math.ceil((rows.length + 1) / PAGE_SIZE))
  }
  const removeRow = (key: number) => setRows((list) => list.filter((r) => r.key !== key))

  const save = async () => {
    setSaving(true)
    try {
      const flow = await approvalApi.saveFlow(rows.map((r) => ({ approverId: r.approverId, stageId: r.stageId })))
      setRows(toRows(flow.approvers, people, stages))
      toast.success('Approvers flow saved')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save approvers')
    } finally {
      setSaving(false)
    }
  }

  const hint = !complete ? (rows.length === 0 ? 'Add at least one approver' : 'Select a stage and a user in every row') : undefined

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <style>{css}</style>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', marginBottom: 16 }}>
        <div>
          <h2 style={{ margin: 0, fontSize: 17, fontWeight: 700, color: NAVY }}>Approvers Flow</h2>
        </div>
        {canEdit && !note && (
          <div style={{ display: 'flex', gap: 8 }}>
            <button
              type="button"
              onClick={addRow}
              disabled={rows.length >= MAX_APPROVERS || rows.length >= stages.length}
              style={{ height: 36, padding: '0 16px', borderRadius: 4, border: BORDER, backgroundColor: 'var(--c-card)', color: NAVY, fontSize: 13, fontWeight: 600, cursor: 'pointer', opacity: rows.length >= MAX_APPROVERS || rows.length >= stages.length ? 0.5 : 1 }}
            >
              + Add Approver
            </button>
            <button
              type="button"
              onClick={save}
              disabled={saving || !complete}
              title={hint}
              style={{ height: 36, padding: '0 18px', borderRadius: 4, border: 0, backgroundColor: 'var(--c-button)', color: 'var(--c-button-ink)', fontSize: 13, fontWeight: 600, cursor: saving || !complete ? 'not-allowed' : 'pointer', opacity: saving || !complete ? 0.5 : 1 }}
            >
              {saving ? 'Saving...' : 'Save'}
            </button>
          </div>
        )}
      </div>

      <div style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column', border: BORDER, borderRadius: 4, overflow: 'hidden' }}>
        {/* The headings show also when there are no rows */}
        <div className="af-grid" style={{ flexShrink: 0, padding: '11px 14px', backgroundColor: 'var(--c-tint-2)', borderBottom: BORDER, fontSize: 12, fontWeight: 600, color: MUTED }}>
          <span>Lifecycle Stage</span>
          <span>Approver</span>
          <span>{canEdit ? 'Actions' : ''}</span>
        </div>
        {note || stages.length === 0 || rows.length === 0 ? (
          <EmptyState>
            {note ||
              (stages.length === 0 ? (
                <>
                  <span style={{ display: 'block' }}>No active lifecycle stages yet. Add the stages first, then add approvers here.</span>
                  {onOpenLifecycle && (
                    <button type="button" onClick={onOpenLifecycle} style={{ marginTop: 12, height: 34, padding: '0 16px', borderRadius: 4, border: 0, backgroundColor: 'var(--c-button)', color: 'var(--c-button-ink)', fontSize: 13, fontWeight: 600, cursor: 'pointer' }}>
                      Go to Agent Lifecycle
                    </button>
                  )}
                </>
              ) : (
                `No approvers yet. New agents open without approval.${canEdit ? ' Click "+ Add Approver".' : ''}`
              ))}
          </EmptyState>
        ) : (
          <div style={{ flex: 1, minHeight: 0, overflowY: 'auto' }}>
            {pageRows.map((row) => {
              const person = people.find((p) => p.id === row.approverId)
              // The last approver gives the final approval, the others move the agent on
              const isLast = row.key === lastKey
              const missing = person ? [!person.can.view && 'View', isLast ? !person.can.approve && 'Approve' : !person.can.move && 'Move to Next'].filter(Boolean) : []
              const taken = new Set(rows.filter((r) => r.key !== row.key).map((r) => r.stageId))
              return (
                <div key={row.key} style={{ padding: '10px 14px', borderBottom: BORDER }}>
                  <div className="af-grid">
                    <Dropdown
                      label="Lifecycle stage"
                      value={row.stageId}
                      placeholder="Select stage"
                      disabled={!canEdit}
                      // A stage in another row cannot be picked again
                      options={stages.filter((s) => s.id === row.stageId || !taken.has(s.id)).map((s) => ({ value: s.id, label: s.name }))}
                      onChange={(v) => update(row.key, { stageId: v })}
                      style={{ minWidth: 0 }}
                    />
                    <Dropdown
                      label="Approver"
                      value={row.approverId}
                      placeholder="Select user"
                      disabled={!canEdit}
                      options={people.map((p) => ({ value: p.id, label: nameCase(p.userName), hint: p.roleName }))}
                      onChange={(v) => update(row.key, { approverId: v })}
                      style={{ minWidth: 0 }}
                    />
                    <span>
                      {canEdit && (
                        <button type="button" className="af-x" title="Remove" aria-label={`Remove ${person?.userName || 'approver'}`} onClick={() => removeRow(row.key)}>
                          <svg viewBox="0 0 24 24" width={15} height={15} fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                            <path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6M10 11v6M14 11v6" />
                          </svg>
                        </button>
                      )}
                    </span>
                  </div>
                  {person && missing.length > 0 && (
                    <p role="alert" style={{ margin: '8px 0 0', fontSize: 12, fontWeight: 600, color: '#B45309' }}>
                      {person.userName} cannot do this yet. In the Permission tab, tick {missing.join(' and ')} under Approval &amp; Governance for the role &quot;{person.roleName}&quot;.
                    </p>
                  )}
                </div>
              )
            })}
          </div>
        )}
        <div style={{ flexShrink: 0, marginTop: 'auto', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10, padding: '10px 14px', borderTop: BORDER, fontSize: 13, color: MUTED }}>
          <span>
            Page <strong>{current}</strong> of <strong>{totalPages}</strong> ({rows.length} {rows.length === 1 ? 'approver' : 'approvers'})
          </span>
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="button" disabled={current <= 1} onClick={() => setPage(current - 1)} style={{ height: 32, padding: '0 14px', borderRadius: 4, fontSize: 12, fontWeight: 600, border: BORDER, backgroundColor: 'var(--c-card)', color: NAVY, cursor: current <= 1 ? 'not-allowed' : 'pointer', opacity: current <= 1 ? 0.45 : 1 }}>
              Previous
            </button>
            <button type="button" disabled={current >= totalPages} onClick={() => setPage(current + 1)} style={{ height: 32, padding: '0 14px', borderRadius: 4, fontSize: 12, fontWeight: 600, border: 0, backgroundColor: 'var(--c-button)', color: 'var(--c-button-ink)', cursor: current >= totalPages ? 'not-allowed' : 'pointer', opacity: current >= totalPages ? 0.45 : 1 }}>
              Next
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

export default ApproversPanel

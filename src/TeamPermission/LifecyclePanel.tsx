import { useEffect, useState, type CSSProperties, type FormEvent, type ReactNode } from 'react'
import { getStoredUser, hasPermission } from '../api/authApi'
import { lifecycleApi, type LifecycleStage, type LifecycleStagePayload } from '../api/lifecycleApi'
import Dropdown from '../components/Dropdown'
import EmptyState from '../components/EmptyState'
import { toast } from '../components/Toast'
import { Modal } from '../IntelligentHub/AgentModals'

const NAVY = 'var(--c-text)'
const PAGE_SIZE = 8
const MUTED = 'rgba(var(--c-text-rgb), 0.65)'
const BORDER = '1px solid rgba(var(--c-text-rgb), 0.14)'

const cell: CSSProperties = { padding: '12px 14px', textAlign: 'left', verticalAlign: 'middle' }
const button: CSSProperties = { height: 36, padding: '0 16px', borderRadius: 4, fontSize: 13, fontWeight: 600, cursor: 'pointer', whiteSpace: 'nowrap' }
const input: CSSProperties = {
  width: '100%',
  height: 38,
  boxSizing: 'border-box',
  padding: '0 12px',
  borderRadius: 4,
  border: '1px solid rgba(var(--c-text-rgb), 0.22)',
  backgroundColor: 'var(--c-card)',
  color: NAVY,
  fontSize: 14,
  fontFamily: 'inherit',
  outline: 'none',
}
const label: CSSProperties = { display: 'flex', flexDirection: 'column', gap: 6, fontSize: 13, fontWeight: 600, color: NAVY }
const star = <span style={{ color: '#C62828' }}> *</span>

const css = `
.lc-icon { width: 30px; height: 30px; display: inline-flex; align-items: center; justify-content: center; border: 1px solid rgba(var(--c-text-rgb), 0.14); border-radius: 4px; background: var(--c-card); cursor: pointer; transition: background-color .15s, border-color .15s; }
.lc-icon:hover { background: rgba(var(--c-text-rgb), 0.06); border-color: rgba(var(--c-text-rgb), 0.3); }
.lc-icon:focus-visible { outline: 2px solid var(--c-main); outline-offset: 1px; }
`

const ICONS = {
  view: (
    <>
      <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z" />
      <circle cx="12" cy="12" r="3" />
    </>
  ),
  edit: (
    <>
      <path d="M12 20h9" />
      <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" />
    </>
  ),
  delete: <path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6M10 11v6M14 11v6" />,
}

function IconButton({ kind, name, color, onClick }: { kind: keyof typeof ICONS; name: string; color: string; onClick: () => void }) {
  const title = kind[0].toUpperCase() + kind.slice(1)
  return (
    <button type="button" className="lc-icon" title={title} aria-label={`${title} ${name}`} onClick={onClick} style={{ color }}>
      <svg viewBox="0 0 24 24" width={15} height={15} fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        {ICONS[kind]}
      </svg>
    </button>
  )
}

const StatusText = ({ active }: { active: boolean }) => <span style={{ fontWeight: 600, color: active ? '#15803D' : MUTED }}>{active ? 'Active' : 'Inactive'}</span>

type FormProps = { stage: LifecycleStage | null; stages: LifecycleStage[]; onSaved: () => void; onClose: () => void }

function StageForm({ stage, stages, onSaved, onClose }: FormProps) {
  const nextOrder = Math.max(0, ...stages.map((s) => s.order)) + 1
  const [name, setName] = useState(stage?.name || '')
  const [order, setOrder] = useState(String(stage?.order ?? nextOrder))
  const [isActive, setIsActive] = useState(stage?.isActive ?? true)
  const [saving, setSaving] = useState(false)

  const others = stages.filter((s) => s.id !== stage?.id)
  const orderNumber = Number(order)
  const nameTaken = others.some((s) => s.name.toLowerCase() === name.trim().toLowerCase())
  const orderTaken = others.some((s) => s.order === orderNumber)
  const problem = !name.trim()
    ? 'Enter a stage name'
    : nameTaken
      ? `"${name.trim()}" already exists`
      : !Number.isInteger(orderNumber) || orderNumber < 1 || orderNumber > 999
        ? 'Order must be a whole number from 1 to 999'
        : orderTaken
          ? `Another stage already has order ${orderNumber}`
          : ''

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (problem || saving) return
    const payload: LifecycleStagePayload = { name: name.trim(), order: orderNumber, isActive }
    setSaving(true)
    try {
      if (stage) await lifecycleApi.update(stage.id, payload)
      else await lifecycleApi.create(payload)
      toast.success(stage ? 'Stage saved' : 'Stage added')
      onSaved()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save the stage')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal
      title={stage ? 'Edit Stage' : 'Add Stage'}
      onClose={onClose}
      width={480}
      footer={
        <>
          <button type="button" onClick={onClose} style={{ ...button, border: BORDER, backgroundColor: 'var(--c-card)', color: NAVY }}>
            Cancel
          </button>
          <button type="submit" form="stage-form" disabled={Boolean(problem) || saving} style={{ ...button, border: 0, backgroundColor: 'var(--c-button)', color: 'var(--c-button-ink)', opacity: problem || saving ? 0.5 : 1 }}>
            {saving ? 'Saving...' : 'Save'}
          </button>
        </>
      }
    >
      <form id="stage-form" onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 110px', gap: 12 }}>
          <label style={label}>
            <span>Stage Name{star}</span>
            <input autoFocus style={input} value={name} maxLength={40} onChange={(e) => setName(e.target.value)} placeholder="e.g. Validate" />
          </label>
          <label style={label}>
            <span>Order{star}</span>
            <input type="number" min={1} max={999} style={input} value={order} onChange={(e) => setOrder(e.target.value)} />
          </label>
        </div>
        <div style={label}>
          <span>Status{star}</span>
          <div role="radiogroup" aria-label="Status" style={{ display: 'flex', width: 220, height: 38, border: BORDER, borderRadius: 4, overflow: 'hidden' }}>
            {[true, false].map((on) => (
              <button
                key={String(on)}
                type="button"
                role="radio"
                aria-checked={isActive === on}
                onClick={() => setIsActive(on)}
                style={{ flex: 1, border: 0, fontSize: 13, fontWeight: 600, cursor: 'pointer', backgroundColor: isActive === on ? 'var(--c-main)' : 'var(--c-card)', color: isActive === on ? 'var(--c-button-ink)' : NAVY }}
              >
                {on ? 'Active' : 'Inactive'}
              </button>
            ))}
          </div>
        </div>
        {(nameTaken || orderTaken) && <p style={{ margin: 0, fontSize: 12, color: '#C62828' }}>{problem}</p>}
      </form>
    </Modal>
  )
}

function Detail({ name, children, first }: { name: string; children: ReactNode; first?: boolean }) {
  return (
    <div style={{ display: 'grid', gridTemplateColumns: '110px 1fr', gap: 12, padding: '10px 0', borderTop: first ? 0 : BORDER, fontSize: 14, color: NAVY }}>
      <span style={{ fontSize: 13, color: MUTED }}>{name}</span>
      <span style={{ overflowWrap: 'anywhere', lineHeight: 1.5 }}>{children}</span>
    </div>
  )
}

// Master list of the stages an agent goes through: view, add, edit and delete
function LifecyclePanel() {
  const user = getStoredUser()
  const canAdd = hasPermission(user, 'teams_permission', 'add')
  const canEdit = hasPermission(user, 'teams_permission', 'edit')
  const canDelete = hasPermission(user, 'teams_permission', 'delete')
  const [stages, setStages] = useState<LifecycleStage[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  // 'new', a stage to change, or null when the form is closed
  const [editing, setEditing] = useState<LifecycleStage | 'new' | null>(null)
  const [viewing, setViewing] = useState<LifecycleStage | null>(null)
  const [deleting, setDeleting] = useState<LifecycleStage | null>(null)
  const [busy, setBusy] = useState(false)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [page, setPage] = useState(1)

  const words = search.trim().toLowerCase()
  const shown = stages.filter(
    (s) => (statusFilter === 'all' || s.isActive === (statusFilter === 'active')) && s.name.toLowerCase().includes(words),
  )
  const totalPages = Math.max(1, Math.ceil(shown.length / PAGE_SIZE))
  const current = Math.min(page, totalPages)
  const rows = shown.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE)
  const filtered = words !== '' || statusFilter !== 'all'
  // A new search or filter starts on the first page
  const change = (set: (value: string) => void) => (value: string) => {
    set(value)
    setPage(1)
  }
  const clearFilters = () => {
    setSearch('')
    setStatusFilter('all')
    setPage(1)
  }

  const load = () =>
    lifecycleApi
      .list()
      .then(setStages)
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load stages'))
      .finally(() => setLoading(false))

  useEffect(() => {
    void load()
  }, [])

  const saved = () => {
    setEditing(null)
    void load()
  }

  const remove = async () => {
    if (!deleting) return
    setBusy(true)
    try {
      await lifecycleApi.remove(deleting.id)
      setStages((list) => list.filter((s) => s.id !== deleting.id))
      toast.success('Stage deleted')
      setDeleting(null)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to delete the stage')
    } finally {
      setBusy(false)
    }
  }

  const message = loading
    ? 'Loading stages...'
    : error ||
      (stages.length === 0 ? `No stages yet.${canAdd ? ' Click "+ Add Stage" to add one.' : ''}` : shown.length === 0 ? 'No stages match your search or filter.' : '')

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16, height: '100%', minHeight: 0 }}>
      <style>{css}</style>
      <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
        <h2 style={{ margin: '0 auto 0 0', fontSize: 18, fontWeight: 700, color: NAVY }}>Agent Lifecycle</h2>
        <label className="c-field" style={{ display: 'flex', alignItems: 'center', gap: 8, width: 260, maxWidth: '100%', height: 38, padding: '0 12px', boxSizing: 'border-box', borderRadius: 4, border: '1px solid rgba(var(--c-text-rgb), 0.22)', backgroundColor: 'var(--c-card)' }}>
          <svg viewBox="0 0 24 24" width={16} height={16} fill="none" stroke="rgba(var(--c-text-rgb), 0.55)" strokeWidth={2} strokeLinecap="round" aria-hidden="true">
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-3.5-3.5" />
          </svg>
          <input type="search" value={search} onChange={(e) => change(setSearch)(e.target.value)} placeholder="Search stage" aria-label="Search stages" style={{ flex: 1, minWidth: 0, border: 0, outline: 'none', fontSize: 13, color: NAVY, background: 'transparent' }} />
        </label>
        <Dropdown
          label="Filter by status"
          value={statusFilter}
          options={[
            { value: 'all', label: 'All status' },
            { value: 'active', label: 'Active' },
            { value: 'inactive', label: 'Inactive' },
          ]}
          onChange={change(setStatusFilter)}
          style={{ width: 150 }}
        />
        {filtered && (
          <button type="button" onClick={clearFilters} style={{ ...button, height: 38, border: 0, background: 'transparent', color: 'var(--c-main)' }}>
            Clear
          </button>
        )}
        {canAdd && (
          <button type="button" onClick={() => setEditing('new')} style={{ ...button, height: 38, border: 0, backgroundColor: 'var(--c-button)', color: 'var(--c-button-ink)' }}>
            + Add Stage
          </button>
        )}
      </div>

      {/* Fills the rest of the panel: the rows scroll and the pagination stays at the bottom */}
      <div style={{ flex: 1, minHeight: 160, display: 'flex', flexDirection: 'column', border: BORDER, borderRadius: 4, overflow: 'hidden' }}>
        <div style={{ flex: message ? '0 0 auto' : 1, minHeight: 0, overflow: 'auto' }}>
          <table style={{ width: '100%', minWidth: 480, borderCollapse: 'collapse', fontSize: 13, color: NAVY }}>
            <thead>
              <tr style={{ position: 'sticky', top: 0, zIndex: 1, backgroundColor: 'var(--c-tint-2)' }}>
                {['Order', 'Stage', 'Status', 'Actions'].map((h) => (
                  <th key={h} scope="col" style={{ ...cell, fontSize: 12, fontWeight: 600, color: MUTED, whiteSpace: 'nowrap' }}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((s) => (
                <tr key={s.id} style={{ borderTop: BORDER }}>
                  <td style={{ ...cell, width: 70, fontWeight: 700 }}>{s.order}</td>
                  <td style={{ ...cell, fontWeight: 600, overflowWrap: 'anywhere' }}>{s.name}</td>
                  <td style={{ ...cell, width: 90 }}>
                    <StatusText active={s.isActive} />
                  </td>
                  <td style={{ ...cell, width: 130 }}>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <IconButton kind="view" name={s.name} color="var(--c-main)" onClick={() => setViewing(s)} />
                      {canEdit && <IconButton kind="edit" name={s.name} color={NAVY} onClick={() => setEditing(s)} />}
                      {canDelete && <IconButton kind="delete" name={s.name} color="#C62828" onClick={() => setDeleting(s)} />}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {message ? (
          <EmptyState error={Boolean(error)}>{message}</EmptyState>
        ) : (
          <div style={{ flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10, padding: '10px 14px', borderTop: BORDER, fontSize: 13, color: MUTED }}>
            <span>
              Page <strong>{current}</strong> of <strong>{totalPages}</strong> ({shown.length} {shown.length === 1 ? 'stage' : 'stages'})
            </span>
            <div style={{ display: 'flex', gap: 8 }}>
              <button type="button" disabled={current <= 1} onClick={() => setPage(current - 1)} style={{ ...button, height: 32, padding: '0 14px', fontSize: 12, border: BORDER, backgroundColor: 'var(--c-card)', color: NAVY, cursor: current <= 1 ? 'not-allowed' : 'pointer', opacity: current <= 1 ? 0.45 : 1 }}>
                Previous
              </button>
              <button type="button" disabled={current >= totalPages} onClick={() => setPage(current + 1)} style={{ ...button, height: 32, padding: '0 14px', fontSize: 12, border: 0, backgroundColor: 'var(--c-button)', color: 'var(--c-button-ink)', cursor: current >= totalPages ? 'not-allowed' : 'pointer', opacity: current >= totalPages ? 0.45 : 1 }}>
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      {editing && <StageForm stage={editing === 'new' ? null : editing} stages={stages} onSaved={saved} onClose={() => setEditing(null)} />}

      {viewing && (
        <Modal title={viewing.name} onClose={() => setViewing(null)} width={460}>
          <Detail name="Order" first>
            {viewing.order}
          </Detail>
          <Detail name="Stage">{viewing.name}</Detail>
          <Detail name="Status">
            <StatusText active={viewing.isActive} />
          </Detail>
        </Modal>
      )}

      {deleting && (
        <Modal
          title="Delete stage"
          onClose={() => setDeleting(null)}
          width={420}
          footer={
            <>
              <button type="button" onClick={() => setDeleting(null)} style={{ ...button, border: BORDER, backgroundColor: 'var(--c-card)', color: NAVY }}>
                Cancel
              </button>
              <button type="button" disabled={busy} onClick={remove} style={{ ...button, border: 0, backgroundColor: '#C62828', color: '#FFFFFF', opacity: busy ? 0.6 : 1 }}>
                {busy ? 'Deleting...' : 'Delete'}
              </button>
            </>
          }
        >
          <p style={{ margin: 0, fontSize: 14, lineHeight: 1.6, color: NAVY }}>
            Delete <strong>{deleting.name}</strong>? This cannot be undone. To stop using it for a while, edit it and set it to Inactive.
          </p>
        </Modal>
      )}
    </div>
  )
}

export default LifecyclePanel

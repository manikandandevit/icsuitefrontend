import { useEffect, useState, type CSSProperties, type FormEvent, type ReactNode } from 'react'
import { getStoredUser, hasPermission } from '../api/authApi'
import { RISKS, riskTierApi, type RiskLevel, type RiskTierItem, type RiskTierPayload } from '../api/riskTierApi'
import Dropdown from '../components/Dropdown'
import EmptyState from '../components/EmptyState'
import RiskBadge from '../components/RiskBadge'
import { toast } from '../components/Toast'
import { Modal } from '../IntelligentHub/AgentModals'

const NAVY = 'var(--c-text)'
const PAGE_SIZE = 8
const MUTED = 'rgba(var(--c-text-rgb), 0.65)'
const BORDER = '1px solid rgba(var(--c-text-rgb), 0.14)'

const RISK_OPTIONS = (Object.keys(RISKS) as RiskLevel[]).map((value) => ({ value, label: RISKS[value].label }))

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
.rt-icon { width: 30px; height: 30px; display: inline-flex; align-items: center; justify-content: center; border: 1px solid rgba(var(--c-text-rgb), 0.14); border-radius: 4px; background: var(--c-card); cursor: pointer; transition: background-color .15s, border-color .15s; }
.rt-icon:hover { background: rgba(var(--c-text-rgb), 0.06); border-color: rgba(var(--c-text-rgb), 0.3); }
.rt-desc { display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.rt-icon:focus-visible { outline: 2px solid var(--c-main); outline-offset: 1px; }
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
  delete: (
    <>
      <path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6M10 11v6M14 11v6" />
    </>
  ),
}

function IconButton({ kind, name, color, onClick }: { kind: keyof typeof ICONS; name: string; color: string; onClick: () => void }) {
  const title = kind[0].toUpperCase() + kind.slice(1)
  return (
    <button type="button" className="rt-icon" title={title} aria-label={`${title} ${name}`} onClick={onClick} style={{ color }}>
      <svg viewBox="0 0 24 24" width={15} height={15} fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        {ICONS[kind]}
      </svg>
    </button>
  )
}

const StatusText = ({ active }: { active: boolean }) => <span style={{ fontWeight: 600, color: active ? '#15803D' : MUTED }}>{active ? 'Active' : 'Inactive'}</span>

type FormProps = { tier: RiskTierItem | null; tiers: RiskTierItem[]; onSaved: (tier: RiskTierItem) => void; onClose: () => void }

function TierForm({ tier, tiers, onSaved, onClose }: FormProps) {
  const [level, setLevel] = useState(tier?.level || '')
  const [risk, setRisk] = useState<RiskLevel | ''>(tier?.risk || '')
  const [description, setDescription] = useState(tier?.description || '')
  const [isActive, setIsActive] = useState(tier?.isActive ?? true)
  const [saving, setSaving] = useState(false)

  const taken = tiers.some((t) => t.id !== tier?.id && t.level.toLowerCase() === level.trim().toLowerCase())
  const problem = !level.trim() ? 'Enter a level' : taken ? `"${level.trim()}" already exists` : !risk ? 'Select a risk' : ''

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (problem || saving || !risk) return
    const payload: RiskTierPayload = { level: level.trim(), risk, description: description.trim(), isActive }
    setSaving(true)
    try {
      const saved = tier ? await riskTierApi.update(tier.id, payload) : await riskTierApi.create(payload)
      toast.success(tier ? 'Tier saved' : 'Tier added')
      onSaved(saved)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save the tier')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal
      title={tier ? 'Edit Tier' : 'Add Tier'}
      onClose={onClose}
      width={480}
      footer={
        <>
          <button type="button" onClick={onClose} style={{ ...button, border: BORDER, backgroundColor: 'var(--c-card)', color: NAVY }}>
            Cancel
          </button>
          <button type="submit" form="tier-form" disabled={Boolean(problem) || saving} style={{ ...button, border: 0, backgroundColor: 'var(--c-button)', color: 'var(--c-button-ink)', opacity: problem || saving ? 0.5 : 1 }}>
            {saving ? 'Saving...' : 'Save'}
          </button>
        </>
      }
    >
      <form id="tier-form" onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          <label style={label}>
            <span>Level{star}</span>
            <input autoFocus style={input} value={level} maxLength={30} onChange={(e) => setLevel(e.target.value)} placeholder="e.g. Tier 1" />
          </label>
          <div style={label}>
            <span>Risk{star}</span>
            <Dropdown label="Risk" value={risk} options={RISK_OPTIONS} placeholder="Select risk" onChange={(v) => setRisk(v as RiskLevel)} />
          </div>
        </div>
        <label style={label}>
          <span>Description</span>
          <textarea
            style={{ ...input, height: 'auto', minHeight: 80, padding: '10px 12px', resize: 'vertical', lineHeight: 1.5, fontWeight: 400 }}
            value={description}
            maxLength={1000}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="e.g. Client-facing work or sensitive data"
          />
        </label>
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
        {taken && <p style={{ margin: 0, fontSize: 12, color: '#C62828' }}>{problem}</p>}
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

// Master list of agent risk tiers: view, add, edit and delete
function RiskTiersPanel() {
  const user = getStoredUser()
  const canAdd = hasPermission(user, 'teams_permission', 'add')
  const canEdit = hasPermission(user, 'teams_permission', 'edit')
  const canDelete = hasPermission(user, 'teams_permission', 'delete')
  const [tiers, setTiers] = useState<RiskTierItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  // 'new', a tier to change, or null when the form is closed
  const [editing, setEditing] = useState<RiskTierItem | 'new' | null>(null)
  const [viewing, setViewing] = useState<RiskTierItem | null>(null)
  const [deleting, setDeleting] = useState<RiskTierItem | null>(null)
  const [busy, setBusy] = useState(false)
  const [search, setSearch] = useState('')
  const [riskFilter, setRiskFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState('all')

  const words = search.trim().toLowerCase()
  const shown = tiers.filter(
    (t) =>
      (riskFilter === 'all' || t.risk === riskFilter) &&
      (statusFilter === 'all' || t.isActive === (statusFilter === 'active')) &&
      `${t.level} ${t.description}`.toLowerCase().includes(words),
  )
  const [page, setPage] = useState(1)
  const totalPages = Math.max(1, Math.ceil(shown.length / PAGE_SIZE))
  const current = Math.min(page, totalPages)
  const rows = shown.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE)
  // A new search or filter starts on the first page
  const change = (set: (value: string) => void) => (value: string) => {
    set(value)
    setPage(1)
  }

  const filtered = words !== '' || riskFilter !== 'all' || statusFilter !== 'all'
  const clearFilters = () => {
    setSearch('')
    setRiskFilter('all')
    setStatusFilter('all')
    setPage(1)
  }

  const load = () =>
    riskTierApi
      .list()
      .then(setTiers)
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load tiers'))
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
      await riskTierApi.remove(deleting.id)
      setTiers((list) => list.filter((t) => t.id !== deleting.id))
      toast.success('Tier deleted')
      setDeleting(null)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to delete the tier')
    } finally {
      setBusy(false)
    }
  }

  const message = loading
    ? 'Loading tiers...'
    : error ||
      (tiers.length === 0 ? `No tiers yet.${canAdd ? ' Click "+ Add Tier" to add one.' : ''}` : shown.length === 0 ? 'No tiers match your search or filter.' : '')

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18, height: '100%', minHeight: 0 }}>
      <style>{css}</style>
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
        <div>
          <h2 style={{ margin: 0, fontSize: 18, fontWeight: 700, color: NAVY }}>Risk Tiers</h2>
          <p style={{ margin: '4px 0 0', fontSize: 13, color: MUTED }}>Risk tiers for agents.</p>
        </div>
        {canAdd && (
          <button type="button" onClick={() => setEditing('new')} style={{ ...button, border: 0, backgroundColor: 'var(--c-button)', color: 'var(--c-button-ink)' }}>
            + Add Tier
          </button>
        )}
      </div>

      <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
        <label className="c-field" style={{ display: 'flex', alignItems: 'center', gap: 8, width: 260, maxWidth: '100%', marginRight: 'auto', height: 38, padding: '0 12px', boxSizing: 'border-box', borderRadius: 4, border: '1px solid rgba(var(--c-text-rgb), 0.22)', backgroundColor: 'var(--c-card)' }}>
          <svg viewBox="0 0 24 24" width={16} height={16} fill="none" stroke="rgba(var(--c-text-rgb), 0.55)" strokeWidth={2} strokeLinecap="round" aria-hidden="true">
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-3.5-3.5" />
          </svg>
          <input type="search" value={search} onChange={(e) => change(setSearch)(e.target.value)} placeholder="Search level or description" aria-label="Search tiers" style={{ flex: 1, minWidth: 0, border: 0, outline: 'none', fontSize: 13, color: NAVY, background: 'transparent' }} />
        </label>
        <Dropdown label="Filter by risk" value={riskFilter} options={[{ value: 'all', label: 'All risks' }, ...RISK_OPTIONS]} onChange={change(setRiskFilter)} style={{ width: 160 }} />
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
      </div>

      {/* Fills the rest of the panel: the rows scroll and the pagination stays at the bottom */}
      <div style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column', border: BORDER, borderRadius: 4, overflow: 'hidden' }}>
        <div style={{ flex: message ? '0 0 auto' : 1, minHeight: 0, overflow: 'auto' }}>
          <table style={{ width: '100%', minWidth: 640, borderCollapse: 'collapse', fontSize: 13, color: NAVY }}>
          <thead>
            <tr style={{ position: 'sticky', top: 0, zIndex: 1, backgroundColor: 'var(--c-tint-2)' }}>
              {['Level', 'Risk', 'Description', 'Status', 'Actions'].map((h) => (
                <th key={h} scope="col" style={{ ...cell, fontSize: 12, fontWeight: 600, color: MUTED, whiteSpace: 'nowrap' }}>
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((t) => (
              <tr key={t.id} style={{ borderTop: BORDER }}>
                <td style={{ ...cell, width: 140, fontWeight: 700, overflowWrap: 'anywhere' }}>{t.level}</td>
                <td style={{ ...cell, width: 120 }}>
                  <RiskBadge risk={t.risk} />
                </td>
                <td style={{ ...cell, color: MUTED, lineHeight: 1.5, overflowWrap: 'anywhere' }}>
                  {/* Two lines here, the whole text in View */}
                  <span className="rt-desc" title={t.description}>
                    {t.description || '-'}
                  </span>
                </td>
                <td style={{ ...cell, width: 90 }}>
                  <StatusText active={t.isActive} />
                </td>
                <td style={{ ...cell, width: 130 }}>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <IconButton kind="view" name={t.level} color="var(--c-main)" onClick={() => setViewing(t)} />
                    {canEdit && <IconButton kind="edit" name={t.level} color={NAVY} onClick={() => setEditing(t)} />}
                    {canDelete && <IconButton kind="delete" name={t.level} color="#C62828" onClick={() => setDeleting(t)} />}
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
              Page <strong>{current}</strong> of <strong>{totalPages}</strong> ({shown.length} {shown.length === 1 ? 'tier' : 'tiers'})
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

      {editing && <TierForm tier={editing === 'new' ? null : editing} tiers={tiers} onSaved={saved} onClose={() => setEditing(null)} />}

      {viewing && (
        <Modal title={viewing.level} onClose={() => setViewing(null)} width={460}>
          <Detail name="Level" first>
            {viewing.level}
          </Detail>
          <Detail name="Risk">
            <RiskBadge risk={viewing.risk} />
          </Detail>
          <Detail name="Description">{viewing.description || '-'}</Detail>
          <Detail name="Status">
            <StatusText active={viewing.isActive} />
          </Detail>
        </Modal>
      )}

      {deleting && (
        <Modal
          title="Delete tier"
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
            Delete <strong>{deleting.level}</strong>? This cannot be undone. To stop using it for a while, edit it and set it to Inactive.
          </p>
        </Modal>
      )}
    </div>
  )
}

export default RiskTiersPanel

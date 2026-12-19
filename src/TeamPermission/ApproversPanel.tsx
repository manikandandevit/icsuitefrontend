import { useEffect, useState } from 'react'
import { MAX_APPROVERS, approvalApi, approverLabel, type Approver } from '../api/approvalApi'
import { getStoredUser, hasPermission } from '../api/authApi'
import Dropdown from '../components/Dropdown'
import { toast } from '../components/Toast'
import EmptyState from '../components/EmptyState'

const NAVY = 'var(--c-text)'
const MUTED = 'rgba(var(--c-text-rgb), 0.65)'

const COUNTS = Array.from({ length: MAX_APPROVERS }, (_, i) => ({ value: String(i + 1), label: String(i + 1) }))

// How many approvers a new agent needs, and who they are, in order
function ApproversPanel() {
  const canEdit = hasPermission(getStoredUser(), 'teams_permission', 'edit')
  const [people, setPeople] = useState<Approver[]>([])
  // 0 until a number is selected: no approver rows are shown then
  const [count, setCount] = useState(0)
  // Always 10 places, so picks come back when the number goes down and up again
  const [picked, setPicked] = useState<string[]>(Array(MAX_APPROVERS).fill(''))
  const [note, setNote] = useState('Loading approvers...')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    Promise.all([approvalApi.getPeople(), approvalApi.getFlow()])
      .then(([list, flow]) => {
        setPeople(list)
        // Someone who was removed or made inactive has to be picked again
        const ids = flow.approvers.map((a) => (list.some((p) => p.id === a.id) ? a.id : ''))
        setCount(ids.length)
        setPicked([...ids, ...Array(MAX_APPROVERS - ids.length).fill('')])
        setNote('')
      })
      .catch((err) => setNote(err instanceof Error ? err.message : 'Failed to load approvers'))
  }, [])

  const inUse = picked.slice(0, count)
  const complete = count > 0 && inUse.every(Boolean)

  const pick = (index: number, id: string) => setPicked((list) => list.map((p, i) => (i === index ? id : p)))

  const changeCount = (next: number) => {
    setCount(next)
    // A hidden pick may have been given to someone else meanwhile: keep the first one only
    setPicked((list) => list.map((id, i) => (list.indexOf(id) < i ? '' : id)))
  }

  const save = async () => {
    setSaving(true)
    try {
      await approvalApi.saveFlow(inUse)
      toast.success('Approvers flow saved')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save approvers')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', marginBottom: 16 }}>
        <div>
          <h2 style={{ margin: 0, fontSize: 17, fontWeight: 700, color: NAVY }}>Approvers Flow</h2>
          <p style={{ margin: '4px 0 0', fontSize: 13, color: MUTED }}>A new agent goes to these approvers one by one. It can be opened after the last one approves.</p>
        </div>
        {canEdit && !note && (
          <button
            type="button"
            onClick={save}
            disabled={saving || !complete}
            title={complete ? undefined : 'Select the number and a user for every approver first'}
            style={{ height: 36, padding: '0 18px', borderRadius: 4, border: 0, backgroundColor: 'var(--c-button)', color: 'var(--c-button-ink)', fontSize: 13, fontWeight: 600, cursor: saving || !complete ? 'not-allowed' : 'pointer', opacity: saving || !complete ? 0.5 : 1 }}
          >
            {saving ? 'Saving...' : 'Save'}
          </button>
        )}
      </div>

      {note ? (
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', border: '1px solid rgba(var(--c-text-rgb), 0.12)', borderRadius: 6 }}>
          <EmptyState>{note}</EmptyState>
        </div>
      ) : (
        <div style={{ flex: 1, minHeight: 0, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16, padding: '14px 16px', borderRadius: 6, backgroundColor: 'var(--c-tint-2)', border: '1px solid rgba(var(--c-text-rgb), 0.12)', fontSize: 14, fontWeight: 700, color: NAVY }}>
            Number of approvers
            <Dropdown label="Number of approvers" value={count ? String(count) : ''} options={COUNTS} disabled={!canEdit} onChange={(v) => changeCount(Number(v))} style={{ width: 110 }} />
          </div>

          {inUse.map((id, i) => {
            const person = people.find((p) => p.id === id)
            // The last approver gives the final approval, the others move the agent on
            const isLast = i === count - 1
            const missing = person
              ? [!person.can.view && 'View', isLast ? !person.can.approve && 'Approve' : !person.can.move && 'Move to Next'].filter(Boolean)
              : []
            return (
              <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap', padding: '12px 16px', borderRadius: 6, border: '1px solid rgba(var(--c-text-rgb), 0.12)' }}>
                <span style={{ width: 26, height: 26, flexShrink: 0, borderRadius: '50%', backgroundColor: 'var(--c-main)', color: 'var(--c-button-ink)', fontSize: 12, fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{i + 1}</span>
                <span style={{ flex: '1 1 150px', fontSize: 14, fontWeight: 700, color: NAVY }}>{approverLabel(i)}</span>
                <Dropdown
                  label={approverLabel(i)}
                  value={id}
                  placeholder="Select user"
                  disabled={!canEdit}
                  options={people.filter((p) => p.id === id || !inUse.includes(p.id)).map((p) => ({ value: p.id, label: p.userName, hint: p.roleName }))}
                  onChange={(v) => pick(i, v)}
                  style={{ flex: '2 1 260px', minWidth: 0 }}
                />
                {person && missing.length > 0 && (
                  <span role="alert" style={{ flexBasis: '100%', fontSize: 12, fontWeight: 600, color: '#B45309' }}>
                    {person.userName} cannot do this yet. In the Permission tab, tick {missing.join(' and ')} under Approval &amp; Governance for the role &quot;{person.roleName}&quot;.
                  </span>
                )}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

export default ApproversPanel

const NAVY = 'var(--c-text)'

type Props = { changed: boolean; saving: boolean; onCancel: () => void; onSave: () => void }

function SaveBar({ changed, saving, onCancel, onSave }: Props) {
  return (
    <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
      {changed && (
        <button type="button" onClick={onCancel} disabled={saving} style={{ height: 40, padding: '0 18px', borderRadius: 6, border: '1px solid rgba(var(--c-text-rgb), 0.2)', backgroundColor: 'var(--c-card)', color: NAVY, fontSize: 13, fontWeight: 600, cursor: 'pointer' }}>
          Cancel
        </button>
      )}
      <button type="button" onClick={onSave} disabled={!changed || saving} style={{ height: 40, padding: '0 22px', borderRadius: 6, border: 0, backgroundColor: 'var(--c-button)', color: 'var(--c-button-ink)', fontSize: 13, fontWeight: 600, cursor: changed ? 'pointer' : 'not-allowed', opacity: changed && !saving ? 1 : 0.5 }}>
        {saving ? 'Saving...' : 'Save changes'}
      </button>
    </div>
  )
}

export default SaveBar

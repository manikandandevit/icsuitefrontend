import { useState, type CSSProperties, type FormEvent } from 'react'
import type { CustomCapability } from '../api/agentApi'
import { Modal } from './AgentModals'

const MUTED = 'rgba(var(--c-text-rgb), 0.6)'
const input: CSSProperties = {
  width: '100%',
  boxSizing: 'border-box',
  padding: '10px 12px',
  fontSize: 14,
  fontFamily: 'inherit',
  fontWeight: 400,
  color: 'var(--c-text)',
  backgroundColor: 'var(--c-card)',
  border: '1px solid rgba(var(--c-text-rgb), 0.15)',
  borderRadius: 6,
  outline: 'none',
}
const label: CSSProperties = { display: 'flex', flexDirection: 'column', gap: 6, fontSize: 13, fontWeight: 600, color: 'var(--c-text)' }
const button: CSSProperties = { height: 38, padding: '0 18px', borderRadius: 6, fontSize: 14, fontWeight: 600, cursor: 'pointer' }
const star = <span style={{ color: '#C62828' }}> *</span>

type Props = {
  /** The capability to change, or null for a new one */
  capability: CustomCapability | null
  /** Names that are already used, in lower case */
  usedNames: string[]
  onSave: (capability: CustomCapability) => void
  onDelete: (key: string) => void
  onClose: () => void
}

function CapabilityModal({ capability, usedNames, onSave, onDelete, onClose }: Props) {
  const [name, setName] = useState(capability?.name || '')
  const [rule, setRule] = useState(capability?.rule || '')
  const [description, setDescription] = useState(capability?.description || '')
  const isUsed = usedNames.includes(name.trim().toLowerCase())
  const canSave = name.trim().length >= 2 && Boolean(rule.trim()) && !isUsed

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (!canSave) return
    onSave({
      key: capability?.key || `custom_${Date.now().toString(36)}`,
      name: name.trim(),
      rule: rule.trim(),
      description: description.trim(),
    })
  }

  return (
    <Modal
      title={capability ? 'Edit Capability' : 'Create Capability'}
      onClose={onClose}
      width={520}
      footer={
        <>
          {capability && (
            <button type="button" onClick={() => onDelete(capability.key)} style={{ ...button, marginRight: 'auto', border: '1px solid rgba(220, 38, 38, 0.35)', backgroundColor: 'var(--c-card)', color: '#C62828' }}>
              Delete
            </button>
          )}
          <button type="button" onClick={onClose} style={{ ...button, border: '1px solid rgba(var(--c-text-rgb), 0.15)', backgroundColor: 'var(--c-card)', color: 'var(--c-text)' }}>
            Cancel
          </button>
          <button type="submit" form="capability-form" disabled={!canSave} style={{ ...button, border: 'none', backgroundColor: 'var(--c-button)', color: 'var(--c-button-ink)', opacity: canSave ? 1 : 0.5 }}>
            Save
          </button>
        </>
      }
    >
      <form id="capability-form" onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <label style={label}>
          <span>Capability Name{star}</span>
          <input className="ca-input" autoFocus style={input} value={name} maxLength={60} onChange={(e) => setName(e.target.value)} placeholder="e.g. Supplier check" />
          {isUsed && <span style={{ fontSize: 12, fontWeight: 500, color: '#C62828' }}>This name is already used</span>}
        </label>
        <label style={label}>
          <span>Purpose{star}</span>
          <textarea
            className="ca-input"
            style={{ ...input, minHeight: 120, resize: 'vertical', lineHeight: 1.5 }}
            value={rule}
            maxLength={2000}
            onChange={(e) => setRule(e.target.value)}
            placeholder="e.g. Compare the supplier with our policy. Answer Pass or Fail first, then give the reasons."
          />
          <span style={{ fontSize: 12, fontWeight: 400, color: MUTED }}>What the agent must do, step by step. It follows this exactly.</span>
        </label>
        <label style={label}>
          <span>Description</span>
          <input className="ca-input" style={input} value={description} maxLength={200} onChange={(e) => setDescription(e.target.value)} placeholder="e.g. When someone asks about a supplier" />
          <span style={{ fontSize: 12, fontWeight: 400, color: MUTED }}>What it is for and when to use it.</span>
        </label>
        <p style={{ margin: 0, fontSize: 12, lineHeight: 1.5, color: MUTED }}>
          It can read this agent&apos;s sources. If the purpose needs tasks, emails, reports or calculations, also select that capability in the list.
        </p>
      </form>
    </Modal>
  )
}

export default CapabilityModal

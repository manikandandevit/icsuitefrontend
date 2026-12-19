import type { ReactNode } from 'react'
import { agentActionApi, type AgentActionRow, type ReviewRow, type WorkRow } from '../api/agentApi'
import { reviewApi } from '../api/reviewApi'
import { toast } from '../components/Toast'
import { Modal } from '../IntelligentHub/AgentModals'
import { formatTime } from '../Settings/formatTime'

const NAVY = 'var(--c-text)'
const MUTED = 'rgba(var(--c-text-rgb), 0.65)'

export const KIND_LABELS: Record<AgentActionRow['kind'], string> = { work: 'Assigned work', review: 'Agent approval' }

export function StatusLabel({ status }: { status: AgentActionRow['status'] }) {
  const done = status === 'completed'
  return (
    <span style={{ display: 'inline-block', padding: '3px 10px', borderRadius: 999, fontSize: 12, fontWeight: 600, whiteSpace: 'nowrap', color: done ? '#15803D' : '#B45309', backgroundColor: done ? 'rgba(22, 163, 74, 0.12)' : 'rgba(245, 158, 11, 0.14)' }}>
      {done ? 'Completed' : 'Pending'}
    </span>
  )
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div style={{ minWidth: 0 }}>
      <div style={{ marginBottom: 4, fontSize: 12, color: MUTED }}>{label}</div>
      <div style={{ fontSize: 14, lineHeight: 1.55, color: NAVY, whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{children}</div>
    </div>
  )
}

type FileLink = { key: string; name: string; open: () => Promise<void> }

function Files({ files }: { files: FileLink[] }) {
  if (files.length === 0) return null
  return (
    <span style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 6, marginTop: 6 }}>
      {files.map((f) => (
        <button key={f.key} type="button" onClick={() => f.open().catch((err) => toast.error(err instanceof Error ? err.message : 'Failed to open the file'))} style={{ padding: 0, border: 0, background: 'none', color: 'var(--c-main-ink)', fontSize: 14, fontWeight: 600, textAlign: 'left', overflowWrap: 'anywhere', cursor: 'pointer' }}>
          {f.name}
        </button>
      ))}
    </span>
  )
}

function WorkFields({ action }: { action: WorkRow }) {
  return (
    <>
      {action.dueAt && <Field label="Due">{formatTime(action.dueAt)}</Field>}
      {action.description && <Field label="Description">{action.description}</Field>}
      {action.reviewText && <Field label="Review">{action.reviewText}</Field>}
      {action.attachments.length > 0 && (
        <Field label="Files">
          <Files files={action.attachments.map((f) => ({ key: f.fileName, name: f.originalName, open: () => agentActionApi.openAttachment(action.agentId, action.id, f.fileName, f.originalName) }))} />
        </Field>
      )}
    </>
  )
}

function ReviewFields({ action }: { action: ReviewRow }) {
  const { decision, decidedBy, isWaiting, question, answer } = action.review
  const result = decision
    ? `${decision === 'approved' ? 'Approved' : 'Rejected'} by ${decidedBy || 'a deleted user'}`
    : isWaiting
      ? 'Waiting for this approver'
      : 'Waiting for the approvers before'
  return (
    <>
      <Field label="Result">{result}</Field>
      {[
        { label: 'Question from the approver', message: question, none: 'No question was asked' },
        { label: 'Answer from the creator', message: answer, none: 'Not answered yet' },
      ].map(({ label, message, none }, i) =>
        // Without a question there is no answer to wait for
        i === 1 && !question ? null : (
          <Field key={label} label={label}>
            {message?.text ?? none}
            <Files files={(message?.attachments ?? []).map((f) => ({ key: f.id, name: f.name, open: () => reviewApi.openAttachment(action.agentId, message!.id, f) }))} />
          </Field>
        ),
      )}
    </>
  )
}

// Everything about one action, to read only
function ActionDetails({ action, onClose }: { action: AgentActionRow; onClose: () => void }) {
  return (
    <Modal title={action.title} onClose={onClose}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 16 }}>
          <Field label="Agent">{action.agentName}</Field>
          <Field label="Status">
            <StatusLabel status={action.status} />
          </Field>
          <Field label={action.kind === 'work' ? 'Assigned by' : 'Agent created by'}>{action.assignedBy?.userName || 'Deleted user'}</Field>
          <Field label={action.kind === 'work' ? 'Assigned to' : 'Approver'}>{action.assignedTo?.userName || 'Deleted user'}</Field>
          <Field label="Assigned on">{formatTime(action.createdAt)}</Field>
          <Field label="Completed on">{action.completedAt ? formatTime(action.completedAt) : '-'}</Field>
        </div>
        {action.kind === 'work' ? <WorkFields action={action} /> : <ReviewFields action={action} />}
      </div>
    </Modal>
  )
}

export default ActionDetails

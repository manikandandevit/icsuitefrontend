import type { AgentApproval } from '../api/agentApi'

const AMBER = { color: '#B45309', backgroundColor: 'rgba(245, 158, 11, 0.16)' }
const BLUE = { color: 'var(--c-main-ink)', backgroundColor: 'rgba(var(--c-main-rgb), 0.12)' }
const GREEN = { color: '#15803D', backgroundColor: 'rgba(22, 163, 74, 0.12)' }
const RED = { color: '#C62828', backgroundColor: 'rgba(220, 38, 38, 0.1)' }

export const LABELS = ['Pending', 'Review pending', 'Answer submitted', 'Approved', 'Rejected']

export function labelOf({ status, review }: AgentApproval) {
  if (status === 'approved') return { text: 'Approved', colors: GREEN }
  if (status === 'rejected') return { text: 'Rejected', colors: RED }
  if (review?.state === 'asked') return { text: 'Review pending', colors: AMBER }
  if (review?.state === 'answered') return { text: 'Answer submitted', colors: BLUE }
  return { text: 'Pending', colors: AMBER }
}

// One short label for where the agent is now
export function ApprovalLabel({ approval }: { approval: AgentApproval }) {
  const { text, colors } = labelOf(approval)
  return <span style={{ ...colors, padding: '3px 10px', borderRadius: 999, fontSize: 12, fontWeight: 600, whiteSpace: 'nowrap' }}>{text}</span>
}

// One bar per approver (green = approved), then the stage and the person it is about.
// withLabel puts the short label next to the bars.
function ApprovalStage({ approval, withLabel }: { approval: AgentApproval; withLabel?: boolean }) {
  const { status, steps, stage, rejectedBy, review } = approval
  const rejected = status === 'rejected'
  const approver = steps[stage - 1]?.name
  const who = rejected ? `By ${rejectedBy}` : review?.state === 'asked' ? `Asked by ${approver}` : `Waiting for ${approver}`
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: withLabel ? 4 : 6, minWidth: 0 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
        {steps.map((s, i) => (
          <span
            key={i}
            title={`${i + 1}. ${s.name}`}
            style={{ flex: '1 1 0', maxWidth: 28, height: 5, borderRadius: 999, backgroundColor: s.approvedAt ? '#16A34A' : i + 1 === stage ? (rejected ? '#DC2626' : '#F59E0B') : 'rgba(var(--c-dark-rgb), 0.14)' }}
          />
        ))}
        {withLabel && (
          <span style={{ marginLeft: 'auto', paddingLeft: 8 }}>
            <ApprovalLabel approval={approval} />
          </span>
        )}
      </div>
      <span style={{ fontSize: 12, fontWeight: 500, color: 'rgba(var(--c-dark-rgb), 0.75)' }}>{stage ? `Stage ${stage} · ${who}` : 'All approved'}</span>
    </div>
  )
}

export default ApprovalStage

import type { Approver } from '../api/approvalApi'
import type { AgentItem } from '../api/agentApi'

const css = `
@keyframes ab-in { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: none; } }
@keyframes ab-flow { to { stroke-dashoffset: -14; } }
.ab-step { animation: ab-in .45s cubic-bezier(.2,.7,.2,1) backwards; }
.ab-flow { stroke-dasharray: 4 3; animation: ab-flow 1.2s linear infinite; }
@keyframes ab-pulse { 0%, 100% { box-shadow: 0 0 0 3px var(--c-accent); } 50% { box-shadow: 0 0 0 6px rgba(255, 255, 255, 0.25); } }
.ab-now { animation: ab-pulse 1.6s ease-in-out infinite; }
@media (prefers-reduced-motion: reduce) { .ab-step, .ab-flow, .ab-now { animation: none; } }
`

const ICONS = {
  shield: 'M12 3 5 5.8v5.4c0 4.4 3 8.2 7 9.8 4-1.6 7-5.4 7-9.8V5.8L12 3ZM9 12l2.2 2.2L15.2 10',
  robot: 'M12 3v3M5 9a3 3 0 0 1 3-3h8a3 3 0 0 1 3 3v7a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3V9ZM9.5 12h.01M14.5 12h.01M9.5 15.5h5',
  approver: 'M10 11.5a3.7 3.7 0 1 0 0-7.4 3.7 3.7 0 0 0 0 7.4ZM3.5 19.5c0-3 3-4.8 6.5-4.8 1.2 0 2.3.2 3.3.6M15 18l2 2 4-4.5',
  check: 'M5 12.5 10 17 19 7.5',
  cross: 'M7 7l10 10M17 7 7 17',
  ready: 'M5 19c.3-2.2 1-3.6 2.6-4.2M14.5 4.5c2-1 4.2-1.2 5.3-.3.9 1.1.7 3.3-.3 5.3-1.2 2.4-3.5 4.8-6.3 6.5L8 10.8c1.7-2.8 4.1-5.1 6.5-6.3ZM8 10.8l-3.5.7 2-3 3.2-.5M13.2 16l-.7 3.5 3-2 .5-3.2M15.3 8.7h.01',
}

const Icon = ({ d, size }: { d: string; size: number }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={d} />
  </svg>
)

// Up to 10 steps stay in one row, more are split into rows of 8
const MAX_ONE_ROW = 10
const PER_ROW = 8

type State = 'done' | 'now' | 'rejected' | 'later' | ''

type Props = {
  approvers: Approver[]
  note: string
  /** When set, the banner shows where this agent is in its own flow */
  agent?: AgentItem | null
  onClear?: () => void
}

// Banner with the way of a new agent: created, each approver in order, ready to open.
// With an agent picked in the table it shows that agent's stages: done, waiting now, rejected, still to come.
function ApproversBanner({ approvers, note, agent, onClear }: Props) {
  const approval = agent?.approval
  const status = approval?.status
  const stageState = (i: number, approvedAt: string | null): State =>
    approvedAt ? 'done' : approval && i + 1 === approval.stage ? (status === 'rejected' ? 'rejected' : 'now') : 'later'
  const steps: { label: string; name: string; icon: string; order: number; state: State }[] = approval
    ? [
        { label: '', name: 'New Agent', icon: ICONS.robot, order: 0, state: 'done' },
        ...approval.steps.map((s, i) => ({ label: s.stage || `Stage ${i + 1}`, name: s.name, icon: ICONS.approver, order: i + 1, state: stageState(i, s.approvedAt) })),
        { label: '', name: 'Ready', icon: ICONS.ready, order: 0, state: status === 'approved' ? 'done' : 'later' },
      ]
    : [
        { label: '', name: 'New Agent', icon: ICONS.robot, order: 0, state: '' },
        ...approvers.map((a, i) => ({ label: a.stages?.length ? a.stages.map((s) => s.name).join(', ') : `Stage ${i + 1}`, name: a.userName, icon: ICONS.approver, order: i + 1, state: '' as State })),
        { label: '', name: 'Ready', icon: ICONS.ready, order: 0, state: '' },
      ]
  const count = steps.length - 2
  const waiting = approval && approval.stage > 0 ? approval.steps[approval.stage - 1] : undefined
  const subtitle = approval
    ? status === 'approved'
      ? 'Approved'
      : status === 'rejected'
        ? `Rejected at ${waiting?.stage || `stage ${approval.stage}`}`
        : `At ${waiting?.stage || `stage ${approval.stage}`} · waiting for ${waiting?.name || ''}`
    : count > 0
      ? `${count} approval${count === 1 ? '' : 's'} needed`
      : note
  const perRow = steps.length <= MAX_ONE_ROW ? steps.length : PER_ROW

  return (
    <div style={{ position: 'relative', overflow: 'hidden', boxSizing: 'border-box', borderRadius: 6, padding: '10px 16px', color: '#FFFFFF', display: 'flex', flexDirection: 'column', gap: 8, backgroundImage: 'linear-gradient(120deg, var(--c-dark) 0%, var(--c-dark-2) 60%, var(--c-banner-1) 100%)' }}>
      <style>{css}</style>

      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <span style={{ width: 28, height: 28, flexShrink: 0, borderRadius: 6, backgroundColor: 'rgba(255, 255, 255, 0.14)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <Icon d={ICONS.shield} size={17} />
        </span>
        <div style={{ display: 'flex', alignItems: 'baseline', flexWrap: 'wrap', gap: '0 10px' }}>
          <h2 style={{ margin: 0, fontSize: 15, fontWeight: 700, lineHeight: 1.3 }}>{agent ? agent.name : 'Approvers Flow'}</h2>
          <p style={{ margin: 0, fontSize: 12, color: 'rgba(255, 255, 255, 0.78)', textTransform: 'none' }}>{subtitle}</p>
        </div>
        {agent && onClear && (
          <button type="button" onClick={onClear} aria-label="Show the approvers flow" title="Show the approvers flow" style={{ marginLeft: 'auto', width: 26, height: 26, flexShrink: 0, borderRadius: 4, border: '1px solid rgba(255, 255, 255, 0.35)', backgroundColor: 'rgba(255, 255, 255, 0.12)', color: '#FFFFFF', fontSize: 16, lineHeight: 1, cursor: 'pointer' }}>
            ×
          </button>
        )}
      </div>

      {count > 0 && (
        <ol style={{ listStyle: 'none', margin: 'auto 0', padding: 0, display: 'grid', gridTemplateColumns: `repeat(${perRow}, minmax(0, 1fr))`, rowGap: 8 }}>
          {steps.map((s, i) => (
            <li key={`${agent?.id || 'flow'}-${i}`} className="ab-step" style={{ position: 'relative', minWidth: 0, opacity: s.state === 'later' ? 0.55 : 1, animationDelay: `${i * 0.07}s`, display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center' }}>
              {/* Line from the step before, not at the start of a row */}
              {i % perRow > 0 && (
                <svg aria-hidden="true" height={12} preserveAspectRatio="none" style={{ position: 'absolute', top: 12, right: 'calc(50% + 24px)', width: 'calc(100% - 48px)' }}>
                  <line x1="0" y1="6" x2="100%" y2="6" stroke="var(--c-accent-2)" strokeWidth={2} className="ab-flow" />
                </svg>
              )}
              <span
                className={s.state === 'now' ? 'ab-now' : undefined}
                style={{
                  position: 'relative',
                  width: 36,
                  height: 36,
                  borderRadius: '50%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: s.state === 'rejected' ? '#FFFFFF' : s.order || s.state === 'done' ? 'var(--c-dark)' : '#FFFFFF',
                  backgroundColor: s.state === 'rejected' ? '#C62828' : s.order || s.state === 'done' ? '#FFFFFF' : 'rgba(255, 255, 255, 0.14)',
                  border: s.state === 'rejected' ? '1.5px solid #C62828' : s.order || s.state === 'done' ? '1.5px solid #FFFFFF' : '1.5px solid rgba(255, 255, 255, 0.45)',
                  boxSizing: 'border-box',
                }}
              >
                <Icon d={s.icon} size={20} />
                {(s.order > 0 || s.state === 'done') && (
                  <span style={{ position: 'absolute', top: -5, right: -6, minWidth: 17, height: 17, borderRadius: 999, backgroundColor: s.state === 'done' ? '#16A34A' : s.state === 'rejected' ? '#7F1D1D' : 'var(--c-accent)', color: '#FFFFFF', fontSize: 10, fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    {s.state === 'done' ? <Icon d={ICONS.check} size={11} /> : s.state === 'rejected' ? <Icon d={ICONS.cross} size={10} /> : s.order}
                  </span>
                )}
              </span>
              <span title={s.order ? `${s.label}: ${s.name}` : undefined} style={{ marginTop: 5, maxWidth: '100%', padding: '0 4px', boxSizing: 'border-box', fontSize: 13, fontWeight: 600, lineHeight: 1.3, textTransform: s.order ? 'capitalize' : 'none', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {s.name}
              </span>
              {s.order > 0 && (
                <span style={{ maxWidth: '100%', padding: '0 4px', boxSizing: 'border-box', fontSize: 11, color: 'rgba(255, 255, 255, 0.75)', lineHeight: 1.3, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{s.label}</span>
              )}
            </li>
          ))}
        </ol>
      )}
    </div>
  )
}

export default ApproversBanner

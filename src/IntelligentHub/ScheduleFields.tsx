import type { AgentSchedule } from '../api/agentApi'
import Dropdown from '../components/Dropdown'
import { WEEKDAYS } from './schedule'

const EVERY = [
  { value: 'off', label: 'Off' },
  { value: 'hourly', label: 'Every hour' },
  { value: 'daily', label: 'Every day' },
  { value: 'weekly', label: 'Every week' },
]

type Props = { value: AgentSchedule; onChange: (value: AgentSchedule) => void; disabled?: boolean }

// How often and when an agent runs by itself
function ScheduleFields({ value, onChange, disabled }: Props) {
  const set = (changes: Partial<AgentSchedule>) => onChange({ ...value, ...changes })
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
      <Dropdown label="Run automatically" value={value.every} options={EVERY} disabled={disabled} onChange={(every) => set({ every: every as AgentSchedule['every'] })} style={{ width: 160 }} />
      {value.every === 'weekly' && (
        <Dropdown label="Day" value={String(value.weekday)} options={WEEKDAYS.map((d, i) => ({ value: String(i), label: d }))} disabled={disabled} onChange={(d) => set({ weekday: Number(d) })} style={{ width: 150 }} />
      )}
      {(value.every === 'daily' || value.every === 'weekly') && (
        <input
          type="time"
          aria-label="Time"
          value={value.time}
          disabled={disabled}
          // An emptied time field keeps the last time
          onChange={(e) => e.target.value && set({ time: e.target.value })}
          style={{ height: 38, boxSizing: 'border-box', padding: '0 12px', borderRadius: 6, border: '1px solid rgba(var(--c-text-rgb), 0.22)', backgroundColor: 'var(--c-card)', color: 'var(--c-text)', fontSize: 13, fontWeight: 600 }}
        />
      )}
    </div>
  )
}

export default ScheduleFields

import type { AgentSchedule } from '../api/agentApi'

export const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

export const newSchedule = (): AgentSchedule => ({
  every: 'off',
  time: '09:00',
  weekday: 1,
  timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Kolkata',
})

// e.g. "Every Monday at 9:00 AM"
export function scheduleText({ every, time, weekday }: Pick<AgentSchedule, 'every' | 'time' | 'weekday'>) {
  if (every === 'off') return 'Only when someone runs it'
  if (every === 'hourly') return 'Every hour'
  const [hour, minute] = time.split(':').map(Number)
  const at = `${hour % 12 || 12}:${String(minute).padStart(2, '0')} ${hour < 12 ? 'AM' : 'PM'}`
  return `${every === 'daily' ? 'Every day' : `Every ${WEEKDAYS[weekday]}`} at ${at}`
}

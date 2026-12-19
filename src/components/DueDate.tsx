import { formatTime } from '../Settings/formatTime'

// Due date of an open task, red when it has passed
function DueDate({ dueAt }: { dueAt: string }) {
  const late = new Date(dueAt) < new Date()
  return (
    <span style={{ fontSize: 12, fontWeight: late ? 600 : 500, color: late ? '#C62828' : 'rgba(var(--c-text-rgb), 0.65)', whiteSpace: 'nowrap' }}>
      {late ? 'Late, due' : 'Due'} {formatTime(dueAt)}
    </span>
  )
}

export default DueDate

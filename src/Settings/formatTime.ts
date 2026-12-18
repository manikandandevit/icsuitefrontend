// Date and time in the viewer's own time zone, e.g. 18 Dec 2026, 4:46 PM
export function formatTime(iso: string) {
  const at = new Date(iso)
  const date = at.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
  const time = at.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true })
  return `${date}, ${time}`
}

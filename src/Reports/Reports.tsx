import { useEffect, useMemo, useState, type CSSProperties } from 'react'
import AppLayout from '../Layout/AppLayout'
import { agentActionApi } from '../api/agentApi'
import { getStoredUser, hasPermission } from '../api/authApi'
import { downloadsApi, type DownloadItem } from '../api/downloadsApi'
import { knowledgeSourceApi } from '../api/knowledgeSourceApi'
import Dropdown from '../components/Dropdown'
import EmptyState from '../components/EmptyState'
import { toast } from '../components/Toast'
import { formatTime } from '../Settings/formatTime'
import { downloadReportFile, printReportPdf } from './reportFile'

const NAVY = 'var(--c-text)'
const MUTED = 'rgba(var(--c-text-rgb), 0.65)'
const BORDER = '1px solid rgba(var(--c-text-rgb), 0.14)'
const PAGE_SIZE = 8
const ALL = 'all'

const cell: CSSProperties = { padding: '12px 14px', textAlign: 'left', verticalAlign: 'middle' }
const button: CSSProperties = {
  height: 30,
  padding: '0 12px',
  borderRadius: 6,
  border: BORDER,
  backgroundColor: 'var(--c-card)',
  color: NAVY,
  fontSize: 12,
  fontWeight: 600,
  cursor: 'pointer',
  whiteSpace: 'nowrap',
}

// Sorted dropdown options with an "All" option first
const optionsOf = (all: string, pairs: [string, string][]) => [
  { value: ALL, label: all },
  ...[...new Map(pairs)].sort((a, b) => a[1].localeCompare(b[1])).map(([value, label]) => ({ value, label })),
]

// Files that were downloaded, newest first. Superadmins see the files of every user.
function Reports() {
  const user = getStoredUser()
  const isSuperadmin = user?.typeofUser === 'superadmin'
  const canDownload = hasPermission(user, 'reports', 'download')
  const canDelete = hasPermission(user, 'reports', 'delete')
  const [items, setItems] = useState<DownloadItem[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [search, setSearch] = useState('')
  const [source, setSource] = useState(ALL)
  const [userId, setUserId] = useState(ALL)
  const [type, setType] = useState(ALL)
  const [page, setPage] = useState(1)
  const [busyId, setBusyId] = useState('')

  useEffect(() => {
    downloadsApi
      .list()
      .then(setItems)
      .catch((err) => setLoadError(err instanceof Error ? err.message : 'Failed to load reports'))
      .finally(() => setLoading(false))
  }, [])

  const sourceOptions = useMemo(() => optionsOf('All agents', items.map((i) => [i.sourceName || '-', i.sourceName || '-'])), [items])
  const userOptions = useMemo(() => optionsOf('All users', items.flatMap((i) => (i.user ? [[i.user.id, i.user.userName || 'Deleted user']] : []))), [items])
  const typeOptions = useMemo(() => optionsOf('All types', items.map((i) => [i.type, i.type])), [items])

  const words = search.trim().toLowerCase()
  const shown = items.filter(
    (i) =>
      (source === ALL || (i.sourceName || '-') === source) &&
      (userId === ALL || i.user?.id === userId) &&
      (type === ALL || i.type === type) &&
      `${i.title} ${i.type} ${i.sourceName} ${i.user?.userName || ''}`.toLowerCase().includes(words),
  )
  const totalPages = Math.max(1, Math.ceil(shown.length / PAGE_SIZE))
  const current = Math.min(page, totalPages)
  const rows = shown.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE)
  const filtered = words !== '' || source !== ALL || userId !== ALL || type !== ALL

  // A new search or filter starts on the first page
  const change = (set: (value: string) => void) => (value: string) => {
    set(value)
    setPage(1)
  }
  const clearFilters = () => {
    setSearch('')
    setSource(ALL)
    setUserId(ALL)
    setType(ALL)
    setPage(1)
  }

  const run = async (item: DownloadItem, work: () => Promise<void>) => {
    setBusyId(item.id)
    try {
      await work()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Something went wrong')
    } finally {
      setBusyId('')
    }
  }

  const download = (item: DownloadItem) =>
    run(item, async () => {
      const { agentId = '', actionId = '', fileName = '', documentId = '' } = item.ref
      if (item.kind === 'document') downloadReportFile(await downloadsApi.getReport(item.id))
      else if (item.kind === 'attachment') await agentActionApi.openAttachment(agentId, actionId, fileName, item.title)
      else await knowledgeSourceApi.downloadDocument(documentId, item.title)
    })

  const print = (item: DownloadItem) =>
    run(item, async () => {
      printReportPdf(await downloadsApi.getReport(item.id))
    })

  const remove = (item: DownloadItem) => {
    if (!window.confirm(`Remove "${item.title}" from Reports?`)) return
    void run(item, async () => {
      await downloadsApi.remove(item.id)
      setItems((list) => list.filter((i) => i.id !== item.id))
      toast.success('Removed from Reports')
    })
  }

  const message = loading
    ? 'Loading reports...'
    : loadError ||
      (items.length === 0
        ? 'No reports yet. Files downloaded from agent chats, tasks and Knowledge Source appear here.'
        : shown.length === 0
          ? 'No reports match your search or filter.'
          : '')

  const headers = ['Name', 'Type', 'Agent', ...(isSuperadmin ? ['Downloaded by'] : []), 'Last downloaded', 'Actions']

  return (
    <AppLayout title="Reports">
      <div style={{ minHeight: '100%', boxSizing: 'border-box', padding: 24, display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div>
          <h2 style={{ margin: 0, fontSize: 18, fontWeight: 700, color: NAVY }}>Downloaded Reports</h2>
          <p style={{ margin: '4px 0 0', fontSize: 13, color: MUTED }}>
            {items.length} {items.length === 1 ? 'file' : 'files'} {isSuperadmin ? 'downloaded by all users' : 'you have downloaded'}
          </p>
        </div>

        {/* Fills the rest of the page, so the pagination stays at the bottom */}
        <section aria-label="Reports" style={{ flex: '1 0 auto', display: 'flex', flexDirection: 'column', border: BORDER, borderRadius: 6, backgroundColor: 'var(--c-card)', overflow: 'hidden' }}>
          <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 10, padding: '12px 14px' }}>
            <label className="c-field" style={{ display: 'flex', alignItems: 'center', gap: 8, width: 280, maxWidth: '100%', marginRight: 'auto', height: 38, padding: '0 12px', boxSizing: 'border-box', borderRadius: 6, border: '1px solid rgba(var(--c-text-rgb), 0.22)', backgroundColor: 'var(--c-card)' }}>
              <svg viewBox="0 0 24 24" width={17} height={17} fill="none" stroke="rgba(var(--c-text-rgb), 0.55)" strokeWidth={2} strokeLinecap="round" aria-hidden="true">
                <circle cx="11" cy="11" r="7" />
                <path d="m20 20-3.5-3.5" />
              </svg>
              <input
                type="search"
                value={search}
                onChange={(e) => change(setSearch)(e.target.value)}
                placeholder="Search report, agent or user"
                aria-label="Search reports"
                style={{ flex: 1, minWidth: 0, border: 0, outline: 'none', fontSize: 13, color: NAVY, background: 'transparent' }}
              />
            </label>
            <Dropdown label="Filter by agent" value={source} options={sourceOptions} onChange={change(setSource)} style={{ width: 200 }} />
            {isSuperadmin && <Dropdown label="Filter by user" value={userId} options={userOptions} onChange={change(setUserId)} style={{ width: 170 }} />}
            <Dropdown label="Filter by type" value={type} options={typeOptions} onChange={change(setType)} style={{ width: 160 }} />
            {filtered && (
              <button type="button" onClick={clearFilters} style={{ ...button, height: 38, border: 0, background: 'transparent', color: 'var(--c-main)' }}>
                Clear
              </button>
            )}
          </div>

          <div style={{ flexShrink: 0, overflowX: 'auto', marginBottom: -1, borderBottom: BORDER }}>
            <table style={{ width: '100%', minWidth: 900, borderCollapse: 'collapse', fontSize: 13, color: NAVY }}>
              <thead>
                <tr style={{ borderTop: BORDER, backgroundColor: 'var(--c-tint-2)' }}>
                  {headers.map((h) => (
                    <th key={h} scope="col" style={{ ...cell, fontSize: 12, fontWeight: 600, color: MUTED, whiteSpace: 'nowrap' }}>
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((item) => {
                  const busy = busyId === item.id
                  const [date, time] = formatTime(item.lastDownloadedAt).split(', ')
                  return (
                    <tr key={item.id} style={{ borderTop: BORDER }}>
                      <td style={{ ...cell, maxWidth: 280, fontWeight: 600, overflowWrap: 'anywhere' }}>{item.title}</td>
                      <td style={{ ...cell, whiteSpace: 'nowrap' }}>{item.type}</td>
                      <td style={{ ...cell, overflowWrap: 'anywhere' }}>{item.sourceName || '-'}</td>
                      {isSuperadmin && <td style={cell}>{item.user?.userName || 'Deleted user'}</td>}
                      <td style={{ ...cell, whiteSpace: 'nowrap' }}>
                        {date}
                        <div style={{ fontSize: 12, color: MUTED }}>{time}</div>
                      </td>
                      <td style={cell}>
                        <div style={{ display: 'flex', gap: 8 }}>
                          {canDownload && (
                            <button type="button" disabled={busy} onClick={() => download(item)} style={{ ...button, backgroundColor: 'var(--c-main)', color: 'var(--c-button-ink)', border: 0 }}>
                              {item.kind === 'attachment' ? 'Open' : 'Download'}
                            </button>
                          )}
                          {canDownload && item.kind === 'document' && (
                            <button type="button" disabled={busy} onClick={() => print(item)} style={button}>
                              Print / PDF
                            </button>
                          )}
                          {canDelete && (
                            <button type="button" disabled={busy} onClick={() => remove(item)} aria-label={`Remove ${item.title}`} style={{ ...button, color: '#C62828' }}>
                              Remove
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>

          {message ? (
            <EmptyState error={Boolean(loadError)}>{message}</EmptyState>
          ) : (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10, marginTop: 'auto', padding: '10px 14px', borderTop: BORDER, fontSize: 13, color: MUTED }}>
              <span>
                Page <strong>{current}</strong> of <strong>{totalPages}</strong> ({shown.length} {shown.length === 1 ? 'report' : 'reports'})
              </span>
              <div style={{ display: 'flex', gap: 8 }}>
                <button type="button" disabled={current <= 1} onClick={() => setPage(current - 1)} style={{ ...button, cursor: current <= 1 ? 'not-allowed' : 'pointer', opacity: current <= 1 ? 0.45 : 1 }}>
                  Previous
                </button>
                <button type="button" disabled={current >= totalPages} onClick={() => setPage(current + 1)} style={{ ...button, border: 0, backgroundColor: 'var(--c-button)', color: 'var(--c-button-ink)', cursor: current >= totalPages ? 'not-allowed' : 'pointer', opacity: current >= totalPages ? 0.45 : 1 }}>
                  Next
                </button>
              </div>
            </div>
          )}
        </section>
      </div>
    </AppLayout>
  )
}

export default Reports

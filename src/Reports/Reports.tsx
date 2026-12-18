import { useEffect, useMemo, useState, type CSSProperties } from 'react'
import AppLayout from '../Layout/AppLayout'
import { agentActionApi } from '../api/agentApi'
import { getStoredUser, hasPermission } from '../api/authApi'
import { downloadsApi, type DownloadItem } from '../api/downloadsApi'
import { knowledgeSourceApi } from '../api/knowledgeSourceApi'
import { toast } from '../components/Toast'
import { downloadReportFile, printReportPdf } from './reportFile'

const NAVY = 'var(--c-dark)'
const MUTED = 'rgba(var(--c-dark-rgb), 0.65)'
const BORDER = '1px solid rgba(var(--c-dark-rgb), 0.14)'

const cell: CSSProperties = { padding: '12px 16px', textAlign: 'left', verticalAlign: 'middle' }
const button: CSSProperties = {
  height: 32,
  padding: '0 12px',
  borderRadius: 6,
  border: BORDER,
  backgroundColor: '#FFFFFF',
  color: NAVY,
  fontSize: 12,
  fontWeight: 600,
  cursor: 'pointer',
  whiteSpace: 'nowrap',
}

const formatDate = (iso: string) => new Date(iso).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })

// Every file the signed-in user has downloaded, newest first
function Reports() {
  const user = getStoredUser()
  const canDownload = hasPermission(user, 'reports', 'download')
  const canDelete = hasPermission(user, 'reports', 'delete')
  const [items, setItems] = useState<DownloadItem[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [search, setSearch] = useState('')
  const [busyId, setBusyId] = useState('')

  useEffect(() => {
    downloadsApi
      .list()
      .then(setItems)
      .catch((err) => setLoadError(err instanceof Error ? err.message : 'Failed to load reports'))
      .finally(() => setLoading(false))
  }, [])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return q ? items.filter((i) => `${i.title} ${i.type} ${i.sourceName}`.toLowerCase().includes(q)) : items
  }, [items, search])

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
        ? 'No reports yet. Files you download from agent chats, tasks and Knowledge Source appear here.'
        : filtered.length === 0
          ? `No reports match "${search}".`
          : '')

  return (
    <AppLayout title="Reports">
      <div style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 20 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
          <div>
            <h2 style={{ margin: 0, fontSize: 18, fontWeight: 700, color: NAVY }}>Downloaded Reports</h2>
            <p style={{ margin: '4px 0 0', fontSize: 13, color: MUTED }}>
              {items.length} {items.length === 1 ? 'file' : 'files'} you have downloaded
            </p>
          </div>
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search reports..."
            aria-label="Search reports"
            style={{ width: 280, maxWidth: '100%', height: 40, padding: '0 12px', boxSizing: 'border-box', borderRadius: 6, border: '1px solid rgba(var(--c-dark-rgb), 0.2)', fontSize: 14, color: NAVY }}
          />
        </div>

        {message ? (
          <div role="status" style={{ padding: '36px 20px', borderRadius: 8, border: '1px dashed rgba(var(--c-dark-rgb), 0.25)', textAlign: 'center', fontSize: 14, color: loadError ? '#C62828' : MUTED }}>
            {message}
          </div>
        ) : (
          <div style={{ overflowX: 'auto', border: BORDER, borderRadius: 8 }}>
            <table style={{ width: '100%', minWidth: 820, borderCollapse: 'collapse', fontSize: 13, color: NAVY }}>
              <thead>
                <tr style={{ backgroundColor: 'var(--c-tint-2)' }}>
                  {['Name', 'Type', 'Source', 'Last downloaded', 'Actions'].map((h) => (
                    <th key={h} scope="col" style={{ ...cell, fontSize: 12, fontWeight: 700 }}>
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map((item) => {
                  const busy = busyId === item.id
                  return (
                    <tr key={item.id} style={{ borderTop: BORDER }}>
                      <td style={{ ...cell, fontWeight: 600, wordBreak: 'break-word' }}>{item.title}</td>
                      <td style={cell}>{item.type}</td>
                      <td style={cell}>{item.sourceName || '-'}</td>
                      <td style={{ ...cell, color: MUTED, whiteSpace: 'nowrap' }}>{formatDate(item.lastDownloadedAt)}</td>
                      <td style={cell}>
                        <div style={{ display: 'flex', gap: 8 }}>
                          {canDownload && (
                            <button type="button" disabled={busy} onClick={() => download(item)} style={{ ...button, backgroundColor: 'var(--c-main)', color: '#FFFFFF', border: 0 }}>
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
        )}
      </div>
    </AppLayout>
  )
}

export default Reports

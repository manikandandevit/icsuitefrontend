import { apiFetch } from './authApi'
import type { AgentReportItem } from './agentApi'
import { toast } from '../components/Toast'

export type DownloadItem = {
  id: string
  /** Who downloaded it. Superadmins see the reports of every user. */
  user?: { id: string; userName: string }
  kind: 'document' | 'attachment' | 'file'
  title: string
  type: string
  sourceName: string
  ref: { agentId?: string; actionId?: string; fileName?: string; documentId?: string }
  downloads: number
  lastDownloadedAt: string
}

type DownloadRecord =
  | { kind: 'document'; chatId: string; messageId: string }
  | { kind: 'attachment'; agentId: string; actionId: string; fileName: string; title: string }
  | { kind: 'file'; documentId: string; title: string }

const BASE = '/api/agents/downloads'

export const downloadsApi = {
  list() {
    return apiFetch<DownloadItem[]>(BASE)
  },
  getReport(id: string) {
    return apiFetch<AgentReportItem>(`${BASE}/${id}/report`)
  },
  remove(id: string) {
    return apiFetch<null>(`${BASE}/${id}`, { method: 'DELETE' })
  },
  // Adds a finished download to the Reports page. The file is already with the user, so a failure only shows a notice.
  record(entry: DownloadRecord) {
    return apiFetch<DownloadItem>(BASE, { method: 'POST', body: JSON.stringify(entry) }).catch(() => {
      toast.error('File downloaded, but it could not be added to Reports')
    })
  },
}

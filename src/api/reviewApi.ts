import { apiFetch, apiFile } from './authApi'

export type ReviewMessage = {
  id: string
  type: 'question' | 'answer'
  stage: number
  userName: string
  text: string
  attachments: { id: string; name: string; mimeType: string; size: number }[]
  createdAt: string
}

/** One stage of the approvers flow, with the decision and its reason once made */
export type ReviewStage = {
  stage: number
  stageName: string
  approver: string
  decision: 'approved' | 'rejected' | null
  decidedBy: string
  decidedAt: string | null
  reason: string
}

export type ReviewThread = {
  /** What the signed-in user can send now, null when only reading */
  canSend: 'question' | 'answer' | null
  stages?: ReviewStage[]
  messages: ReviewMessage[]
}

// Must match agentReview.service.js in the backend
export const MAX_FILES = 3
export const MAX_FILE_MB = 3
const MIME_BY_EXTENSION: Record<string, string> = {
  pdf: 'application/pdf',
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  webp: 'image/webp',
  txt: 'text/plain',
  csv: 'text/csv',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
}
export const FILE_ACCEPT = Object.keys(MIME_BY_EXTENSION)
  .map((e) => `.${e}`)
  .join(',')

// Some computers report no type (or a different one) for CSV and Office files, so the file ending decides
const mimeOf = (file: File) => MIME_BY_EXTENSION[file.name.split('.').pop()?.toLowerCase() || '']

/** Why this file cannot be attached, or an empty text when it can */
export function fileProblem(file: File) {
  if (!mimeOf(file)) return `"${file.name}": only PDF, image, Word, Excel, CSV and text files`
  if (file.size > MAX_FILE_MB * 1024 * 1024) return `"${file.name}" is bigger than ${MAX_FILE_MB} MB`
  return file.size === 0 ? `"${file.name}" is empty` : ''
}

const toUpload = (file: File) =>
  new Promise<{ name: string; mimeType: string; data: string }>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve({ name: file.name, mimeType: mimeOf(file), data: String(reader.result).split(',')[1] })
    reader.onerror = () => reject(new Error(`Could not read "${file.name}"`))
    reader.readAsDataURL(file)
  })

export const reviewApi = {
  list(agentId: string) {
    return apiFetch<ReviewThread>(`/api/agents/${agentId}/reviews`)
  },

  async send(agentId: string, text: string, files: File[]) {
    const attachments = await Promise.all(files.map(toUpload))
    return apiFetch<ReviewThread>(`/api/agents/${agentId}/reviews`, { method: 'POST', body: JSON.stringify({ text, attachments }) })
  },

  /** PDFs and images open in a new tab, other files are downloaded */
  async openAttachment(agentId: string, reviewId: string, file: ReviewMessage['attachments'][number]) {
    const blob = await apiFile(`/api/agents/${agentId}/reviews/${reviewId}/attachments/${file.id}`)
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    if (file.mimeType === 'application/pdf' || file.mimeType.startsWith('image/')) link.target = '_blank'
    else link.download = file.name
    link.click()
    window.setTimeout(() => URL.revokeObjectURL(url), 60000)
  },
}

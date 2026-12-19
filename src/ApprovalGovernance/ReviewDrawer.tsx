import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { FILE_ACCEPT, MAX_FILES, MAX_FILE_MB, fileProblem, reviewApi, type ReviewMessage, type ReviewThread } from '../api/reviewApi'
import { toast } from '../components/Toast'
import { formatTime } from '../Settings/formatTime'

const NAVY = 'var(--c-text)'
const MUTED = 'rgba(var(--c-text-rgb), 0.65)'
const BORDER = '1px solid rgba(var(--c-text-rgb), 0.14)'
const NAVBAR = 68

const css = `
@keyframes rv-in { from { transform: translateX(100%); } to { transform: none; } }
.rv-panel { animation: rv-in .28s cubic-bezier(.2,.7,.2,1); }
.rv-text:focus { outline: none; border-color: var(--c-main) !important; box-shadow: 0 0 0 3px rgba(var(--c-main-rgb), 0.15); }
.rv-file:hover:not(:disabled) { border-color: var(--c-main) !important; }
@media (prefers-reduced-motion: reduce) { .rv-panel { animation: none; } }
`

const sizeText = (bytes: number) => (bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`)
const errorText = (err: unknown) => (err instanceof Error ? err.message : 'Something went wrong')

const ClipIcon = () => (
  <svg viewBox="0 0 24 24" width={15} height={15} fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ flexShrink: 0 }}>
    <path d="m21 11-9 9a5.5 5.5 0 0 1-8-8l9-9a3.7 3.7 0 0 1 5.3 5.3l-9 9a1.8 1.8 0 0 1-2.6-2.6l8.3-8.3" />
  </svg>
)

function Message({ agentId, message }: { agentId: string; message: ReviewMessage }) {
  const isQuestion = message.type === 'question'
  return (
    <article style={{ borderRadius: 8, border: BORDER, borderLeft: `3px solid ${isQuestion ? 'var(--c-accent)' : '#16A34A'}`, padding: '12px 14px', display: 'flex', flexDirection: 'column', gap: 8 }}>
      <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}>
        <span style={{ fontSize: 13, fontWeight: 700, color: NAVY }}>{isQuestion ? 'Question' : 'Review answer'}</span>
        <span style={{ fontSize: 11, color: MUTED }}>{formatTime(message.createdAt)}</span>
      </div>
      <p style={{ margin: 0, fontSize: 14, lineHeight: 1.55, color: NAVY, whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>{message.text}</p>
      {message.attachments.map((f) => (
        <button
          key={f.id}
          type="button"
          className="rv-file"
          title={`Open ${f.name}`}
          onClick={() => reviewApi.openAttachment(agentId, message.id, f).catch((err) => toast.error(errorText(err)))}
          style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 10px', borderRadius: 6, border: BORDER, backgroundColor: 'var(--c-tint-2)', color: 'var(--c-main-ink)', fontSize: 12, fontWeight: 600, cursor: 'pointer', textAlign: 'left' }}
        >
          <ClipIcon />
          <span style={{ minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{f.name}</span>
          <span style={{ marginLeft: 'auto', flexShrink: 0, fontWeight: 500, color: MUTED }}>{sizeText(f.size)}</span>
        </button>
      ))}
      <span style={{ fontSize: 12, color: MUTED }}>
        {message.userName} · Stage {message.stage}
      </span>
    </article>
  )
}

type Props = {
  agentId: string
  agentName: string
  onClose: () => void
  /** Called after a question or an answer was sent */
  onSent: () => void
}

// Slides in from the right, under the navbar. The approver asks, the agent's creator answers.
function ReviewDrawer({ agentId, agentName, onClose, onSent }: Props) {
  const [thread, setThread] = useState<ReviewThread | null>(null)
  const [error, setError] = useState('')
  const [text, setText] = useState('')
  const [files, setFiles] = useState<File[]>([])
  const [sending, setSending] = useState(false)
  const picker = useRef<HTMLInputElement>(null)
  const panel = useRef<HTMLElement>(null)

  useEffect(() => {
    reviewApi
      .list(agentId)
      .then(setThread)
      .catch((err) => setError(errorText(err)))
    panel.current?.focus()
  }, [agentId])

  const hasDraft = Boolean(text.trim()) || files.length > 0
  const close = () => {
    if (!sending && (!hasDraft || window.confirm('Close without sending? What you wrote is lost.'))) onClose()
  }

  const addFiles = (list: FileList | null) => {
    const picked = [...(list || [])]
    const problem = picked.map(fileProblem).find(Boolean)
    if (problem) toast.error(problem)
    else if (files.length + picked.length > MAX_FILES) toast.error(`At most ${MAX_FILES} files`)
    else setFiles([...files, ...picked])
    if (picker.current) picker.current.value = ''
  }

  const isQuestion = thread?.canSend === 'question'
  const send = async () => {
    setSending(true)
    try {
      setThread(await reviewApi.send(agentId, text.trim(), files))
      setText('')
      setFiles([])
      toast.success(isQuestion ? 'Question sent' : 'Answer sent')
      onSent()
    } catch (err) {
      toast.error(errorText(err))
    } finally {
      setSending(false)
    }
  }

  return createPortal(
    <div style={{ position: 'fixed', top: NAVBAR, left: 0, right: 0, bottom: 0, zIndex: 50 }}>
      <style>{css}</style>
      <div onClick={close} style={{ position: 'absolute', inset: 0, backgroundColor: 'rgba(var(--c-text-rgb), 0.28)' }} />
      <aside
        ref={panel}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label={`Review ${agentName}`}
        onKeyDown={(e) => e.key === 'Escape' && close()}
        className="rv-panel"
        style={{ position: 'absolute', top: 0, right: 0, height: '100%', width: 'min(420px, 100%)', boxSizing: 'border-box', outline: 'none', backgroundColor: 'var(--c-card)', boxShadow: '-10px 0 28px rgba(var(--c-dark-rgb), 0.2)', display: 'flex', flexDirection: 'column' }}
      >
        <header style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, padding: '16px 20px', borderBottom: BORDER }}>
          <div style={{ minWidth: 0 }}>
            <h2 style={{ margin: 0, fontSize: 17, fontWeight: 700, color: NAVY }}>Review</h2>
            <p style={{ margin: '2px 0 0', fontSize: 13, color: MUTED, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{agentName}</p>
          </div>
          <button type="button" onClick={close} aria-label="Close" style={{ width: 32, height: 32, flexShrink: 0, borderRadius: 6, border: BORDER, backgroundColor: 'var(--c-card)', color: NAVY, fontSize: 18, lineHeight: 1, cursor: 'pointer' }}>
            ×
          </button>
        </header>

        <div style={{ flex: 1, minHeight: 0, overflowY: 'auto', padding: 20, display: 'flex', flexDirection: 'column', gap: 14 }}>
          {!thread && (
            <p role="status" style={{ margin: 0, fontSize: 13, color: error ? '#C62828' : MUTED }}>
              {error || 'Loading...'}
            </p>
          )}
          {thread?.messages.map((m) => (
            <Message key={m.id} agentId={agentId} message={m} />
          ))}
          {thread && thread.messages.length === 0 && !thread.canSend && <p style={{ margin: 0, fontSize: 13, color: MUTED }}>No questions yet.</p>}

          {thread?.canSend && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 13, fontWeight: 700, color: NAVY }}>
                {isQuestion ? 'Question' : 'Your answer'}
                <textarea
                  className="rv-text"
                  value={text}
                  maxLength={2000}
                  onChange={(e) => setText(e.target.value)}
                  placeholder={isQuestion ? 'What do you want to ask about this agent?' : 'Write your answer to the question'}
                  style={{ minHeight: 130, resize: 'vertical', padding: '10px 12px', borderRadius: 6, border: '1px solid rgba(var(--c-text-rgb), 0.22)', fontFamily: 'inherit', fontSize: 14, fontWeight: 400, lineHeight: 1.5, color: NAVY }}
                />
              </label>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <span style={{ fontSize: 13, fontWeight: 700, color: NAVY }}>
                  Attachments <span style={{ fontWeight: 500, color: MUTED }}>(optional)</span>
                </span>
                {files.map((f, i) => (
                  <div key={`${f.name}-${i}`} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 10px', borderRadius: 6, border: BORDER, fontSize: 12, fontWeight: 600, color: NAVY }}>
                    <ClipIcon />
                    <span style={{ minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{f.name}</span>
                    <span style={{ marginLeft: 'auto', flexShrink: 0, fontWeight: 500, color: MUTED }}>{sizeText(f.size)}</span>
                    <button type="button" aria-label={`Remove ${f.name}`} onClick={() => setFiles(files.filter((_, n) => n !== i))} style={{ border: 0, background: 'transparent', color: MUTED, fontSize: 16, lineHeight: 1, cursor: 'pointer' }}>
                      ×
                    </button>
                  </div>
                ))}
                {files.length < MAX_FILES && (
                  <button type="button" className="rv-file" onClick={() => picker.current?.click()} style={{ padding: '12px 14px', borderRadius: 6, border: '1.5px dashed rgba(var(--c-text-rgb), 0.3)', backgroundColor: 'var(--c-card)', color: NAVY, fontSize: 13, fontWeight: 600, cursor: 'pointer' }}>
                    {files.length ? 'Add more files' : 'Choose files'}
                    <span style={{ display: 'block', marginTop: 2, fontSize: 11, fontWeight: 500, color: MUTED }}>
                      PDF, image, Word, Excel, CSV or text. Up to {MAX_FILES} files, {MAX_FILE_MB} MB each.
                    </span>
                  </button>
                )}
                <input ref={picker} type="file" multiple accept={FILE_ACCEPT} onChange={(e) => addFiles(e.target.files)} aria-label="Attach files" style={{ display: 'none' }} />
              </div>
            </div>
          )}
        </div>

        <footer style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, padding: '14px 20px', borderTop: BORDER }}>
          <button type="button" onClick={close} style={{ height: 38, padding: '0 18px', borderRadius: 6, border: BORDER, backgroundColor: 'var(--c-card)', color: NAVY, fontSize: 13, fontWeight: 600, cursor: 'pointer' }}>
            Close
          </button>
          {thread?.canSend && (
            <button type="button" onClick={send} disabled={sending || !text.trim()} style={{ height: 38, padding: '0 22px', borderRadius: 6, border: 0, backgroundColor: 'var(--c-button)', color: 'var(--c-button-ink)', fontSize: 13, fontWeight: 600, cursor: sending || !text.trim() ? 'not-allowed' : 'pointer', opacity: sending || !text.trim() ? 0.5 : 1 }}>
              {sending ? 'Sending...' : 'Send'}
            </button>
          )}
        </footer>
      </aside>
    </div>,
    document.body,
  )
}

export default ReviewDrawer

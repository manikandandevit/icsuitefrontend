import { useRef, useState, type DragEvent } from 'react'
import Drawer from './Drawer'
import { formatSize, knowledgeStore, newId, type SavedDocument } from './storage'
import { toast } from '../components/Toast'

type Props = {
  open: boolean
  onClose: () => void
  onSaved: (docs: SavedDocument[]) => void
}

const ACCEPT = '.pdf,.doc,.docx,.txt,.md,.ppt,.pptx,.xls,.xlsx,.csv'

// Drawer to upload many documents at once (drag & drop or browse)
function UploadDrawer({ open, onClose, onSaved }: Props) {
  const [saved, setSaved] = useState<SavedDocument[]>(() => knowledgeStore.getDocuments())
  const [pending, setPending] = useState<SavedDocument[]>([])
  const [dragging, setDragging] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  const addFiles = (files: FileList | null) => {
    if (!files) return
    const list = Array.from(files).map((f) => ({
      id: newId(),
      name: f.name,
      size: f.size,
      type: f.name.split('.').pop()?.toUpperCase() ?? 'FILE',
      uploadedAt: new Date().toISOString(),
    }))
    setPending((p) => [...p, ...list])
  }

  const onDrop = (e: DragEvent) => {
    e.preventDefault()
    setDragging(false)
    addFiles(e.dataTransfer.files)
  }

  const close = () => {
    setPending([])
    onClose()
  }

  const save = () => {
    const all = [...saved, ...pending]
    knowledgeStore.saveDocuments(all)
    setSaved(all)
    setPending([])
    onSaved(all)
    toast.success(`${pending.length} document${pending.length === 1 ? '' : 's'} saved`)
    onClose()
  }

  const removeSaved = (id: string) => {
    const all = saved.filter((d) => d.id !== id)
    knowledgeStore.saveDocuments(all)
    setSaved(all)
    onSaved(all)
  }

  return (
    <Drawer
      open={open}
      title="Upload documents"
      subtitle="Add internal documents to your knowledge base"
      onClose={close}
      onSave={save}
      saveDisabled={pending.length === 0}
      saveLabel={pending.length ? `Save ${pending.length} file${pending.length === 1 ? '' : 's'}` : 'Save'}
    >
      {/* Drop zone */}
      <div
        onDragOver={(e) => {
          e.preventDefault()
          setDragging(true)
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
        onClick={() => inputRef.current?.click()}
        style={{
          border: `2px dashed ${dragging ? 'var(--c-accent)' : 'rgba(var(--c-dark-rgb), 0.3)'}`,
          backgroundColor: dragging ? 'rgba(var(--c-accent-soft-rgb), 0.06)' : 'rgba(var(--c-dark-rgb), 0.03)',
          borderRadius: 6,
          padding: '28px 16px',
          textAlign: 'center',
          cursor: 'pointer',
          transition: 'all 0.15s',
        }}
      >
        <svg viewBox="0 0 24 24" fill="var(--c-accent)" aria-hidden="true" style={{ width: 36, height: 36 }}>
          <path d="M19.35 10.04A7.49 7.49 0 0 0 12 4C9.11 4 6.6 5.64 5.35 8.04A5.994 5.994 0 0 0 0 14c0 3.31 2.69 6 6 6h13c2.76 0 5-2.24 5-5 0-2.64-2.05-4.78-4.65-4.96ZM14 13v4h-4v-4H7l5-5 5 5h-3Z" />
        </svg>
        <p style={{ margin: '8px 0 4px', fontSize: 14, fontWeight: 600, color: 'var(--c-dark)' }}>
          Drag and drop files here, or <span style={{ color: 'var(--c-accent)' }}>browse</span>
        </p>
        <p style={{ margin: 0, fontSize: 12, color: 'rgba(var(--c-dark-rgb), 0.6)' }}>PDF, Word, Excel, PowerPoint, TXT, CSV</p>
        <input
          ref={inputRef}
          type="file"
          multiple
          accept={ACCEPT}
          style={{ display: 'none' }}
          onChange={(e) => {
            addFiles(e.target.files)
            e.target.value = ''
          }}
        />
      </div>

      {pending.length > 0 && <FileList title="Ready to save" files={pending} onRemove={(id) => setPending((p) => p.filter((d) => d.id !== id))} />}
      {saved.length > 0 && <FileList title="Saved documents" files={saved} onRemove={removeSaved} />}
    </Drawer>
  )
}

function FileList({ title, files, onRemove }: { title: string; files: SavedDocument[]; onRemove: (id: string) => void }) {
  return (
    <div style={{ marginTop: 20 }}>
      <h3 style={{ margin: '0 0 10px', fontSize: 13, fontWeight: 700, color: 'var(--c-dark)' }}>
        {title} ({files.length})
      </h3>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {files.map((f) => (
          <div
            key={f.id}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 12,
              padding: '10px 12px',
              borderRadius: 6,
              border: '1px solid rgba(var(--c-dark-rgb), 0.12)',
            }}
          >
            <span
              style={{
                width: 38,
                height: 38,
                flexShrink: 0,
                borderRadius: 4,
                backgroundColor: 'rgba(var(--c-accent-soft-rgb), 0.12)',
                color: '#C0581A',
                fontSize: 10,
                fontWeight: 800,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              {f.type.slice(0, 4)}
            </span>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div
                style={{
                  fontSize: 13,
                  fontWeight: 600,
                  color: 'var(--c-dark)',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                }}
              >
                {f.name}
              </div>
              <div style={{ fontSize: 11, color: 'rgba(var(--c-dark-rgb), 0.6)' }}>{formatSize(f.size)}</div>
            </div>
            <button
              type="button"
              onClick={() => onRemove(f.id)}
              aria-label={`Remove ${f.name}`}
              style={{
                border: 0,
                background: 'transparent',
                cursor: 'pointer',
                color: '#C62828',
                fontSize: 12,
                fontWeight: 600,
              }}
            >
              Remove
            </button>
          </div>
        ))}
      </div>
    </div>
  )
}

export default UploadDrawer

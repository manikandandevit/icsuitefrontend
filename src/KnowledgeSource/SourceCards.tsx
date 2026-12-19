import { useState, type ReactNode } from 'react'
import { CustomApiIcon, GoogleDriveIcon, InternalDocsIcon, OneDriveIcon } from './brandIcons'
import UploadDrawer from './UploadDrawer'
import ApiDrawer from './ApiDrawer'
import { knowledgeStore, type CloudConnections } from './storage'
import { toast } from '../components/Toast'

type CardProps = {
  icon: ReactNode
  title: string
  description: string
  status: string
  active: boolean
  buttonLabel: string
  onClick: () => void
}

function SourceCard({ icon, title, description, status, active, buttonLabel, onClick }: CardProps) {
  const [hover, setHover] = useState(false)
  return (
    <div
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      style={{
        backgroundColor: 'var(--c-card)',
        border: '1px solid rgba(var(--c-text-rgb), 0.12)',
        borderRadius: 6,
        padding: 20,
        display: 'flex',
        flexDirection: 'column',
        gap: 14,
        boxShadow: hover ? '0 10px 24px rgba(var(--c-dark-rgb), 0.14)' : '0 1px 3px rgba(var(--c-dark-rgb), 0.06)',
        transform: hover ? 'translateY(-2px)' : 'none',
        transition: 'box-shadow 0.2s, transform 0.2s',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <span
          style={{
            width: 52,
            height: 52,
            borderRadius: 8,
            backgroundColor: 'var(--c-page)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {icon}
        </span>
        <span
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
            padding: '3px 10px',
            borderRadius: 999,
            fontSize: 11,
            fontWeight: 600,
            color: active ? '#2E7D32' : 'rgba(var(--c-text-rgb), 0.6)',
            backgroundColor: active ? 'rgba(46, 125, 50, 0.10)' : 'rgba(var(--c-text-rgb), 0.06)',
          }}
        >
          <span style={{ width: 6, height: 6, borderRadius: '50%', backgroundColor: 'currentColor' }} />
          {status}
        </span>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 4, flex: 1 }}>
        <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: 'var(--c-text)' }}>{title}</h3>
        <p style={{ margin: 0, fontSize: 12.5, lineHeight: 1.5, color: 'rgba(var(--c-text-rgb), 0.65)' }}>{description}</p>
      </div>

      <button
        type="button"
        onClick={onClick}
        style={{
          height: 40,
          border: active ? '1px solid var(--c-text)' : 0,
          borderRadius: 4,
          backgroundColor: active ? 'var(--c-card)' : 'var(--c-button)',
          color: active ? 'var(--c-text)' : 'var(--c-button-ink)',
          fontSize: 13,
          fontWeight: 600,
          cursor: 'pointer',
        }}
      >
        {buttonLabel}
      </button>
    </div>
  )
}

// The 4 knowledge source cards under the banner
function SourceCards() {
  const [docCount, setDocCount] = useState(() => knowledgeStore.getDocuments().length)
  const [apiCount, setApiCount] = useState(() => knowledgeStore.getApis().length)
  const [conn, setConn] = useState<CloudConnections>(() => knowledgeStore.getConnections())
  const [drawer, setDrawer] = useState<'upload' | 'api' | null>(null)

  const toggleCloud = (k: keyof CloudConnections, name: string) => {
    const next = { ...conn, [k]: !conn[k] }
    knowledgeStore.saveConnections(next)
    setConn(next)
    if (next[k]) toast.success(`${name} connected (design only)`)
    else toast.info(`${name} disconnected`)
  }

  return (
    <>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))', gap: 18 }}>
        <SourceCard
          icon={<InternalDocsIcon size={30} />}
          title="Upload Document"
          description="Upload PDFs, Word, Excel and other files from your computer."
          status={docCount ? `${docCount} uploaded` : 'No files'}
          active={docCount > 0}
          buttonLabel="Upload document"
          onClick={() => setDrawer('upload')}
        />
        <SourceCard
          icon={<GoogleDriveIcon size={30} />}
          title="Google Drive"
          description="Connect your Google Drive to use its files and folders."
          status={conn.googleDrive ? 'Connected' : 'Not connected'}
          active={conn.googleDrive}
          buttonLabel={conn.googleDrive ? 'Disconnect' : 'Connect'}
          onClick={() => toggleCloud('googleDrive', 'Google Drive')}
        />
        <SourceCard
          icon={<OneDriveIcon size={30} />}
          title="Microsoft OneDrive"
          description="Connect your OneDrive to use your Microsoft documents."
          status={conn.oneDrive ? 'Connected' : 'Not connected'}
          active={conn.oneDrive}
          buttonLabel={conn.oneDrive ? 'Disconnect' : 'Connect'}
          onClick={() => toggleCloud('oneDrive', 'Microsoft OneDrive')}
        />
        <SourceCard
          icon={<CustomApiIcon size={30} />}
          title="Custom API"
          description="Add your own APIs to bring in data from other systems."
          status={apiCount ? `${apiCount} API${apiCount === 1 ? '' : 's'}` : 'No APIs'}
          active={apiCount > 0}
          buttonLabel={apiCount ? 'Manage APIs' : 'Connect'}
          onClick={() => setDrawer('api')}
        />
      </div>

      <UploadDrawer open={drawer === 'upload'} onClose={() => setDrawer(null)} onSaved={(d) => setDocCount(d.length)} />
      <ApiDrawer open={drawer === 'api'} onClose={() => setDrawer(null)} onSaved={(a) => setApiCount(a.length)} />
    </>
  )
}

export default SourceCards

import { useState, type CSSProperties, type ReactNode } from 'react'
import Drawer from './Drawer'
import { knowledgeStore, newId, type ApiAuthType, type HttpMethod, type SavedApi } from './storage'
import { toast } from '../components/Toast'

type Props = {
  open: boolean
  onClose: () => void
  onSaved: (apis: SavedApi[]) => void
}

const emptyApi = (): SavedApi => ({
  id: newId(),
  name: '',
  url: '',
  method: 'GET',
  authType: 'none',
  authValue: '',
  headerName: 'x-api-key',
})

const isValidUrl = (u: string) => {
  try {
    const url = new URL(u)
    return url.protocol === 'http:' || url.protocol === 'https:'
  } catch {
    return false
  }
}

const input: CSSProperties = {
  height: 40,
  width: '100%',
  boxSizing: 'border-box',
  padding: '0 12px',
  border: '1px solid rgba(var(--c-text-rgb), 0.25)',
  borderRadius: 4,
  fontSize: 13,
  color: 'var(--c-text)',
  backgroundColor: 'var(--c-card)',
  outline: 'none',
}

const label: CSSProperties = { fontSize: 12, fontWeight: 600, color: 'var(--c-text)' }

// Drawer to add many custom APIs (name, URL, method, auth)
function ApiDrawer({ open, onClose, onSaved }: Props) {
  const load = () => {
    const saved = knowledgeStore.getApis()
    return saved.length ? saved : [emptyApi()]
  }
  const [rows, setRows] = useState<SavedApi[]>(load)
  const [touched, setTouched] = useState(false)

  const update = (id: string, patch: Partial<SavedApi>) =>
    setRows((r) => r.map((row) => (row.id === id ? { ...row, ...patch } : row)))

  const errorsFor = (row: SavedApi) => ({
    name: !row.name.trim() ? 'Name is required' : '',
    url: !row.url.trim() ? 'URL is required' : !isValidUrl(row.url) ? 'Enter a valid http(s) URL' : '',
    authValue: row.authType !== 'none' && !row.authValue.trim() ? 'Required' : '',
  })
  const hasErrors = rows.some((r) => Object.values(errorsFor(r)).some(Boolean))

  const close = () => {
    setRows(load())
    setTouched(false)
    onClose()
  }

  const save = () => {
    setTouched(true)
    if (hasErrors) return
    knowledgeStore.saveApis(rows)
    onSaved(rows)
    toast.success(`${rows.length} API${rows.length === 1 ? '' : 's'} saved`)
    setTouched(false)
    onClose()
  }

  return (
    <Drawer
      open={open}
      title="Connect custom APIs"
      subtitle="Add one or more APIs to pull knowledge from"
      onClose={close}
      onSave={save}
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        {rows.map((row, i) => {
          const err = touched ? errorsFor(row) : { name: '', url: '', authValue: '' }
          return (
            <div
              key={row.id}
              style={{
                border: '1px solid rgba(var(--c-text-rgb), 0.12)',
                borderRadius: 6,
                padding: 16,
                display: 'flex',
                flexDirection: 'column',
                gap: 12,
                backgroundColor: 'rgba(var(--c-text-rgb), 0.02)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--c-text)' }}>API {i + 1}</span>
                {rows.length > 1 && (
                  <button
                    type="button"
                    onClick={() => setRows((r) => r.filter((x) => x.id !== row.id))}
                    style={{ border: 0, background: 'transparent', cursor: 'pointer', color: '#C62828', fontSize: 12, fontWeight: 600 }}
                  >
                    Remove
                  </button>
                )}
              </div>

              <Field label="API name" error={err.name}>
                <input
                  style={input}
                  placeholder="e.g. HR Policies API"
                  value={row.name}
                  onChange={(e) => update(row.id, { name: e.target.value })}
                />
              </Field>

              <div style={{ display: 'grid', gridTemplateColumns: '110px 1fr', gap: 10 }}>
                <Field label="Method">
                  <select
                    style={input}
                    value={row.method}
                    onChange={(e) => update(row.id, { method: e.target.value as HttpMethod })}
                  >
                    {(['GET', 'POST', 'PUT', 'DELETE'] as HttpMethod[]).map((m) => (
                      <option key={m}>{m}</option>
                    ))}
                  </select>
                </Field>
                <Field label="Endpoint URL" error={err.url}>
                  <input
                    style={input}
                    placeholder="https://api.example.com/v1/docs"
                    value={row.url}
                    onChange={(e) => update(row.id, { url: e.target.value })}
                  />
                </Field>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '150px 1fr', gap: 10 }}>
                <Field label="Authentication">
                  <select
                    style={input}
                    value={row.authType}
                    onChange={(e) => update(row.id, { authType: e.target.value as ApiAuthType })}
                  >
                    <option value="none">None</option>
                    <option value="apiKey">API key</option>
                    <option value="bearer">Bearer token</option>
                  </select>
                </Field>
                {row.authType === 'apiKey' && (
                  <Field label="Header name">
                    <input
                      style={input}
                      value={row.headerName}
                      onChange={(e) => update(row.id, { headerName: e.target.value })}
                    />
                  </Field>
                )}
              </div>

              {row.authType !== 'none' && (
                <Field label={row.authType === 'apiKey' ? 'API key' : 'Token'} error={err.authValue}>
                  <input
                    style={input}
                    type="password"
                    autoComplete="off"
                    placeholder={row.authType === 'apiKey' ? 'Paste your API key' : 'Paste your token'}
                    value={row.authValue}
                    onChange={(e) => update(row.id, { authValue: e.target.value })}
                  />
                </Field>
              )}
            </div>
          )
        })}

        <button
          type="button"
          onClick={() => setRows((r) => [...r, emptyApi()])}
          style={{
            height: 42,
            border: '2px dashed rgba(var(--c-accent-soft-rgb), 0.6)',
            borderRadius: 6,
            backgroundColor: 'rgba(var(--c-accent-soft-rgb), 0.05)',
            color: '#C0581A',
            fontSize: 13,
            fontWeight: 700,
            cursor: 'pointer',
          }}
        >
          + Add another API
        </button>
      </div>
    </Drawer>
  )
}

function Field({ label: text, error, children }: { label: string; error?: string; children: ReactNode }) {
  return (
    <label style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
      <span style={label}>{text}</span>
      {children}
      {error && <span style={{ fontSize: 11, color: '#C62828' }}>{error}</span>}
    </label>
  )
}

export default ApiDrawer

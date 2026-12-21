import { useCallback, useEffect, useRef, useState, type ChangeEvent, type FormEvent, type ReactNode } from 'react'
import AppLayout from '../Layout/AppLayout'
import { getStoredUser, hasPermission } from '../api/authApi'
import {
  knowledgeSourceApi,
  type CustomApiItem,
  type GoogleFileItem,
  type InternalDocumentItem,
  type KnowledgeProvider,
  type KnowledgeStatusMap,
} from '../api/knowledgeSourceApi'
import { toast } from '../components/Toast'
import KnowledgeSourceBanner from './banners/BannerOption1'
import EmptyState from '../components/EmptyState'
import { WorkdayIcon } from '../IntelligentHub/sourceMeta'

const BROWN = 'var(--c-text)'

type ConnectorCardConfig = {
  id: KnowledgeProvider
  title: string
  subtitle: string
  logo: ReactNode
}

const CONNECTORS: ConnectorCardConfig[] = [
  {
    id: 'google_drive',
    title: 'Google Drive',
    subtitle: 'Connect your Google Drive to browse and sync documents & folders.',
    logo: (
      <svg viewBox="0 0 87.3 78" style={{ width: 42, height: 38 }} aria-hidden="true">
        <path d="M6.6 66.85 3.85 62.1c-.8-1.4-.8-3.1 0-4.5L26.2 18.9l15.4 26.7-15.4 26.7H14.4c-3.2 0-6.2-1.7-7.8-4.45Z" fill="#0066DA" />
        <path d="M43.65 45.6 28.25 18.9 40.3 3.45C41.9.7 44.9 0 47.4 0h10.8c3.2 0 6.2 1.7 7.8 4.45l22.35 38.7c.8 1.4.8 3.1 0 4.5l-2.75 4.75L43.65 45.6Z" fill="#00AC47" />
        <path d="M73.55 76.8c-1.6.8-3.4 1.2-5.2 1.2H19c-1.8 0-3.6-.4-5.2-1.2L26.2 55.3h47.35l12.4 21.5c-1.6.8-3.4 1.2-5.2 1.2Z" fill="#00832D" opacity="0.2" />
        <path d="M59.1 55.3H28.25L12.85 76.8c1.6.8 3.4 1.2 5.2 1.2h51.2c1.8 0 3.6-.4 5.2-1.2L59.1 55.3Z" fill="#2684FC" />
        <path d="M73.55 24.45 59.1 55.3l15.35 21.5c2.6-1.4 4.7-3.6 6.1-6.2l5.7-9.85c1.5-2.6 1.5-5.8 0-8.4L73.55 24.45Z" fill="#FFBA00" />
        <path d="M43.65 28.6 59.1 55.3H28.25L43.65 28.6Z" fill="#EA4335" />
      </svg>
    ),
  },
  {
    id: 'google_slides',
    title: 'Google Slides',
    subtitle: 'Connect Google Slides to access your presentations.',
    logo: (
      <svg viewBox="0 0 48 48" style={{ width: 40, height: 40 }} aria-hidden="true">
        <path fill="#FBBC04" d="M37 42H11c-1.65 0-3-1.35-3-3V9c0-1.65 1.35-3 3-3h18l11 11v22c0 1.65-1.35 3-3 3Z" />
        <path fill="#F29900" d="M29 6v11h11L29 6Z" />
        <path fill="#FFFFFF" d="M15 22h18v12H15V22Zm2 2v8h14v-8H17Z" />
      </svg>
    ),
  },
  {
    id: 'google_weather',
    title: 'Weather API',
    subtitle: 'Connect Google Weather API for live weather conditions.',
    logo: (
      <svg viewBox="0 0 48 48" style={{ width: 40, height: 40 }} aria-hidden="true">
        <path fill="#EA4335" d="M24 6c-6.6 0-12 5.4-12 12 0 8.5 12 22 12 22s12-13.5 12-22c0-6.6-5.4-12-12-12Z" />
        <path fill="#4285F4" d="M24 6v12h12c0-6.6-5.4-12-12-12Z" />
        <path fill="#34A853" d="M24 27.5V40s12-13.5 12-22H24v9.5Z" />
        <path fill="#FBBC04" d="M12 18c0 4.2 3.1 9.5 6.3 14L24 18H12Z" />
        <circle cx="24" cy="18" r="5.5" fill="#FFFFFF" />
      </svg>
    ),
  },
  {
    id: 'google_solar',
    title: 'Solar API',
    subtitle: 'Sunlight & solar radiation for crop sunlight and solar pump planning.',
    logo: (
      <svg viewBox="0 0 48 48" style={{ width: 40, height: 40 }} aria-hidden="true">
        <circle cx="24" cy="24" r="10" fill="#FBBC04" />
        <path
          stroke="#FF6B00"
          strokeWidth="3"
          strokeLinecap="round"
          d="M24 5v5M24 38v5M5 24h5M38 24h5M10.6 10.6l3.5 3.5M33.9 33.9l3.5 3.5M37.4 10.6l-3.5 3.5M14.1 33.9l-3.5 3.5"
        />
      </svg>
    ),
  },
  {
    id: 'google_elevation',
    title: 'Elevation API',
    subtitle: 'Land height & slope data for water flow and irrigation planning.',
    logo: (
      <svg viewBox="0 0 48 48" style={{ width: 40, height: 40 }} aria-hidden="true">
        <path fill="#34A853" d="M6 38 19 16l9 14 5-7 9 15H6Z" />
        <path fill="#81C784" d="m19 16 4.5 7-3.5 3-3-3.5L19 16Z" />
      </svg>
    ),
  },
  {
    id: 'google_air_quality',
    title: 'Air Quality API',
    subtitle: 'Monitor air quality and environmental conditions around farms.',
    logo: (
      <svg viewBox="0 0 48 48" style={{ width: 40, height: 40 }} aria-hidden="true">
        <path
          fill="none"
          stroke="#4285F4"
          strokeWidth="3.2"
          strokeLinecap="round"
          d="M8 20h24a4 4 0 1 0-4-4M8 28h28a4 4 0 1 1-4 4M8 35h16"
        />
      </svg>
    ),
  },
  {
    id: 'google_pollen',
    title: 'Pollen API',
    subtitle: 'Track pollen levels and crop pollination conditions.',
    logo: (
      <svg viewBox="0 0 48 48" style={{ width: 40, height: 40 }} aria-hidden="true">
        <circle cx="24" cy="24" r="5" fill="#FF6B00" />
        <circle cx="24" cy="13" r="4.5" fill="#FBBC04" />
        <circle cx="24" cy="35" r="4.5" fill="#FBBC04" />
        <circle cx="13" cy="24" r="4.5" fill="#FBBC04" />
        <circle cx="35" cy="24" r="4.5" fill="#FBBC04" />
      </svg>
    ),
  },
  {
    id: 'google_earth_engine',
    title: 'Google Earth Engine',
    subtitle: 'Satellite imagery, NDVI crop health & soil moisture analysis.',
    logo: (
      <svg viewBox="0 0 48 48" style={{ width: 40, height: 40 }} aria-hidden="true">
        <circle cx="24" cy="24" r="16" fill="#1A73E8" />
        <path
          fill="#34A853"
          d="M16 14c4-2 9 0 10 4s-2 6 2 9 6 4 4 9c-4 2-10 1-14-3s-6-10-2-19Z"
        />
      </svg>
    ),
  },
]

function KnowledgeSource() {
  const user = getStoredUser()
  const canAdd = hasPermission(user, 'knowledge_source', 'add')
  const canDelete = canAdd
  const canUploadDoc = hasPermission(user, 'upload_document', 'add')
  const canDownloadDoc = hasPermission(user, 'upload_document', 'download')
  const canDeleteDoc = hasPermission(user, 'upload_document', 'delete')

  const [status, setStatus] = useState<KnowledgeStatusMap | null>(null)
  const [customApis, setCustomApis] = useState<CustomApiItem[]>([])
  const [documents, setDocuments] = useState<InternalDocumentItem[]>([])
  const [loading, setLoading] = useState(true)
  const [busyProvider, setBusyProvider] = useState<KnowledgeProvider | null>(null)
  const [connectSuccessModal, setConnectSuccessModal] = useState<{ title: string; subtitle: string } | null>(null)

  // Right-side Drawer to preview fetched Drive / Slides / Weather data
  const [previewProvider, setPreviewProvider] = useState<KnowledgeProvider | null>(null)
  const [previewLoading, setPreviewLoading] = useState(false)
  const [files, setFiles] = useState<GoogleFileItem[]>([])
  const [weatherData, setWeatherData] = useState<Record<string, unknown> | null>(null)

  // Right-side Drawer for Custom APIs (multiple connections)
  const [customOpen, setCustomOpen] = useState(false)
  const [apiName, setApiName] = useState('')
  const [apiEndpoint, setApiEndpoint] = useState('')
  const [apiMethod, setApiMethod] = useState<'GET' | 'POST'>('GET')
  const [apiAuthType, setApiAuthType] = useState<'none' | 'bearer' | 'api_key'>('none')
  const [apiHeaderName, setApiHeaderName] = useState('x-api-key')
  const [apiKeyVal, setApiKeyVal] = useState('')
  const [addingCustom, setAddingCustom] = useState(false)
  const [methodOpen, setMethodOpen] = useState(false)
  const [authTypeOpen, setAuthTypeOpen] = useState(false)
  const methodRef = useRef<HTMLDivElement>(null)
  const authTypeRef = useRef<HTMLDivElement>(null)
  const [testingId, setTestingId] = useState<string | null>(null)
  const [testResult, setTestResult] = useState<{ id: string; status: number; body: unknown } | null>(null)

  // Right-side Drawer for Internal Documents
  const [docsOpen, setDocsOpen] = useState(false)
  const [docTitle, setDocTitle] = useState('')
  const [pickedFile, setPickedFile] = useState<File | null>(null)
  const [uploadingDoc, setUploadingDoc] = useState(false)
  const docFileRef = useRef<HTMLInputElement>(null)

  const loadStatus = useCallback(async () => {
    setLoading(true)
    try {
      const [statusRes, customRes, docsRes] = await Promise.all([
        knowledgeSourceApi.getStatus(),
        knowledgeSourceApi.listCustomApis(),
        knowledgeSourceApi.listDocuments(),
      ])
      setStatus(statusRes)
      setCustomApis(customRes)
      setDocuments(docsRes)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to load connections')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const connected = params.get('connected')
    const oauthError = params.get('oauthError')
    if (connected) {
      toast.success(`${connected.replace('_', ' ')} connected successfully`)
      window.history.replaceState(null, '', '/knowledge-source')
    } else if (oauthError) {
      toast.error(oauthError)
      window.history.replaceState(null, '', '/knowledge-source')
    }
    loadStatus()
  }, [loadStatus])

  useEffect(() => {
    if (!methodOpen && !authTypeOpen) return
    const onClick = (e: MouseEvent) => {
      if (methodOpen && !methodRef.current?.contains(e.target as Node)) setMethodOpen(false)
      if (authTypeOpen && !authTypeRef.current?.contains(e.target as Node)) setAuthTypeOpen(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMethodOpen(false)
        setAuthTypeOpen(false)
      }
    }
    document.addEventListener('mousedown', onClick)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onClick)
      document.removeEventListener('keydown', onKey)
    }
  }, [methodOpen, authTypeOpen])

  const handleConnect = async (provider: KnowledgeProvider) => {
    setBusyProvider(provider)
    try {
      const { url } = await knowledgeSourceApi.getGoogleAuthUrl(provider)
      window.location.href = url
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to start Google connection')
      setBusyProvider(null)
    }
  }

  const handleDemoConnect = async (provider: 'acra' | 'crif_bizinsights' | 'workday') => {
    setBusyProvider(provider)
    try {
      await knowledgeSourceApi.connectDemo(provider)
      await loadStatus()
      setConnectSuccessModal({
        title: provider === 'acra' ? 'ACRA Connected' : provider === 'workday' ? 'Workday Connected' : 'CRIF BizInsights Connected',
        subtitle:
          provider === 'acra'
            ? 'Singapore company profile & XBRL financial data source is ready.'
            : provider === 'workday'
              ? 'Workday HR, employee and payroll source is ready (demo).'
              : 'ACRA profile, credit score & risk analytics source is ready.',
      })
      window.setTimeout(() => {
        setConnectSuccessModal(null)
      }, 2000)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to connect')
    } finally {
      setBusyProvider(null)
    }
  }

  const handleDisconnect = async (provider: KnowledgeProvider) => {
    setBusyProvider(provider)
    try {
      await knowledgeSourceApi.disconnect(provider)
      toast.success('Disconnected successfully')
      if (previewProvider === provider) setPreviewProvider(null)
      loadStatus()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to disconnect')
    } finally {
      setBusyProvider(null)
    }
  }

  const handleOpenPreview = async (provider: KnowledgeProvider) => {
    setPreviewProvider(provider)
    setPreviewLoading(true)
    setFiles([])
    setWeatherData(null)
    try {
      if (provider === 'google_drive') {
        setFiles(await knowledgeSourceApi.listDriveFiles())
      } else if (provider === 'google_slides') {
        setFiles(await knowledgeSourceApi.listSlides())
      } else {
        setWeatherData(await knowledgeSourceApi.getWeather())
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to fetch data')
    } finally {
      setPreviewLoading(false)
    }
  }

  const connectedCount =
    (status ? CONNECTORS.filter((c) => status[c.id]?.connected).length : 0) +
    (customApis.length > 0 ? 1 : 0) +
    (documents.length > 0 ? 1 : 0)

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0] || null
    setPickedFile(f)
    if (f && !docTitle.trim()) {
      setDocTitle(f.name.replace(/\.[^/.]+$/, ''))
    }
  }

  const handleUploadDocument = async (e: FormEvent) => {
    e.preventDefault()
    if (!pickedFile) {
      toast.error('Please select a document to upload')
      return
    }
    if (pickedFile.size > 10 * 1024 * 1024) {
      toast.error('File size must be under 10 MB')
      return
    }
    setUploadingDoc(true)
    try {
      const dataBase64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader()
        reader.onerror = () => reject(new Error('Failed to read file'))
        reader.onload = () => resolve(reader.result as string)
        reader.readAsDataURL(pickedFile)
      })
      const created = await knowledgeSourceApi.uploadDocument({
        title: docTitle.trim() || pickedFile.name,
        fileName: pickedFile.name,
        mimeType: pickedFile.type || 'application/octet-stream',
        dataBase64,
      })
      setDocuments((prev) => [created, ...prev])
      setDocTitle('')
      setPickedFile(null)
      if (docFileRef.current) docFileRef.current.value = ''
      toast.success('Document uploaded successfully')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to upload document')
    } finally {
      setUploadingDoc(false)
    }
  }

  const handleDeleteDocument = async (id: string) => {
    try {
      await knowledgeSourceApi.deleteDocument(id)
      setDocuments((prev) => prev.filter((d) => d.id !== id))
      toast.success('Document deleted')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to delete document')
    }
  }

  const handleAddCustomApi = async (e: FormEvent) => {
    e.preventDefault()
    if (!apiName.trim() || !apiEndpoint.trim()) {
      toast.error('API Name and Endpoint URL are required')
      return
    }
    setAddingCustom(true)
    try {
      const created = await knowledgeSourceApi.createCustomApi({
        name: apiName.trim(),
        endpoint: apiEndpoint.trim(),
        method: apiMethod,
        authType: apiAuthType,
        headerName: apiHeaderName.trim() || 'x-api-key',
        apiKey: apiKeyVal,
      })
      setCustomApis((prev) => [created, ...prev])
      setApiName('')
      setApiEndpoint('')
      setApiKeyVal('')
      toast.success('Custom API connected')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to add Custom API')
    } finally {
      setAddingCustom(false)
    }
  }

  const handleTestCustomApi = async (id: string) => {
    setTestingId(id)
    setTestResult(null)
    try {
      const res = await knowledgeSourceApi.testCustomApi(id)
      setTestResult({ id, status: res.status, body: res.body })
      if (res.ok) toast.success(`API responded (${res.status})`)
      else toast.error(`API returned status ${res.status}`)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to call Custom API')
    } finally {
      setTestingId(null)
    }
  }

  const handleDeleteCustomApi = async (id: string) => {
    try {
      await knowledgeSourceApi.deleteCustomApi(id)
      setCustomApis((prev) => prev.filter((item) => item.id !== id))
      if (testResult?.id === id) setTestResult(null)
      toast.success('Custom API removed')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to remove Custom API')
    }
  }

  return (
    <AppLayout title="Knowledge Source">
      <div style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 20 }}>
        {/* Animated knowledge sources banner (full width, at the very top) */}
        <KnowledgeSourceBanner
          status={loading ? 'Checking...' : `${connectedCount} / ${CONNECTORS.length + 2} Connected`}
        />

        {/* 4-Column Grid of Connector Cards */}
        <div
          className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4"
        >
          {/* Custom API Card (supports multiple custom APIs) */}
          <div
            style={{
              backgroundColor: 'var(--c-card)',
              border: '1px solid rgba(var(--c-text-rgb), 0.14)',
              borderRadius: 8,
              padding: 22,
              display: 'flex',
              flexDirection: 'column',
              gap: 14,
              boxShadow: '0 2px 8px rgba(var(--c-dark-rgb), 0.05)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div
                style={{
                  width: 56,
                  height: 56,
                  borderRadius: 10,
                  backgroundColor: 'rgba(var(--c-text-rgb), 0.04)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <svg viewBox="0 0 24 24" fill={BROWN} style={{ width: 32, height: 32 }} aria-hidden="true">
                  <path d="M16.5 6v3.5l2.5 2.5-2.5 2.5V18h-2v-3.5L12 12l2.5-2.5V6h2Zm-9 0v3.5L5 12l2.5 2.5V18h2v-3.5L12 12 9.5 9.5V6h-2Z" />
                </svg>
              </div>
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  padding: '3px 10px',
                  borderRadius: 999,
                  fontSize: 11,
                  fontWeight: 600,
                  color: customApis.length > 0 ? '#2E7D32' : 'rgba(var(--c-text-rgb), 0.6)',
                  backgroundColor:
                    customApis.length > 0 ? 'rgba(46, 125, 50, 0.1)' : 'rgba(var(--c-text-rgb), 0.07)',
                }}
              >
                <span style={{ width: 6, height: 6, borderRadius: '50%', backgroundColor: 'currentColor' }} />
                {loading
                  ? 'Checking...'
                  : customApis.length > 0
                    ? `${customApis.length} Connected`
                    : 'Not Connected'}
              </span>
            </div>

            <div>
              <h2 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: BROWN }}>Custom API</h2>
              <p style={{ margin: '6px 0 0', fontSize: 12, lineHeight: 1.45, color: 'rgba(var(--c-text-rgb), 0.7)' }}>
                Connect multiple custom REST APIs with optional Bearer or API Key auth.
              </p>
            </div>

            <div style={{ marginTop: 'auto', display: 'flex', gap: 8 }}>
              <button
                type="button"
                onClick={() => {
                  setPreviewProvider(null)
                  setDocsOpen(false)
                  setCustomOpen(true)
                }}
                style={{
                  flex: 1,
                  height: 36,
                  borderRadius: 4,
                  border: 0,
                  backgroundColor: 'var(--c-button)',
                  color: 'var(--c-button-ink)',
                  fontSize: 13,
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                {customApis.length > 0 ? 'Manage APIs' : 'Connect'}
              </button>
            </div>
          </div>

          {/* Internal Documents Upload Card */}
          <div
            style={{
              backgroundColor: 'var(--c-card)',
              border: '1px solid rgba(var(--c-text-rgb), 0.14)',
              borderRadius: 8,
              padding: 22,
              display: 'flex',
              flexDirection: 'column',
              gap: 14,
              boxShadow: '0 2px 8px rgba(var(--c-dark-rgb), 0.05)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div
                style={{
                  width: 56,
                  height: 56,
                  borderRadius: 10,
                  backgroundColor: 'rgba(var(--c-text-rgb), 0.04)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <svg viewBox="0 0 24 24" fill="var(--c-accent)" style={{ width: 32, height: 32 }} aria-hidden="true">
                  <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8l-6-6Zm-1 13v4h-2v-4H8l4-4 4 4h-3Zm0-6V3.5L18.5 9H13Z" />
                </svg>
              </div>
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  padding: '3px 10px',
                  borderRadius: 999,
                  fontSize: 11,
                  fontWeight: 600,
                  color: documents.length > 0 ? '#2E7D32' : 'rgba(var(--c-text-rgb), 0.6)',
                  backgroundColor:
                    documents.length > 0 ? 'rgba(46, 125, 50, 0.1)' : 'rgba(var(--c-text-rgb), 0.07)',
                }}
              >
                <span style={{ width: 6, height: 6, borderRadius: '50%', backgroundColor: 'currentColor' }} />
                {loading
                  ? 'Checking...'
                  : documents.length > 0
                    ? `${documents.length} Uploaded`
                    : 'No Documents'}
              </span>
            </div>

            <div>
              <h2 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: BROWN }}>Internal Documents</h2>
              <p style={{ margin: '6px 0 0', fontSize: 12, lineHeight: 1.45, color: 'rgba(var(--c-text-rgb), 0.7)' }}>
                Upload PDF, Word, Excel, or text files directly into your knowledge base.
              </p>
            </div>

            <div style={{ marginTop: 'auto', display: 'flex', gap: 8 }}>
              <button
                type="button"
                onClick={() => window.location.assign('/knowledge-source/documents')}
                style={{
                  flex: 1,
                  height: 36,
                  borderRadius: 4,
                  border: 0,
                  backgroundColor: 'var(--c-button)',
                  color: 'var(--c-button-ink)',
                  fontSize: 13,
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                {documents.length > 0 ? 'Upload / Manage' : 'Upload'}
              </button>
            </div>
          </div>

          {/* iHRConnectz Card */}
          <div
            style={{
              backgroundColor: 'var(--c-card)',
              border: '1px solid rgba(var(--c-text-rgb), 0.14)',
              borderRadius: 8,
              padding: 22,
              display: 'flex',
              flexDirection: 'column',
              gap: 14,
              boxShadow: '0 2px 8px rgba(var(--c-dark-rgb), 0.05)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div
                style={{
                  width: 56,
                  height: 56,
                  borderRadius: 10,
                  backgroundColor: 'rgba(var(--c-main-rgb), 0.08)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  overflow: 'hidden',
                }}
              >
                <img
                  src="/ihrconnectz-icon.png"
                  alt="iHRConnectz"
                  style={{ width: 44, height: 44, objectFit: 'contain', borderRadius: 8 }}
                />
              </div>
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  padding: '3px 10px',
                  borderRadius: 999,
                  fontSize: 11,
                  fontWeight: 600,
                  color: 'rgba(var(--c-text-rgb), 0.6)',
                  backgroundColor: 'rgba(var(--c-text-rgb), 0.07)',
                }}
              >
                <span style={{ width: 6, height: 6, borderRadius: '50%', backgroundColor: 'currentColor' }} />
                Not Connected
              </span>
            </div>

            <div>
              <h2 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: BROWN }}>iHRConnectz</h2>
              <p style={{ margin: '6px 0 0', fontSize: 12, lineHeight: 1.45, color: 'rgba(var(--c-text-rgb), 0.7)' }}>
                Connect HR, employee directory, attendance, and payroll knowledge sources.
              </p>
            </div>

            <div style={{ marginTop: 'auto', display: 'flex', gap: 8 }}>
              <button
                type="button"
                onClick={() => toast.info('iHRConnectz connector integration coming soon')}
                style={{
                  flex: 1,
                  height: 36,
                  borderRadius: 4,
                  border: 0,
                  backgroundColor: 'var(--c-button)',
                  color: 'var(--c-button-ink)',
                  fontSize: 13,
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                Connect
              </button>
            </div>
          </div>

          {/* iSafety Card */}
          <div
            style={{
              backgroundColor: 'var(--c-card)',
              border: '1px solid rgba(var(--c-text-rgb), 0.14)',
              borderRadius: 8,
              padding: 22,
              display: 'flex',
              flexDirection: 'column',
              gap: 14,
              boxShadow: '0 2px 8px rgba(var(--c-dark-rgb), 0.05)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div
                style={{
                  width: 56,
                  height: 56,
                  borderRadius: 10,
                  backgroundColor: 'rgba(var(--c-accent-rgb), 0.1)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  overflow: 'hidden',
                }}
              >
                <img
                  src="/isafety-icon.jpg"
                  alt="iSafety"
                  style={{ width: 44, height: 44, objectFit: 'contain', borderRadius: 8 }}
                />
              </div>
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  padding: '3px 10px',
                  borderRadius: 999,
                  fontSize: 11,
                  fontWeight: 600,
                  color: 'rgba(var(--c-text-rgb), 0.6)',
                  backgroundColor: 'rgba(var(--c-text-rgb), 0.07)',
                }}
              >
                <span style={{ width: 6, height: 6, borderRadius: '50%', backgroundColor: 'currentColor' }} />
                Not Connected
              </span>
            </div>

            <div>
              <h2 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: BROWN }}>iSafety</h2>
              <p style={{ margin: '6px 0 0', fontSize: 12, lineHeight: 1.45, color: 'rgba(var(--c-text-rgb), 0.7)' }}>
                Connect safety permits, incident reports, gas-test logs, and compliance SOPs.
              </p>
            </div>

            <div style={{ marginTop: 'auto', display: 'flex', gap: 8 }}>
              <button
                type="button"
                onClick={() => toast.info('iSafety connector integration coming soon')}
                style={{
                  flex: 1,
                  height: 36,
                  borderRadius: 4,
                  border: 0,
                  backgroundColor: 'var(--c-button)',
                  color: 'var(--c-button-ink)',
                  fontSize: 13,
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                Connect
              </button>
            </div>
          </div>

          {/* Workday Card (demo connection) */}
          {(() => {
            const connected = Boolean(status?.workday?.connected)
            const busy = busyProvider === 'workday'
            return (
              <div style={{ backgroundColor: 'var(--c-card)', border: '1px solid rgba(var(--c-text-rgb), 0.14)', borderRadius: 8, padding: 22, display: 'flex', flexDirection: 'column', gap: 14, boxShadow: '0 2px 8px rgba(var(--c-dark-rgb), 0.05)' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div style={{ width: 56, height: 56, borderRadius: 10, backgroundColor: 'rgba(245, 158, 11, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <WorkdayIcon size={40} />
                  </div>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '3px 10px', borderRadius: 999, fontSize: 11, fontWeight: 600, color: connected ? '#2E7D32' : 'rgba(var(--c-text-rgb), 0.6)', backgroundColor: connected ? 'rgba(46, 125, 50, 0.1)' : 'rgba(var(--c-text-rgb), 0.07)' }}>
                    <span style={{ width: 6, height: 6, borderRadius: '50%', backgroundColor: 'currentColor' }} />
                    {loading ? 'Checking...' : connected ? 'Connected' : 'Not Connected'}
                  </span>
                </div>

                <div>
                  <h2 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: BROWN }}>Workday</h2>
                  <p style={{ margin: '6px 0 0', fontSize: 12, lineHeight: 1.45, color: 'rgba(var(--c-text-rgb), 0.7)' }}>
                    Connect Workday HR data: employees, leave, attendance and payroll.
                  </p>
                </div>

                <div style={{ marginTop: 'auto', display: 'flex', gap: 8 }}>
                  {!connected ? (
                    canAdd && (
                      <button
                        type="button"
                        disabled={busy || loading}
                        onClick={() => handleDemoConnect('workday')}
                        style={{ flex: 1, height: 36, borderRadius: 4, border: 0, backgroundColor: 'var(--c-button)', color: 'var(--c-button-ink)', fontSize: 13, fontWeight: 600, cursor: busy ? 'wait' : 'pointer', opacity: busy || loading ? 0.65 : 1 }}
                      >
                        {busy ? 'Connecting...' : 'Connect'}
                      </button>
                    )
                  ) : (
                    <>
                      <div style={{ flex: 1, height: 36, borderRadius: 4, backgroundColor: 'rgba(46, 125, 50, 0.1)', border: '1px solid rgba(46, 125, 50, 0.35)', color: '#2E7D32', fontSize: 13, fontWeight: 600, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                          <polyline points="20 6 9 17 4 12" />
                        </svg>
                        Connected
                      </div>
                      {canDelete && (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleDisconnect('workday')}
                          style={{ height: 36, padding: '0 12px', borderRadius: 4, border: '1px solid rgba(198, 40, 40, 0.45)', backgroundColor: 'var(--c-card)', color: '#C62828', fontSize: 12, fontWeight: 600, cursor: 'pointer' }}
                        >
                          Disconnect
                        </button>
                      )}
                    </>
                  )}
                </div>
              </div>
            )
          })()}

          {/* ACRA Card */}
          {(() => {
            const acraConnected = Boolean(status?.acra?.connected)
            const acraBusy = busyProvider === 'acra'
            return (
              <div
                style={{
                  backgroundColor: 'var(--c-card)',
                  border: '1px solid rgba(var(--c-text-rgb), 0.14)',
                  borderRadius: 8,
                  padding: 22,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 14,
                  boxShadow: '0 2px 8px rgba(var(--c-dark-rgb), 0.05)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div
                    style={{
                      width: 56,
                      height: 56,
                      borderRadius: 10,
                      backgroundColor: 'rgba(220, 38, 38, 0.08)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      overflow: 'hidden',
                    }}
                  >
                    <svg viewBox="0 0 48 48" style={{ width: 40, height: 40 }} aria-hidden="true">
                      <rect x="7" y="14" width="20" height="27" rx="2" fill="var(--c-text)" />
                      <path d="M12 9h10l3 5H9l3-5Z" fill="#DC2626" />
                      <rect x="11" y="19" width="4" height="4" rx="0.8" fill="#FFFFFF" />
                      <rect x="19" y="19" width="4" height="4" rx="0.8" fill="#FFFFFF" />
                      <rect x="11" y="26" width="4" height="4" rx="0.8" fill="#FFFFFF" />
                      <rect x="19" y="26" width="4" height="4" rx="0.8" fill="#FFFFFF" />
                      <rect x="14.5" y="33" width="5" height="8" rx="1" fill="#F59E0B" />
                      <rect x="29" y="22" width="12" height="19" rx="2" fill="#EEF2FF" stroke="var(--c-text)" strokeWidth="1.6" />
                      <path d="M32 35v-4M35 35v-7M38 35v-9" stroke="#DC2626" strokeWidth="2.2" strokeLinecap="round" />
                    </svg>
                  </div>
                  <span
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 6,
                      padding: '3px 10px',
                      borderRadius: 999,
                      fontSize: 11,
                      fontWeight: 600,
                      color: acraConnected ? '#2E7D32' : 'rgba(var(--c-text-rgb), 0.6)',
                      backgroundColor: acraConnected ? 'rgba(46, 125, 50, 0.1)' : 'rgba(var(--c-text-rgb), 0.07)',
                    }}
                  >
                    <span style={{ width: 6, height: 6, borderRadius: '50%', backgroundColor: 'currentColor' }} />
                    {loading ? 'Checking...' : acraConnected ? 'Connected' : 'Not Connected'}
                  </span>
                </div>

                <div>
                  <h2 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: BROWN }}>ACRA</h2>
                  <p style={{ margin: '6px 0 0', fontSize: 12, lineHeight: 1.45, color: 'rgba(var(--c-text-rgb), 0.7)' }}>
                    Access Singapore company profiles, UEN registry, directors, shareholders, and XBRL financial statements.
                  </p>
                </div>

                <div style={{ marginTop: 'auto', display: 'flex', gap: 8 }}>
                  {!acraConnected ? (
                    canAdd && (
                      <button
                        type="button"
                        disabled={acraBusy || loading}
                        onClick={() => handleDemoConnect('acra')}
                        style={{
                          flex: 1,
                          height: 36,
                          borderRadius: 4,
                          border: 0,
                          backgroundColor: 'var(--c-button)',
                          color: 'var(--c-button-ink)',
                          fontSize: 13,
                          fontWeight: 600,
                          cursor: acraBusy ? 'wait' : 'pointer',
                          opacity: acraBusy || loading ? 0.65 : 1,
                        }}
                      >
                        {acraBusy ? 'Connecting...' : 'Connect'}
                      </button>
                    )
                  ) : (
                    <>
                      <div
                        style={{
                          flex: 1,
                          height: 36,
                          borderRadius: 4,
                          backgroundColor: 'rgba(46, 125, 50, 0.1)',
                          border: '1px solid rgba(46, 125, 50, 0.35)',
                          color: '#2E7D32',
                          fontSize: 13,
                          fontWeight: 600,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: 6,
                        }}
                      >
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                          <polyline points="20 6 9 17 4 12" />
                        </svg>
                        Connected
                      </div>
                      {canDelete && (
                        <button
                          type="button"
                          disabled={acraBusy}
                          onClick={() => handleDisconnect('acra')}
                          style={{
                            height: 36,
                            padding: '0 12px',
                            borderRadius: 4,
                            border: '1px solid rgba(198, 40, 40, 0.45)',
                            backgroundColor: 'var(--c-card)',
                            color: '#C62828',
                            fontSize: 12,
                            fontWeight: 600,
                            cursor: 'pointer',
                          }}
                        >
                          Disconnect
                        </button>
                      )}
                    </>
                  )}
                </div>
              </div>
            )
          })()}

          {/* CRIF BizInsights Card */}
          {(() => {
            const crifConnected = Boolean(status?.crif_bizinsights?.connected)
            const crifBusy = busyProvider === 'crif_bizinsights'
            return (
              <div
                style={{
                  backgroundColor: 'var(--c-card)',
                  border: '1px solid rgba(var(--c-text-rgb), 0.14)',
                  borderRadius: 8,
                  padding: 22,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 14,
                  boxShadow: '0 2px 8px rgba(var(--c-dark-rgb), 0.05)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div
                    style={{
                      width: 56,
                      height: 56,
                      borderRadius: 10,
                      backgroundColor: 'rgba(16, 185, 129, 0.1)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      overflow: 'hidden',
                    }}
                  >
                    <svg viewBox="0 0 48 48" style={{ width: 40, height: 40 }} aria-hidden="true">
                      <path
                        d="M10 30a14 14 0 1 1 28 0"
                        fill="none"
                        stroke="#E2E8F0"
                        strokeWidth="5"
                        strokeLinecap="round"
                      />
                      <path
                        d="M10 30a14 14 0 0 1 21-12.1"
                        fill="none"
                        stroke="#10B981"
                        strokeWidth="5"
                        strokeLinecap="round"
                      />
                      <path
                        d="M31 17.9A14 14 0 0 1 38 30"
                        fill="none"
                        stroke="var(--c-main)"
                        strokeWidth="5"
                        strokeLinecap="round"
                      />
                      <circle cx="24" cy="30" r="3" fill="var(--c-text)" />
                      <path d="M24 30l8-7" stroke="var(--c-text)" strokeWidth="2.4" strokeLinecap="round" />
                      <rect x="11" y="36" width="26" height="5" rx="2.5" fill="var(--c-text)" opacity="0.12" />
                      <rect x="11" y="36" width="18" height="5" rx="2.5" fill="#10B981" />
                    </svg>
                  </div>
                  <span
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 6,
                      padding: '3px 10px',
                      borderRadius: 999,
                      fontSize: 11,
                      fontWeight: 600,
                      color: crifConnected ? '#2E7D32' : 'rgba(var(--c-text-rgb), 0.6)',
                      backgroundColor: crifConnected ? 'rgba(46, 125, 50, 0.1)' : 'rgba(var(--c-text-rgb), 0.07)',
                    }}
                  >
                    <span style={{ width: 6, height: 6, borderRadius: '50%', backgroundColor: 'currentColor' }} />
                    {loading ? 'Checking...' : crifConnected ? 'Connected' : 'Not Connected'}
                  </span>
                </div>

                <div>
                  <h2 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: BROWN }}>CRIF BizInsights</h2>
                  <p style={{ margin: '6px 0 0', fontSize: 12, lineHeight: 1.45, color: 'rgba(var(--c-text-rgb), 0.7)' }}>
                    Connect ACRA profiles, credit scores, risk ratings, payment performance, and XBRL financial insights.
                  </p>
                </div>

                <div style={{ marginTop: 'auto', display: 'flex', gap: 8 }}>
                  {!crifConnected ? (
                    canAdd && (
                      <button
                        type="button"
                        disabled={crifBusy || loading}
                        onClick={() => handleDemoConnect('crif_bizinsights')}
                        style={{
                          flex: 1,
                          height: 36,
                          borderRadius: 4,
                          border: 0,
                          backgroundColor: 'var(--c-button)',
                          color: 'var(--c-button-ink)',
                          fontSize: 13,
                          fontWeight: 600,
                          cursor: crifBusy ? 'wait' : 'pointer',
                          opacity: crifBusy || loading ? 0.65 : 1,
                        }}
                      >
                        {crifBusy ? 'Connecting...' : 'Connect'}
                      </button>
                    )
                  ) : (
                    <>
                      <div
                        style={{
                          flex: 1,
                          height: 36,
                          borderRadius: 4,
                          backgroundColor: 'rgba(46, 125, 50, 0.1)',
                          border: '1px solid rgba(46, 125, 50, 0.35)',
                          color: '#2E7D32',
                          fontSize: 13,
                          fontWeight: 600,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: 6,
                        }}
                      >
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                          <polyline points="20 6 9 17 4 12" />
                        </svg>
                        Connected
                      </div>
                      {canDelete && (
                        <button
                          type="button"
                          disabled={crifBusy}
                          onClick={() => handleDisconnect('crif_bizinsights')}
                          style={{
                            height: 36,
                            padding: '0 12px',
                            borderRadius: 4,
                            border: '1px solid rgba(198, 40, 40, 0.45)',
                            backgroundColor: 'var(--c-card)',
                            color: '#C62828',
                            fontSize: 12,
                            fontWeight: 600,
                            cursor: 'pointer',
                          }}
                        >
                          Disconnect
                        </button>
                      )}
                    </>
                  )}
                </div>
              </div>
            )
          })()}

          {CONNECTORS.map((c) => {
            const info = status?.[c.id]
            const connected = Boolean(info?.connected)
            const busy = busyProvider === c.id

            return (
              <div
                key={c.id}
                style={{
                  backgroundColor: 'var(--c-card)',
                  border: '1px solid rgba(var(--c-text-rgb), 0.14)',
                  borderRadius: 8,
                  padding: 22,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 14,
                  boxShadow: '0 2px 8px rgba(var(--c-dark-rgb), 0.05)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div
                    style={{
                      width: 56,
                      height: 56,
                      borderRadius: 10,
                      backgroundColor: 'rgba(var(--c-text-rgb), 0.04)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    {c.logo}
                  </div>
                  <span
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 6,
                      padding: '3px 10px',
                      borderRadius: 999,
                      fontSize: 11,
                      fontWeight: 600,
                      color: connected ? '#2E7D32' : 'rgba(var(--c-text-rgb), 0.6)',
                      backgroundColor: connected ? 'rgba(46, 125, 50, 0.1)' : 'rgba(var(--c-text-rgb), 0.07)',
                    }}
                  >
                    <span style={{ width: 6, height: 6, borderRadius: '50%', backgroundColor: 'currentColor' }} />
                    {loading ? 'Checking...' : connected ? 'Connected' : 'Not Connected'}
                  </span>
                </div>

                <div>
                  <h2 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: BROWN }}>{c.title}</h2>
                  <p style={{ margin: '6px 0 0', fontSize: 12, lineHeight: 1.45, color: 'rgba(var(--c-text-rgb), 0.7)' }}>
                    {c.subtitle}
                  </p>
                  {connected && info?.connectedEmail && (
                    <p style={{ margin: '8px 0 0', fontSize: 12, fontWeight: 600, color: BROWN }}>
                      {info.connectedEmail}
                    </p>
                  )}
                </div>

                <div style={{ marginTop: 'auto', display: 'flex', gap: 8 }}>
                  {!connected ? (
                    canAdd && (
                      <button
                        type="button"
                        disabled={busy || loading}
                        onClick={() => handleConnect(c.id)}
                        style={{
                          flex: 1,
                          height: 36,
                          borderRadius: 4,
                          border: 0,
                          backgroundColor: 'var(--c-button)',
                          color: 'var(--c-button-ink)',
                          fontSize: 13,
                          fontWeight: 600,
                          cursor: busy ? 'wait' : 'pointer',
                          opacity: busy || loading ? 0.65 : 1,
                        }}
                      >
                        {busy ? 'Connecting...' : 'Connect'}
                      </button>
                    )
                  ) : (
                    <>
                      {(c.id === 'google_drive' ||
                        c.id === 'google_slides' ||
                        c.id === 'google_weather') && (
                        <button
                          type="button"
                          onClick={() => handleOpenPreview(c.id)}
                          style={{
                            flex: 1,
                            height: 36,
                            borderRadius: 4,
                            border: 0,
                            backgroundColor: 'var(--c-button)',
                            color: 'var(--c-button-ink)',
                            fontSize: 13,
                            fontWeight: 600,
                            cursor: 'pointer',
                          }}
                        >
                          {c.id === 'google_weather' ? 'Test Weather' : 'View Files'}
                        </button>
                      )}
                      {canDelete && (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleDisconnect(c.id)}
                          style={{
                            flex:
                              c.id === 'google_drive' ||
                              c.id === 'google_slides' ||
                              c.id === 'google_weather'
                                ? undefined
                                : 1,
                            height: 36,
                            padding: '0 12px',
                            borderRadius: 4,
                            border: '1px solid rgba(198, 40, 40, 0.45)',
                            backgroundColor: 'var(--c-card)',
                            color: '#C62828',
                            fontSize: 12,
                            fontWeight: 600,
                            cursor: 'pointer',
                          }}
                        >
                          Disconnect
                        </button>
                      )}
                    </>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {/* Right-Side Custom APIs Drawer below Navbar */}
      <div
        onClick={() => setCustomOpen(false)}
        style={{
          position: 'fixed',
          top: 68,
          left: 0,
          right: 0,
          bottom: 0,
          zIndex: 45,
          backgroundColor: 'transparent',
          display: 'flex',
          justifyContent: 'flex-end',
          pointerEvents: customOpen ? 'auto' : 'none',
        }}
      >
        <div
          onClick={(e) => e.stopPropagation()}
          style={{
            width: 440,
            maxWidth: '94vw',
            height: '100%',
            backgroundColor: 'var(--c-card)',
            borderLeft: '1px solid rgba(var(--c-text-rgb), 0.16)',
            boxShadow: '-8px 0 28px rgba(var(--c-dark-rgb), 0.14)',
            display: 'flex',
            flexDirection: 'column',
            transform: customOpen ? 'translateX(0)' : 'translateX(100%)',
            transition: 'transform 0.35s cubic-bezier(0.22, 1, 0.36, 1)',
          }}
        >
          <div
            style={{
              padding: '18px 20px',
              borderBottom: '1px solid rgba(var(--c-text-rgb), 0.12)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: BROWN }}>Custom APIs</h3>
            <button
              type="button"
              aria-label="Close drawer"
              onClick={() => setCustomOpen(false)}
              style={{
                border: 0,
                background: 'transparent',
                color: BROWN,
                fontSize: 20,
                lineHeight: 1,
                cursor: 'pointer',
                opacity: 0.7,
              }}
            >
              ×
            </button>
          </div>

          <div style={{ flex: 1, padding: 20, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 18 }}>
            {canAdd && (
              <form
                onSubmit={handleAddCustomApi}
                style={{
                  padding: 14,
                  borderRadius: 6,
                  backgroundColor: 'rgba(var(--c-text-rgb), 0.03)',
                  border: '1px solid rgba(var(--c-text-rgb), 0.12)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 10,
                }}
              >
                <span style={{ fontSize: 13, fontWeight: 700, color: BROWN }}>Add Custom API</span>
                <input
                  type="text"
                  placeholder="API Name (e.g. Agri Market Prices)"
                  value={apiName}
                  onChange={(e) => setApiName(e.target.value)}
                  style={{
                    height: 36,
                    padding: '0 10px',
                    borderRadius: 4,
                    border: '1px solid rgba(var(--c-text-rgb), 0.25)',
                    fontSize: 13,
                    color: BROWN,
                    backgroundColor: 'var(--c-card)',
                    outline: 'none',
                  }}
                />
                <div style={{ display: 'flex', gap: 8 }}>
                  <div ref={methodRef} style={{ position: 'relative' }}>
                    <button
                      type="button"
                      aria-haspopup="listbox"
                      aria-expanded={methodOpen}
                      onClick={() => {
                        setMethodOpen((o) => !o)
                        setAuthTypeOpen(false)
                      }}
                      style={{
                        height: 36,
                        minWidth: 78,
                        padding: '0 8px',
                        borderRadius: 4,
                        border: '1px solid rgba(var(--c-text-rgb), 0.25)',
                        backgroundColor: 'var(--c-card)',
                        fontSize: 12,
                        fontWeight: 600,
                        color: BROWN,
                        cursor: 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 6,
                      }}
                    >
                      <span>{apiMethod}</span>
                      <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" style={{ width: 15, height: 15, opacity: 0.65 }}>
                        <path d="M7 10l5 5 5-5H7Z" />
                      </svg>
                    </button>
                    {methodOpen && (
                      <div
                        role="listbox"
                        style={{
                          position: 'absolute',
                          top: 40,
                          left: 0,
                          zIndex: 60,
                          width: 96,
                          padding: 5,
                          backgroundColor: 'var(--c-card)',
                          borderRadius: 6,
                          border: '1px solid rgba(var(--c-text-rgb), 0.14)',
                          boxShadow: '0 10px 25px rgba(0, 0, 0, 0.16)',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: 2,
                        }}
                      >
                        {(['GET', 'POST'] as const).map((m) => {
                          const selected = apiMethod === m
                          return (
                            <button
                              key={m}
                              type="button"
                              role="option"
                              aria-selected={selected}
                              onClick={() => {
                                setApiMethod(m)
                                setMethodOpen(false)
                              }}
                              className="transition-colors hover:bg-[color:var(--c-text)]/[0.06]"
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                width: '100%',
                                padding: '7px 8px',
                                border: 0,
                                borderRadius: 4,
                                cursor: 'pointer',
                                fontSize: 12,
                                fontWeight: selected ? 600 : 500,
                                color: BROWN,
                                backgroundColor: selected ? 'rgba(var(--c-main-rgb), 0.25)' : 'transparent',
                                textAlign: 'left',
                              }}
                            >
                              <span>{m}</span>
                              {selected && (
                                <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" style={{ width: 13, height: 13 }}>
                                  <path d="M9 16.17 4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41L9 16.17Z" />
                                </svg>
                              )}
                            </button>
                          )
                        })}
                      </div>
                    )}
                  </div>
                  <input
                    type="url"
                    placeholder="https://api.example.com/data"
                    value={apiEndpoint}
                    onChange={(e) => setApiEndpoint(e.target.value)}
                    style={{
                      height: 36,
                      flex: 1,
                      padding: '0 10px',
                      borderRadius: 4,
                      border: '1px solid rgba(var(--c-text-rgb), 0.25)',
                      fontSize: 13,
                      color: BROWN,
                      backgroundColor: 'var(--c-card)',
                      outline: 'none',
                    }}
                  />
                </div>

                <div style={{ display: 'flex', gap: 8 }}>
                  <div ref={authTypeRef} style={{ position: 'relative' }}>
                    <button
                      type="button"
                      aria-haspopup="listbox"
                      aria-expanded={authTypeOpen}
                      onClick={() => {
                        setAuthTypeOpen((o) => !o)
                        setMethodOpen(false)
                      }}
                      style={{
                        height: 36,
                        minWidth: 144,
                        padding: '0 10px',
                        borderRadius: 4,
                        border: '1px solid rgba(var(--c-text-rgb), 0.25)',
                        backgroundColor: 'var(--c-card)',
                        fontSize: 12,
                        fontWeight: 500,
                        color: BROWN,
                        cursor: 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 6,
                      }}
                    >
                      <span>
                        {apiAuthType === 'none'
                          ? 'No Auth'
                          : apiAuthType === 'bearer'
                            ? 'Bearer Token'
                            : 'API Key Header'}
                      </span>
                      <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" style={{ width: 15, height: 15, opacity: 0.65 }}>
                        <path d="M7 10l5 5 5-5H7Z" />
                      </svg>
                    </button>
                    {authTypeOpen && (
                      <div
                        role="listbox"
                        style={{
                          position: 'absolute',
                          top: 40,
                          left: 0,
                          zIndex: 60,
                          width: 165,
                          padding: 5,
                          backgroundColor: 'var(--c-card)',
                          borderRadius: 6,
                          border: '1px solid rgba(var(--c-text-rgb), 0.14)',
                          boxShadow: '0 10px 25px rgba(0, 0, 0, 0.16)',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: 2,
                        }}
                      >
                        {(
                          [
                            { value: 'none', label: 'No Auth' },
                            { value: 'bearer', label: 'Bearer Token' },
                            { value: 'api_key', label: 'API Key Header' },
                          ] as const
                        ).map((opt) => {
                          const selected = apiAuthType === opt.value
                          return (
                            <button
                              key={opt.value}
                              type="button"
                              role="option"
                              aria-selected={selected}
                              onClick={() => {
                                setApiAuthType(opt.value)
                                setAuthTypeOpen(false)
                              }}
                              className="transition-colors hover:bg-[color:var(--c-text)]/[0.06]"
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                width: '100%',
                                padding: '7px 10px',
                                border: 0,
                                borderRadius: 4,
                                cursor: 'pointer',
                                fontSize: 12,
                                fontWeight: selected ? 600 : 500,
                                color: BROWN,
                                backgroundColor: selected ? 'rgba(var(--c-main-rgb), 0.25)' : 'transparent',
                                textAlign: 'left',
                              }}
                            >
                              <span>{opt.label}</span>
                              {selected && (
                                <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" style={{ width: 13, height: 13 }}>
                                  <path d="M9 16.17 4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41L9 16.17Z" />
                                </svg>
                              )}
                            </button>
                          )
                        })}
                      </div>
                    )}
                  </div>
                  {apiAuthType === 'api_key' && (
                    <input
                      type="text"
                      placeholder="Header (e.g. x-api-key)"
                      value={apiHeaderName}
                      onChange={(e) => setApiHeaderName(e.target.value)}
                      style={{
                        height: 36,
                        flex: 1,
                        padding: '0 10px',
                        borderRadius: 4,
                        border: '1px solid rgba(var(--c-text-rgb), 0.25)',
                        fontSize: 12,
                        color: BROWN,
                        backgroundColor: 'var(--c-card)',
                        outline: 'none',
                      }}
                    />
                  )}
                </div>

                {apiAuthType !== 'none' && (
                  <input
                    type="password"
                    placeholder="Enter Token / API Key"
                    value={apiKeyVal}
                    onChange={(e) => setApiKeyVal(e.target.value)}
                    style={{
                      height: 36,
                      padding: '0 10px',
                      borderRadius: 4,
                      border: '1px solid rgba(var(--c-text-rgb), 0.25)',
                      fontSize: 13,
                      color: BROWN,
                      backgroundColor: 'var(--c-card)',
                      outline: 'none',
                    }}
                  />
                )}

                <button
                  type="submit"
                  disabled={addingCustom}
                  style={{
                    height: 36,
                    borderRadius: 4,
                    border: 0,
                    backgroundColor: 'var(--c-button)',
                    color: 'var(--c-button-ink)',
                    fontSize: 13,
                    fontWeight: 600,
                    cursor: 'pointer',
                    opacity: addingCustom ? 0.65 : 1,
                  }}
                >
                  {addingCustom ? 'Connecting...' : '+ Add & Connect'}
                </button>
              </form>
            )}

            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <span style={{ fontSize: 12, fontWeight: 700, color: 'rgba(var(--c-text-rgb), 0.7)' }}>
                Connected APIs ({customApis.length})
              </span>
              {customApis.length === 0 ? (
                <EmptyState>No custom APIs connected yet.</EmptyState>
              ) : (
                customApis.map((api) => (
                  <div
                    key={api.id}
                    style={{
                      padding: 12,
                      borderRadius: 6,
                      border: '1px solid rgba(var(--c-text-rgb), 0.14)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 8,
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                      <span style={{ fontSize: 13, fontWeight: 700, color: BROWN }}>{api.name}</span>
                      <span
                        style={{
                          padding: '2px 8px',
                          borderRadius: 4,
                          fontSize: 11,
                          fontWeight: 700,
                          backgroundColor: 'rgba(var(--c-text-rgb), 0.08)',
                          color: BROWN,
                        }}
                      >
                        {api.method}
                      </span>
                    </div>
                    <span
                      title={api.endpoint}
                      style={{
                        display: 'block',
                        fontSize: 11,
                        color: 'rgba(var(--c-text-rgb), 0.6)',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {api.endpoint}
                    </span>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <button
                        type="button"
                        disabled={testingId === api.id}
                        onClick={() => handleTestCustomApi(api.id)}
                        style={{
                          height: 30,
                          padding: '0 12px',
                          borderRadius: 4,
                          border: 0,
                          backgroundColor: 'var(--c-button)',
                          color: 'var(--c-button-ink)',
                          fontSize: 12,
                          fontWeight: 600,
                          cursor: 'pointer',
                        }}
                      >
                        {testingId === api.id ? 'Testing...' : 'Test'}
                      </button>
                      {canDelete && (
                        <button
                          type="button"
                          onClick={() => handleDeleteCustomApi(api.id)}
                          style={{
                            height: 30,
                            padding: '0 10px',
                            borderRadius: 4,
                            border: '1px solid rgba(198, 40, 40, 0.4)',
                            backgroundColor: 'var(--c-card)',
                            color: '#C62828',
                            fontSize: 12,
                            fontWeight: 600,
                            cursor: 'pointer',
                          }}
                        >
                          Remove
                        </button>
                      )}
                      {testResult?.id === api.id && (
                        <button
                          type="button"
                          onClick={() => setTestResult(null)}
                          title="Click to dismiss"
                          style={{
                            marginLeft: 'auto',
                            padding: '3px 8px',
                            borderRadius: 999,
                            border: 'none',
                            backgroundColor:
                              typeof testResult.body === 'object' &&
                              testResult.body !== null &&
                              'error' in testResult.body
                                ? 'rgba(220, 38, 38, 0.12)'
                                : 'rgba(22, 163, 74, 0.12)',
                            color:
                              typeof testResult.body === 'object' &&
                              testResult.body !== null &&
                              'error' in testResult.body
                                ? '#DC2626'
                                : '#16A34A',
                            fontSize: 11,
                            fontWeight: 700,
                            cursor: 'pointer',
                          }}
                        >
                          {typeof testResult.body === 'object' &&
                          testResult.body !== null &&
                          'error' in testResult.body
                            ? `✕ ${String((testResult.body as { error?: unknown }).error || 'Error')}`
                            : '✓ Connected · OK'}
                        </button>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Right-Side Internal Documents Drawer below Navbar */}
      <div
        onClick={() => setDocsOpen(false)}
        style={{
          position: 'fixed',
          top: 68,
          left: 0,
          right: 0,
          bottom: 0,
          zIndex: 45,
          backgroundColor: 'transparent',
          display: 'flex',
          justifyContent: 'flex-end',
          pointerEvents: docsOpen ? 'auto' : 'none',
        }}
      >
        <div
          onClick={(e) => e.stopPropagation()}
          style={{
            width: 440,
            maxWidth: '94vw',
            height: '100%',
            backgroundColor: 'var(--c-card)',
            borderLeft: '1px solid rgba(var(--c-text-rgb), 0.16)',
            boxShadow: '-8px 0 28px rgba(var(--c-dark-rgb), 0.14)',
            display: 'flex',
            flexDirection: 'column',
            transform: docsOpen ? 'translateX(0)' : 'translateX(100%)',
            transition: 'transform 0.35s cubic-bezier(0.22, 1, 0.36, 1)',
          }}
        >
          <div
            style={{
              padding: '18px 20px',
              borderBottom: '1px solid rgba(var(--c-text-rgb), 0.12)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: BROWN }}>Internal Documents</h3>
            <button
              type="button"
              aria-label="Close drawer"
              onClick={() => setDocsOpen(false)}
              style={{
                border: 0,
                background: 'transparent',
                color: BROWN,
                fontSize: 20,
                lineHeight: 1,
                cursor: 'pointer',
                opacity: 0.7,
              }}
            >
              ×
            </button>
          </div>

          <div style={{ flex: 1, padding: 20, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 18 }}>
            {canUploadDoc && (
              <form
                onSubmit={handleUploadDocument}
                style={{
                  padding: 14,
                  borderRadius: 6,
                  backgroundColor: 'rgba(var(--c-text-rgb), 0.03)',
                  border: '1px solid rgba(var(--c-text-rgb), 0.12)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 10,
                }}
              >
                <span style={{ fontSize: 13, fontWeight: 700, color: BROWN }}>Upload Document</span>
                <input
                  type="text"
                  placeholder="Document Title (optional)"
                  value={docTitle}
                  onChange={(e) => setDocTitle(e.target.value)}
                  style={{
                    height: 36,
                    padding: '0 10px',
                    borderRadius: 4,
                    border: '1px solid rgba(var(--c-text-rgb), 0.25)',
                    fontSize: 13,
                    color: BROWN,
                    backgroundColor: 'var(--c-card)',
                    outline: 'none',
                  }}
                />
                <input
                  ref={docFileRef}
                  type="file"
                  accept=".pdf,.doc,.docx,.txt,.csv,.xls,.xlsx,.png,.jpg,.jpeg"
                  onChange={handleFileChange}
                  style={{ display: 'none' }}
                />
                <button
                  type="button"
                  onClick={() => docFileRef.current?.click()}
                  style={{
                    padding: '12px 14px',
                    borderRadius: 6,
                    border: '1.5px dashed rgba(var(--c-text-rgb), 0.35)',
                    backgroundColor: 'var(--c-card)',
                    color: BROWN,
                    fontSize: 12,
                    fontWeight: 600,
                    cursor: 'pointer',
                    textAlign: 'center',
                  }}
                >
                  {pickedFile
                    ? `${pickedFile.name} (${(pickedFile.size / 1024).toFixed(1)} KB)`
                    : 'Click to choose file (PDF, DOCX, TXT, CSV, XLSX, Image)'}
                </button>
                <button
                  type="submit"
                  disabled={uploadingDoc}
                  style={{
                    height: 36,
                    borderRadius: 4,
                    border: 0,
                    backgroundColor: 'var(--c-button)',
                    color: 'var(--c-button-ink)',
                    fontSize: 13,
                    fontWeight: 600,
                    cursor: uploadingDoc ? 'wait' : 'pointer',
                    opacity: uploadingDoc ? 0.65 : 1,
                  }}
                >
                  {uploadingDoc ? 'Uploading...' : '+ Upload Document'}
                </button>
              </form>
            )}

            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <span style={{ fontSize: 12, fontWeight: 700, color: 'rgba(var(--c-text-rgb), 0.7)' }}>
                Uploaded Documents ({documents.length})
              </span>
              {documents.length === 0 ? (
                <EmptyState>No internal documents uploaded yet.</EmptyState>
              ) : (
                documents.map((doc) => (
                  <div
                    key={doc.id}
                    style={{
                      padding: 12,
                      borderRadius: 6,
                      border: '1px solid rgba(var(--c-text-rgb), 0.14)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 6,
                    }}
                  >
                    <span style={{ fontSize: 13, fontWeight: 700, color: BROWN }}>{doc.title}</span>
                    <span style={{ fontSize: 11, color: 'rgba(var(--c-text-rgb), 0.7)' }}>
                      {doc.originalName} • {(doc.size / 1024).toFixed(1)} KB
                    </span>
                    <div style={{ display: 'flex', gap: 8, marginTop: 4 }}>
                      {canDownloadDoc && (
                        <button
                          type="button"
                          onClick={() =>
                            knowledgeSourceApi
                              .downloadDocument(doc.id, doc.originalName)
                              .catch((err) =>
                                toast.error(err instanceof Error ? err.message : 'Download failed')
                              )
                          }
                          style={{
                            height: 30,
                            padding: '0 12px',
                            borderRadius: 4,
                            border: 0,
                            backgroundColor: 'var(--c-button)',
                            color: 'var(--c-button-ink)',
                            fontSize: 12,
                            fontWeight: 600,
                            cursor: 'pointer',
                          }}
                        >
                          Download
                        </button>
                      )}
                      {canDeleteDoc && (
                        <button
                          type="button"
                          onClick={() => handleDeleteDocument(doc.id)}
                          style={{
                            height: 30,
                            padding: '0 10px',
                            borderRadius: 4,
                            border: '1px solid rgba(198, 40, 40, 0.4)',
                            backgroundColor: 'var(--c-card)',
                            color: '#C62828',
                            fontSize: 12,
                            fontWeight: 600,
                            cursor: 'pointer',
                          }}
                        >
                          Delete
                        </button>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Right-Side Preview Drawer below Navbar */}
      <div
        onClick={() => setPreviewProvider(null)}
        style={{
          position: 'fixed',
          top: 68,
          left: 0,
          right: 0,
          bottom: 0,
          zIndex: 45,
          backgroundColor: 'transparent',
          display: 'flex',
          justifyContent: 'flex-end',
          pointerEvents: previewProvider ? 'auto' : 'none',
        }}
      >
        <div
          onClick={(e) => e.stopPropagation()}
          style={{
            width: 420,
            maxWidth: '92vw',
            height: '100%',
            backgroundColor: 'var(--c-card)',
            borderLeft: '1px solid rgba(var(--c-text-rgb), 0.16)',
            boxShadow: '-8px 0 28px rgba(var(--c-dark-rgb), 0.14)',
            display: 'flex',
            flexDirection: 'column',
            transform: previewProvider ? 'translateX(0)' : 'translateX(100%)',
            transition: 'transform 0.35s cubic-bezier(0.22, 1, 0.36, 1)',
          }}
        >
          <div
            style={{
              padding: '18px 20px',
              borderBottom: '1px solid rgba(var(--c-text-rgb), 0.12)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: BROWN }}>
              {CONNECTORS.find((c) => c.id === previewProvider)?.title || 'Preview'}
            </h3>
            <button
              type="button"
              aria-label="Close drawer"
              onClick={() => setPreviewProvider(null)}
              style={{
                border: 0,
                background: 'transparent',
                color: BROWN,
                fontSize: 20,
                lineHeight: 1,
                cursor: 'pointer',
                opacity: 0.7,
              }}
            >
              ×
            </button>
          </div>

          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', padding: 20, overflowY: 'auto' }}>
            {previewLoading ? (
              <EmptyState>Loading...</EmptyState>
            ) : previewProvider === 'google_weather' ? (
              weatherData ? (
                <pre
                  style={{
                    margin: 0,
                    padding: 12,
                    borderRadius: 6,
                    backgroundColor: 'rgba(var(--c-text-rgb), 0.04)',
                    fontSize: 12,
                    color: BROWN,
                    overflowX: 'auto',
                  }}
                >
                  {JSON.stringify(weatherData, null, 2)}
                </pre>
              ) : (
                <EmptyState>No weather data.</EmptyState>
              )
            ) : files.length === 0 ? (
              <EmptyState>No files found.</EmptyState>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {files.map((f) => (
                  <a
                    key={f.id}
                    href={f.webViewLink || '#'}
                    target="_blank"
                    rel="noreferrer"
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 3,
                      padding: '10px 12px',
                      borderRadius: 6,
                      border: '1px solid rgba(var(--c-text-rgb), 0.12)',
                      textDecoration: 'none',
                      color: BROWN,
                    }}
                  >
                    <span style={{ fontSize: 13, fontWeight: 600 }}>{f.name}</span>
                    <span style={{ fontSize: 11, color: 'rgba(var(--c-text-rgb), 0.6)' }}>{f.mimeType}</span>
                  </a>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {connectSuccessModal && (
        <div
          onClick={() => setConnectSuccessModal(null)}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 9999,
            backgroundColor: 'rgba(var(--c-text-rgb), 0.38)',
            backdropFilter: 'blur(3px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 20,
          }}
        >
          <style>{`
            @keyframes ksPopIn {
              0% { opacity: 0; transform: scale(0.82); }
              70% { opacity: 1; transform: scale(1.03); }
              100% { opacity: 1; transform: scale(1); }
            }
            @keyframes ksCircleDraw {
              0% { stroke-dashoffset: 166; }
              100% { stroke-dashoffset: 0; }
            }
            @keyframes ksCheckDraw {
              0% { stroke-dashoffset: 48; }
              100% { stroke-dashoffset: 0; }
            }
            @keyframes ksPulseRing {
              0% { transform: scale(0.92); opacity: 0.55; }
              100% { transform: scale(1.45); opacity: 0; }
            }
          `}</style>
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              backgroundColor: 'var(--c-card)',
              borderRadius: 16,
              padding: '34px 38px',
              maxWidth: 360,
              width: '100%',
              textAlign: 'center',
              boxShadow: '0 24px 60px rgba(var(--c-dark-rgb), 0.22)',
              animation: 'ksPopIn 0.32s cubic-bezier(0.22, 1, 0.36, 1) forwards',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 14,
            }}
          >
            <div style={{ position: 'relative', width: 76, height: 76, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <span
                style={{
                  position: 'absolute',
                  inset: 0,
                  borderRadius: '50%',
                  backgroundColor: 'rgba(22, 163, 74, 0.22)',
                  animation: 'ksPulseRing 1.1s ease-out infinite',
                }}
              />
              <svg viewBox="0 0 52 52" style={{ width: 72, height: 72, position: 'relative' }} aria-hidden="true">
                <circle cx="26" cy="26" r="24" fill="#DCFCE7" />
                <circle
                  cx="26"
                  cy="26"
                  r="23"
                  fill="none"
                  stroke="#16A34A"
                  strokeWidth="2.8"
                  strokeDasharray="166"
                  strokeDashoffset="166"
                  style={{ animation: 'ksCircleDraw 0.45s cubic-bezier(0.65, 0, 0.45, 1) forwards' }}
                />
                <path
                  fill="none"
                  stroke="#15803D"
                  strokeWidth="3.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M15 27l7 7 15-15"
                  strokeDasharray="48"
                  strokeDashoffset="48"
                  style={{ animation: 'ksCheckDraw 0.32s cubic-bezier(0.65, 0, 0.45, 1) 0.32s forwards' }}
                />
              </svg>
            </div>
            <div>
              <h3 style={{ margin: 0, fontSize: 19, fontWeight: 700, color: BROWN }}>
                {connectSuccessModal.title}
              </h3>
              <p style={{ margin: '6px 0 0', fontSize: 13, lineHeight: 1.45, color: 'rgba(var(--c-text-rgb), 0.7)' }}>
                {connectSuccessModal.subtitle}
              </p>
            </div>
          </div>
        </div>
      )}
    </AppLayout>
  )
}

export default KnowledgeSource

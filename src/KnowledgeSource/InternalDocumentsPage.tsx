import { useCallback, useEffect, useMemo, useState } from 'react'
import AppLayout from '../Layout/AppLayout'
import { getStoredUser, hasPermission } from '../api/authApi'
import {
  knowledgeSourceApi,
  type DocumentFolderItem,
  type InternalDocumentItem,
} from '../api/knowledgeSourceApi'
import { toast } from '../components/Toast'

const NAVY = 'var(--c-dark)'
const BLUE = 'var(--c-main)'
const ICE = 'var(--c-tint-2)'
const BORDER = 'rgba(var(--c-dark-rgb), 0.12)'
const MUTED = 'rgba(var(--c-dark-rgb), 0.62)'

const fileToBase64 = (file: File): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result || ''))
    reader.onerror = () => reject(new Error(`Failed to read ${file.name}`))
    reader.readAsDataURL(file)
  })

const fmtBytes = (bytes: number) => {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

const fmtDate = (iso: string) =>
  new Date(iso).toLocaleDateString(undefined, { day: '2-digit', month: 'short', year: 'numeric' })

type FileTypeTag = 'PDF' | 'DOC' | 'TXT' | 'OTHER'

function getFileTypeTag(doc: InternalDocumentItem): FileTypeTag {
  const name = doc.originalName.toLowerCase()
  if (doc.mimeType === 'application/pdf' || name.endsWith('.pdf')) return 'PDF'
  if (name.endsWith('.doc') || name.endsWith('.docx') || doc.mimeType.includes('word')) return 'DOC'
  if (
    doc.mimeType.startsWith('text/') ||
    ['.txt', '.csv', '.json', '.md', '.log', '.xml', '.yaml', '.yml'].some((ext) => name.endsWith(ext))
  ) {
    return 'TXT'
  }
  return 'OTHER'
}

const TAG_STYLE: Record<FileTypeTag, { bg: string; fg: string }> = {
  PDF: { bg: '#FEE2E2', fg: '#B91C1C' },
  DOC: { bg: '#DBEAFE', fg: '#1D4ED8' },
  TXT: { bg: '#DCFCE7', fg: '#15803D' },
  OTHER: { bg: '#F1F5F9', fg: '#475569' },
}

export default function InternalDocumentsPage() {
  const user = getStoredUser()
  const canUpload = hasPermission(user, 'upload_document', 'add')
  const canDownload = hasPermission(user, 'upload_document', 'download')
  const canDelete = hasPermission(user, 'upload_document', 'delete')
  const [folders, setFolders] = useState<DocumentFolderItem[]>([])
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [docs, setDocs] = useState<InternalDocumentItem[]>([])
  const [loadingFolders, setLoadingFolders] = useState(true)
  const [loadingDocs, setLoadingDocs] = useState(false)

  const [search, setSearch] = useState('')
  const [typeFilter, setTypeFilter] = useState<'ALL' | FileTypeTag>('ALL')

  // Create Folder modal
  const [folderModalOpen, setFolderModalOpen] = useState(false)
  const [folderName, setFolderName] = useState('')
  const [folderDesc, setFolderDesc] = useState('')
  const [creatingFolder, setCreatingFolder] = useState(false)

  // Upload Files modal
  const [uploadModalOpen, setUploadModalOpen] = useState(false)
  const [pickedFiles, setPickedFiles] = useState<File[]>([])
  const [uploading, setUploading] = useState(false)

  const loadFolders = useCallback(async (preferId?: string | null) => {
    setLoadingFolders(true)
    try {
      const list = await knowledgeSourceApi.listFolders()
      setFolders(list)
      setSelectedId((prev) => {
        if (preferId && list.some((f) => f.id === preferId)) return preferId
        if (prev && list.some((f) => f.id === prev)) return prev
        return list[0]?.id ?? null
      })
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to load folders')
    } finally {
      setLoadingFolders(false)
    }
  }, [])

  const loadDocs = useCallback(async (folderId: string | null) => {
    if (!folderId) {
      setDocs([])
      return
    }
    setLoadingDocs(true)
    try {
      const list = await knowledgeSourceApi.listDocuments(folderId)
      setDocs(list)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to load documents')
    } finally {
      setLoadingDocs(false)
    }
  }, [])

  useEffect(() => {
    loadFolders()
  }, [loadFolders])

  useEffect(() => {
    loadDocs(selectedId)
  }, [selectedId, loadDocs])

  const selectedFolder = useMemo(
    () => folders.find((f) => f.id === selectedId) || null,
    [folders, selectedId],
  )

  const totalFiles = useMemo(
    () => folders.reduce((sum, f) => sum + (f.fileCount || 0), 0),
    [folders],
  )

  const filteredDocs = useMemo(() => {
    const q = search.trim().toLowerCase()
    return docs.filter((d) => {
      if (typeFilter !== 'ALL' && getFileTypeTag(d) !== typeFilter) return false
      if (q && !d.title.toLowerCase().includes(q) && !d.originalName.toLowerCase().includes(q)) return false
      return true
    })
  }, [docs, search, typeFilter])

  const handleCreateFolder = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!folderName.trim()) return
    setCreatingFolder(true)
    try {
      const created = await knowledgeSourceApi.createFolder({
        name: folderName.trim(),
        description: folderDesc.trim(),
      })
      toast.success(`Folder "${created.name}" created`)
      setFolderName('')
      setFolderDesc('')
      setFolderModalOpen(false)
      await loadFolders(created.id)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to create folder')
    } finally {
      setCreatingFolder(false)
    }
  }

  const handleDeleteFolder = async (folder: DocumentFolderItem) => {
    if (!window.confirm(`Delete folder "${folder.name}" and all ${folder.fileCount} file(s) inside it?`)) return
    try {
      await knowledgeSourceApi.deleteFolder(folder.id)
      toast.success(`Folder "${folder.name}" deleted`)
      await loadFolders()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to delete folder')
    }
  }

  const handleUploadFiles = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedFolder || pickedFiles.length === 0) return
    setUploading(true)
    try {
      for (const file of pickedFiles) {
        if (file.size > 10 * 1024 * 1024) {
          throw new Error(`${file.name} exceeds the 10 MB limit`)
        }
        const dataBase64 = await fileToBase64(file)
        await knowledgeSourceApi.uploadDocument({
          folderId: selectedFolder.id,
          title: file.name.replace(/\.[^.]+$/, ''),
          fileName: file.name,
          mimeType: file.type || 'application/octet-stream',
          dataBase64,
        })
      }
      toast.success(`${pickedFiles.length} file(s) uploaded to "${selectedFolder.name}"`)
      setPickedFiles([])
      setUploadModalOpen(false)
      await Promise.all([loadFolders(selectedFolder.id), loadDocs(selectedFolder.id)])
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Upload failed')
    } finally {
      setUploading(false)
    }
  }

  const handleDeleteDoc = async (doc: InternalDocumentItem) => {
    try {
      await knowledgeSourceApi.deleteDocument(doc.id)
      toast.success('Document deleted')
      await Promise.all([loadFolders(selectedId), loadDocs(selectedId)])
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to delete document')
    }
  }

  return (
    <AppLayout title="Internal Documents">
      <div style={{ display: 'flex', height: 'calc(100vh - 68px)', minHeight: 0, backgroundColor: '#FFFFFF' }}>
        {/* Left Sidebar: Folders */}
        <aside
          style={{
            width: 280,
            flexShrink: 0,
            backgroundColor: ICE,
            borderRight: `1px solid ${BORDER}`,
            display: 'flex',
            flexDirection: 'column',
            padding: 16,
            gap: 12,
          }}
        >
          <button
            type="button"
            onClick={() => window.location.assign('/knowledge-source')}
            style={{
              alignSelf: 'flex-start',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '6px 10px',
              borderRadius: 6,
              border: `1px solid ${BORDER}`,
              backgroundColor: '#FFFFFF',
              color: NAVY,
              fontSize: 12,
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            ← Knowledge Source
          </button>

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 4 }}>
            <div>
              <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: 0.6, color: MUTED }}>FOLDERS</div>
              <div style={{ fontSize: 12, color: MUTED, marginTop: 2 }}>
                {folders.length} folders · {totalFiles} files
              </div>
            </div>
            {canUpload && (
              <button
                type="button"
                onClick={() => setFolderModalOpen(true)}
                title="Create new folder"
                style={{
                  width: 30,
                  height: 30,
                  borderRadius: 8,
                  border: 'none',
                  backgroundColor: BLUE,
                  color: '#FFFFFF',
                  fontSize: 18,
                  fontWeight: 600,
                  lineHeight: 1,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                +
              </button>
            )}
          </div>

          <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 6 }}>
            {loadingFolders ? (
              <span style={{ fontSize: 13, color: MUTED, padding: '8px 4px' }}>Loading folders...</span>
            ) : folders.length === 0 ? (
              <div style={{ padding: 14, borderRadius: 10, border: `1px dashed ${BORDER}`, backgroundColor: '#FFFFFF', fontSize: 12, color: MUTED, textAlign: 'center' }}>
                No folders yet. Click <strong>+</strong> to create one.
              </div>
            ) : (
              folders.map((folder) => {
                const active = folder.id === selectedId
                return (
                  <div
                    key={folder.id}
                    onClick={() => setSelectedId(folder.id)}
                    style={{
                      padding: '10px 12px',
                      borderRadius: 10,
                      border: `1px solid ${active ? BLUE : 'transparent'}`,
                      backgroundColor: active ? 'var(--c-tint)' : '#FFFFFF',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 8,
                    }}
                  >
                    <div style={{ minWidth: 0, display: 'flex', alignItems: 'center', gap: 10 }}>
                      <span style={{ fontSize: 18, lineHeight: 1 }}>📁</span>
                      <div style={{ minWidth: 0 }}>
                        <div
                          style={{
                            fontSize: 13,
                            fontWeight: active ? 700 : 600,
                            color: NAVY,
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {folder.name}
                        </div>
                        <div style={{ fontSize: 11, color: MUTED, marginTop: 2 }}>
                          {folder.fileCount} {folder.fileCount === 1 ? 'file' : 'files'}
                        </div>
                      </div>
                    </div>
                    {canDelete && (
                      <button
                        type="button"
                        title="Delete folder"
                        onClick={(e) => {
                          e.stopPropagation()
                          handleDeleteFolder(folder)
                        }}
                        style={{
                          border: 'none',
                          background: 'transparent',
                          color: MUTED,
                          cursor: 'pointer',
                          fontSize: 13,
                          padding: '2px 4px',
                        }}
                      >
                        🗑
                      </button>
                    )}
                  </div>
                )
              })
            )}
          </div>
        </aside>

        {/* Right Panel: Selected Folder & Files */}
        <section style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', padding: 24, gap: 18, overflowY: 'auto' }}>
          {!selectedFolder ? (
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 10, textAlign: 'center' }}>
              <span style={{ fontSize: 40 }}>📁</span>
              <h2 style={{ margin: 0, fontSize: 18, fontWeight: 700, color: NAVY }}>Create a Knowledge Folder</h2>
              <p style={{ margin: 0, fontSize: 13, color: MUTED, maxWidth: 380 }}>
                Organize your internal documents into folders. When creating an AI Agent, select a folder to attach all its files as knowledge.
              </p>
              {canUpload && (
                <button
                  type="button"
                  onClick={() => setFolderModalOpen(true)}
                  style={{
                    marginTop: 6,
                    height: 38,
                    padding: '0 18px',
                    borderRadius: 8,
                    border: 'none',
                    backgroundColor: BLUE,
                    color: '#FFFFFF',
                    fontSize: 13,
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  + New Folder
                </button>
              )}
            </div>
          ) : (
            <>
              {/* Folder Header */}
              <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <span style={{ fontSize: 22 }}>📁</span>
                    <h2 style={{ margin: 0, fontSize: 20, fontWeight: 700, color: NAVY }}>{selectedFolder.name}</h2>
                    <span style={{ padding: '2px 8px', borderRadius: 999, fontSize: 11, fontWeight: 700, backgroundColor: 'var(--c-tint)', color: BLUE }}>
                      ACTIVE
                    </span>
                  </div>
                  <div style={{ fontSize: 12, color: MUTED, marginTop: 4 }}>
                    {selectedFolder.description ? `${selectedFolder.description} · ` : ''}
                    Files: <strong style={{ color: NAVY }}>{docs.length} documents</strong>
                  </div>
                </div>
                {canUpload && (
                  <button
                    type="button"
                    onClick={() => setUploadModalOpen(true)}
                    style={{
                      height: 38,
                      padding: '0 16px',
                      borderRadius: 8,
                      border: 'none',
                      backgroundColor: BLUE,
                      color: '#FFFFFF',
                      fontSize: 13,
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    + Upload Files
                  </button>
                )}
              </div>

              {/* Search & Type Filter */}
              <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 10 }}>
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search files..."
                  style={{
                    width: 240,
                    height: 36,
                    padding: '0 12px',
                    borderRadius: 8,
                    border: `1px solid ${BORDER}`,
                    backgroundColor: ICE,
                    color: NAVY,
                    fontSize: 13,
                    outline: 'none',
                  }}
                />
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  {(['ALL', 'PDF', 'DOC', 'TXT', 'OTHER'] as const).map((t) => {
                    const active = typeFilter === t
                    return (
                      <button
                        key={t}
                        type="button"
                        onClick={() => setTypeFilter(t)}
                        style={{
                          height: 32,
                          padding: '0 12px',
                          borderRadius: 8,
                          border: `1px solid ${active ? BLUE : BORDER}`,
                          backgroundColor: active ? 'var(--c-tint)' : '#FFFFFF',
                          color: active ? BLUE : NAVY,
                          fontSize: 12,
                          fontWeight: 600,
                          cursor: 'pointer',
                        }}
                      >
                        {t === 'ALL' ? 'All' : t}
                      </button>
                    )
                  })}
                </div>
              </div>

              {/* Files Table */}
              <div style={{ border: `1px solid ${BORDER}`, borderRadius: 12, overflow: 'hidden', backgroundColor: '#FFFFFF' }}>
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: '1fr 90px 130px 140px',
                    padding: '10px 16px',
                    backgroundColor: ICE,
                    borderBottom: `1px solid ${BORDER}`,
                    fontSize: 11,
                    fontWeight: 700,
                    letterSpacing: 0.5,
                    color: MUTED,
                  }}
                >
                  <span>FILE NAME</span>
                  <span>TYPE</span>
                  <span>UPLOADED</span>
                  <span style={{ textAlign: 'right' }}>ACTIONS</span>
                </div>

                {loadingDocs ? (
                  <div style={{ padding: 28, textAlign: 'center', fontSize: 13, color: MUTED }}>Loading files...</div>
                ) : filteredDocs.length === 0 ? (
                  <div style={{ padding: 36, textAlign: 'center', fontSize: 13, color: MUTED }}>
                    {docs.length === 0 ? 'No files in this folder yet. Click "+ Upload Files" to add documents.' : 'No files match your filter.'}
                  </div>
                ) : (
                  filteredDocs.map((doc) => {
                    const tag = getFileTypeTag(doc)
                    const style = TAG_STYLE[tag]
                    return (
                      <div
                        key={doc.id}
                        style={{
                          display: 'grid',
                          gridTemplateColumns: '1fr 90px 130px 140px',
                          alignItems: 'center',
                          padding: '12px 16px',
                          borderBottom: `1px solid ${BORDER}`,
                          fontSize: 13,
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
                          <span
                            style={{
                              width: 34,
                              height: 34,
                              borderRadius: 8,
                              backgroundColor: style.bg,
                              color: style.fg,
                              fontSize: 10,
                              fontWeight: 800,
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              flexShrink: 0,
                            }}
                          >
                            {tag}
                          </span>
                          <div style={{ minWidth: 0 }}>
                            <div style={{ fontWeight: 600, color: NAVY, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                              {doc.originalName}
                            </div>
                            <div style={{ fontSize: 11, color: MUTED, marginTop: 2 }}>{fmtBytes(doc.size)}</div>
                          </div>
                        </div>

                        <div>
                          <span
                            style={{
                              padding: '3px 8px',
                              borderRadius: 6,
                              backgroundColor: style.bg,
                              color: style.fg,
                              fontSize: 11,
                              fontWeight: 700,
                            }}
                          >
                            {tag}
                          </span>
                        </div>

                        <div style={{ fontSize: 12, color: MUTED }}>{fmtDate(doc.createdAt)}</div>

                        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                          {canDownload && (
                            <button
                              type="button"
                              onClick={() =>
                                knowledgeSourceApi
                                  .downloadDocument(doc.id, doc.originalName)
                                  .catch((err) => toast.error(err instanceof Error ? err.message : 'Download failed'))
                              }
                              style={{
                                padding: '5px 10px',
                                borderRadius: 6,
                                border: `1px solid ${BORDER}`,
                                backgroundColor: '#FFFFFF',
                                color: NAVY,
                                fontSize: 12,
                                fontWeight: 600,
                                cursor: 'pointer',
                              }}
                            >
                              Download
                            </button>
                          )}
                          {canDelete && (
                            <button
                              type="button"
                              onClick={() => handleDeleteDoc(doc)}
                              style={{
                                padding: '5px 10px',
                                borderRadius: 6,
                                border: '1px solid rgba(220,38,38,0.25)',
                                backgroundColor: '#FFFFFF',
                                color: '#DC2626',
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
                    )
                  })
                )}
              </div>
            </>
          )}
        </section>
      </div>

      {/* Create Folder Modal */}
      {folderModalOpen && (
        <div
          onClick={() => setFolderModalOpen(false)}
          style={{ position: 'fixed', inset: 0, zIndex: 60, backgroundColor: 'rgba(var(--c-dark-rgb),0.35)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleCreateFolder}
            style={{ width: '100%', maxWidth: 420, backgroundColor: '#FFFFFF', borderRadius: 12, padding: 20, display: 'flex', flexDirection: 'column', gap: 14, boxShadow: '0 20px 50px rgba(var(--c-dark-rgb),0.2)' }}
          >
            <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: NAVY }}>Create Folder</h3>
            <label style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
              <span style={{ fontSize: 12, fontWeight: 600, color: NAVY }}>Folder Name *</span>
              <input
                autoFocus
                required
                maxLength={100}
                value={folderName}
                onChange={(e) => setFolderName(e.target.value)}
                placeholder="e.g. Acme Technologies"
                style={{ height: 38, padding: '0 10px', borderRadius: 8, border: `1px solid ${BORDER}`, color: NAVY, fontSize: 13, outline: 'none' }}
              />
            </label>
            <label style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
              <span style={{ fontSize: 12, fontWeight: 600, color: NAVY }}>Description (Optional)</span>
              <input
                maxLength={300}
                value={folderDesc}
                onChange={(e) => setFolderDesc(e.target.value)}
                placeholder="e.g. Financial & compliance documents"
                style={{ height: 38, padding: '0 10px', borderRadius: 8, border: `1px solid ${BORDER}`, color: NAVY, fontSize: 13, outline: 'none' }}
              />
            </label>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button type="button" onClick={() => setFolderModalOpen(false)} style={{ height: 36, padding: '0 14px', borderRadius: 8, border: `1px solid ${BORDER}`, backgroundColor: '#FFFFFF', color: NAVY, fontWeight: 600, fontSize: 13, cursor: 'pointer' }}>
                Cancel
              </button>
              <button type="submit" disabled={creatingFolder || !folderName.trim()} style={{ height: 36, padding: '0 16px', borderRadius: 8, border: 'none', backgroundColor: BLUE, color: '#FFFFFF', fontWeight: 600, fontSize: 13, cursor: 'pointer' }}>
                {creatingFolder ? 'Creating...' : 'Create Folder'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Upload Files Modal */}
      {uploadModalOpen && selectedFolder && (
        <div
          onClick={() => setUploadModalOpen(false)}
          style={{ position: 'fixed', inset: 0, zIndex: 60, backgroundColor: 'rgba(var(--c-dark-rgb),0.35)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleUploadFiles}
            style={{ width: '100%', maxWidth: 440, backgroundColor: '#FFFFFF', borderRadius: 12, padding: 20, display: 'flex', flexDirection: 'column', gap: 14, boxShadow: '0 20px 50px rgba(var(--c-dark-rgb),0.2)' }}
          >
            <div>
              <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: NAVY }}>Upload Files</h3>
              <p style={{ margin: '4px 0 0', fontSize: 12, color: MUTED }}>
                Folder: <strong style={{ color: NAVY }}>{selectedFolder.name}</strong> (max 10 MB per file)
              </p>
            </div>
            <input
              type="file"
              multiple
              accept=".pdf,.doc,.docx,.txt,.csv,.json,.md,.log,.xml,.yaml,.yml"
              onChange={(e) => setPickedFiles(Array.from(e.target.files || []))}
              style={{ fontSize: 13, color: NAVY }}
            />
            {pickedFiles.length > 0 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 4, maxHeight: 140, overflowY: 'auto', padding: 8, borderRadius: 8, backgroundColor: ICE }}>
                {pickedFiles.map((f, i) => (
                  <div key={`${f.name}-${i}`} style={{ fontSize: 12, color: NAVY, display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{f.name}</span>
                    <span style={{ color: MUTED, flexShrink: 0, marginLeft: 8 }}>{fmtBytes(f.size)}</span>
                  </div>
                ))}
              </div>
            )}
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button type="button" onClick={() => setUploadModalOpen(false)} style={{ height: 36, padding: '0 14px', borderRadius: 8, border: `1px solid ${BORDER}`, backgroundColor: '#FFFFFF', color: NAVY, fontWeight: 600, fontSize: 13, cursor: 'pointer' }}>
                Cancel
              </button>
              <button type="submit" disabled={uploading || pickedFiles.length === 0} style={{ height: 36, padding: '0 16px', borderRadius: 8, border: 'none', backgroundColor: BLUE, color: '#FFFFFF', fontWeight: 600, fontSize: 13, cursor: 'pointer' }}>
                {uploading ? 'Uploading...' : `Upload (${pickedFiles.length})`}
              </button>
            </div>
          </form>
        </div>
      )}
    </AppLayout>
  )
}

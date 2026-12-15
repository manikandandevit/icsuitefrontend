import { useEffect, useState } from 'react'
import { agentActionApi, type AgentReportItem } from '../../api/agentApi'
import { AgentActionsPanel, AssignWorkModal } from './AgentActionsPanel'
import { C, Icons, AgentAvatar, TypingDots, Waveform, enterToSend, roundBtn, useAutoScroll, type DesignProps } from './chatShared'

const SECTION_COLORS = [
  { color: '#0047FF', bg: '#EEF4FF' },
  { color: '#15803D', bg: 'rgba(22,163,74,0.1)' },
  { color: '#FF6B00', bg: 'rgba(255,107,0,0.1)' },
  { color: '#7C3AED', bg: 'rgba(124,58,237,0.1)' },
  { color: '#DC2626', bg: 'rgba(220,38,38,0.1)' },
  { color: '#0B1F4D', bg: 'rgba(11,31,77,0.08)' },
]

function getReportSections(report: AgentReportItem) {
  if (report.sections && report.sections.length > 0) return report.sections
  const fallback: { heading: string; points: string[] }[] = []
  if (report.keyFindings?.length) fallback.push({ heading: 'Key Findings', points: report.keyFindings })
  if (report.recommendations?.length) fallback.push({ heading: 'Recommendations', points: report.recommendations })
  return fallback
}

function buildReportHtml(report: AgentReportItem, agentName: string) {
  const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  const sections = getReportSections(report)
  const highlightsHtml = report.highlights?.length
    ? `<div class="kpis">${report.highlights
        .map((h) => `<div class="kpi"><div class="kpi-val">${esc(h.value)}</div><div class="kpi-lbl">${esc(h.label)}</div></div>`)
        .join('')}</div>`
    : ''
  const sectionsHtml = sections
    .map((sec, idx) => {
      const theme = SECTION_COLORS[idx % SECTION_COLORS.length]
      const listTag = idx % 2 === 0 ? 'ol' : 'ul'
      return `<h2 style="color:${theme.color}; border-bottom:2px solid ${theme.bg};">${idx + 1}. ${esc(sec.heading)}</h2>
      <${listTag}>${sec.points.map((p) => `<li>${esc(p)}</li>`).join('')}</${listTag}>`
    })
    .join('')
  const sourcesHtml = report.sourcesCited?.length
    ? `<div class="sources"><strong>Sources Cited:</strong> ${report.sourcesCited.map(esc).join(' · ')}</div>`
    : ''
  return `<!doctype html>
<html><head><meta charset="utf-8"><title>${esc(report.title)}</title>
<style>
  body { font-family: Arial, sans-serif; color: #0B1F4D; max-width: 860px; margin: 36px auto; padding: 0 28px; line-height: 1.6; }
  .letterhead { display: flex; justify-content: space-between; align-items: center; border-bottom: 3px solid #0B1F4D; padding-bottom: 14px; margin-bottom: 20px; }
  .brand { font-size: 18px; font-weight: 800; color: #0B1F4D; }
  .brand span { color: #FF6B00; }
  .badge { display: inline-block; padding: 3px 10px; border-radius: 999px; background: #EEF4FF; color: #0047FF; font-size: 11px; font-weight: 700; }
  h1 { margin: 10px 0 4px; font-size: 23px; }
  .meta { color: #64748B; font-size: 12px; margin-bottom: 18px; }
  .kpis { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 12px; margin: 16px 0 20px; }
  .kpi { padding: 12px 14px; border: 1px solid #CBD5E1; border-top: 3px solid #0047FF; border-radius: 8px; background: #F8FAFC; }
  .kpi-val { font-size: 18px; font-weight: 800; color: #0B1F4D; }
  .kpi-lbl { font-size: 11px; color: #64748B; margin-top: 2px; }
  h2 { font-size: 15px; padding-bottom: 6px; margin-top: 22px; }
  ul, ol { padding-left: 20px; }
  li { margin-bottom: 6px; }
  .sources { margin-top: 26px; padding: 10px 14px; background: #F4F7FC; border-radius: 8px; font-size: 12px; color: #475569; }
  .footer { margin-top: 18px; padding-top: 10px; border-top: 1px solid #E2E8F0; font-size: 11px; color: #64748B; display: flex; justify-content: space-between; }
  @media print { body { margin: 16px; } }
</style></head><body>
  <div class="letterhead">
    <div class="brand"><span>i</span>C-Suite · Enterprise Intelligence</div>
    <span class="badge">${esc(report.reportType)} Report</span>
  </div>
  <h1>${esc(report.title)}</h1>
  <div class="meta">Prepared by ${esc(agentName)} · ${new Date(report.generatedAt).toLocaleString()}</div>
  ${highlightsHtml}
  <h2 style="color:#0B1F4D; border-bottom:2px solid #E2E8F0;">Executive Summary</h2>
  <p>${esc(report.executiveSummary)}</p>
  ${sectionsHtml}
  ${sourcesHtml}
  <div class="footer">
    <span>Confidential — Internal Due Diligence & Executive Briefing</span>
    <span>Generated via iC-Suite AI</span>
  </div>
</body></html>`
}

function downloadReportFile(report: AgentReportItem, agentName: string) {
  const html = buildReportHtml(report, agentName)
  const blob = new Blob([html], { type: 'text/html;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `${report.title.replace(/[^a-z0-9-_ ]/gi, '').trim().replace(/\s+/g, '_') || 'Report'}.html`
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 10000)
}

function printReportPdf(report: AgentReportItem, agentName: string) {
  const win = window.open('', '_blank', 'width=920,height=720')
  if (!win) return
  win.document.write(buildReportHtml(report, agentName))
  win.document.close()
  win.focus()
  setTimeout(() => win.print(), 250)
}

type HistoryItemProps = {
  title: string
  active: boolean
  onOpen: () => void
  onRename: (title: string) => void
  onDelete: () => void
}

// One row in the history list, with inline rename and delete
function HistoryItem({ title, active, onOpen, onRename, onDelete }: HistoryItemProps) {
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(title)

  const save = () => {
    setEditing(false)
    if (draft.trim() && draft.trim() !== title) onRename(draft)
    else setDraft(title)
  }

  const iconBtn = { border: 'none', background: 'transparent', color: C.muted, cursor: 'pointer', padding: 2, display: 'flex' } as const

  return (
    <div
      className="ch-hist"
      onClick={() => !editing && onOpen()}
      style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 10px', borderRadius: 8, cursor: 'pointer', fontSize: 13, color: C.brown, fontWeight: active ? 600 : 400, backgroundColor: active ? 'rgba(176,137,104,.2)' : 'transparent' }}
    >
      <span style={{ color: active ? C.orange : C.muted, display: 'flex' }}>{Icons.chat(15)}</span>
      {editing ? (
        <input
          autoFocus
          value={draft}
          maxLength={80}
          onClick={(e) => e.stopPropagation()}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={save}
          onKeyDown={(e) => {
            if (e.key === 'Enter') save()
            if (e.key === 'Escape') {
              setDraft(title)
              setEditing(false)
            }
          }}
          style={{ flex: 1, minWidth: 0, fontSize: 13, padding: '3px 6px', borderRadius: 4, border: `1px solid ${C.orange}`, outline: 'none', color: C.brown }}
        />
      ) : (
        <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{title}</span>
      )}
      {!editing && (
        <>
          <button
            type="button"
            className="ch-del"
            aria-label="Rename chat"
            title="Rename"
            onClick={(e) => {
              e.stopPropagation()
              setDraft(title)
              setEditing(true)
            }}
            style={iconBtn}
          >
            {Icons.edit()}
          </button>
          <button
            type="button"
            className="ch-del"
            aria-label="Delete chat"
            title="Delete"
            onClick={(e) => {
              e.stopPropagation()
              onDelete()
            }}
            style={iconBtn}
          >
            {Icons.trash(14)}
          </button>
        </>
      )}
    </div>
  )
}

// Classic layout: light history panel on the left, centred conversation, rounded input bar
function ChatOption1({ chat, agent, agentName }: DesignProps) {
  const messages = chat.active?.messages ?? []
  const listRef = useAutoScroll(`${chat.active?.id}-${messages.length}-${chat.sending}`)
  const [view, setView] = useState<'chat' | 'actions'>('chat')
  const [pendingActions, setPendingActions] = useState(0)
  const [assignText, setAssignText] = useState<string | null>(null)
  const inActions = view === 'actions'

  useEffect(() => {
    if (!agent?.id) return
    agentActionApi
      .list(agent.id)
      .then((list) => setPendingActions(list.filter((a) => a.status === 'pending').length))
      .catch(() => { })
  }, [agent?.id])

  return (
    <div style={{ display: 'flex', height: '100%', minHeight: 0, backgroundColor: '#FFFFFF' }}>
      {/* History */}
      <aside style={{ width: 270, flexShrink: 0, display: 'flex', flexDirection: 'column', gap: 12, padding: 14, backgroundColor: C.cream, borderRight: `1px solid ${C.border}` }}>
        <button
          type="button"
          onClick={chat.newChat}
          className="ch-btn"
          style={{ height: 40, borderRadius: 8, border: `1px solid ${C.border}`, backgroundColor: '#FFFFFF', color: C.brown, fontWeight: 600, fontSize: 14, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}
        >
          {Icons.plus(16)} New chat
        </button>
        <label style={{ display: 'flex', alignItems: 'center', gap: 8, height: 36, padding: '0 10px', borderRadius: 8, backgroundColor: '#FFFFFF', border: `1px solid ${C.border}`, color: C.muted }}>
          {Icons.search(15)}
          <input className="ch-input" value={chat.search} onChange={(e) => chat.setSearch(e.target.value)} placeholder="Search chats" style={{ flex: 1, minWidth: 0, border: 'none', outline: 'none', fontSize: 13, background: 'transparent', color: C.brown }} />
        </label>
        <div className="ch-scroll" style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 14 }}>
          {chat.groups.length === 0 && !chat.loading && (
            <span style={{ fontSize: 12, color: C.muted, padding: '4px 8px' }}>{chat.search ? 'No chats match your search.' : 'No chats yet.'}</span>
          )}
          {chat.groups.map((g) => (
            <div key={g.label} style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
              <span style={{ fontSize: 11, fontWeight: 700, color: C.muted, padding: '0 8px 4px', textTransform: 'uppercase', letterSpacing: 0.4 }}>{g.label}</span>
              {g.items.map((c) => (
                <HistoryItem
                  key={c.id}
                  title={c.title}
                  active={c.id === chat.active?.id}
                  onOpen={() => chat.openChat(c.id)}
                  onRename={(t) => chat.renameChat(c.id, t)}
                  onDelete={() => chat.deleteChat(c.id)}
                />
              ))}
            </div>
          ))}
        </div>
      </aside>

      {/* Conversation */}
      <section style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
        <header style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '12px 24px', borderBottom: `1px solid ${C.border}` }}>
          <button
            type="button"
            onClick={() => (inActions ? setView('chat') : window.location.assign('/intelligent-hub'))}
            aria-label={inActions ? 'Back to chat' : 'Back to Intelligent Hub'}
            title={inActions ? 'Back to chat' : 'Back to Intelligent Hub'}
            className="ch-btn"
            style={{ ...roundBtn('transparent', C.muted, 32), borderRadius: 8, border: `1px solid ${C.border}` }}
          >
            {Icons.back()}
          </button>
          <AgentAvatar size={30} radius={8} />
          <span style={{ fontWeight: 700, color: C.brown }}>{agentName}</span>
          {inActions ? (
            <span style={{ fontSize: 12, color: C.muted }}>· Actions</span>
          ) : (
            chat.active && <span style={{ fontSize: 12, color: C.muted, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>· {chat.active.title}</span>
          )}
          {!inActions && (
            <button
              type="button"
              onClick={() => setView('actions')}
              className="ch-btn"
              title="Actions"
              style={{ marginLeft: 'auto', height: 34, padding: '0 14px', borderRadius: 8, border: 'none', backgroundColor: C.brown, color: '#FFFFFF', fontWeight: 600, fontSize: 13, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}
            >
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M13 2 3 14h9l-1 8 10-12h-9l1-8z" />
              </svg>
              Action{pendingActions > 0 ? ` (${pendingActions})` : ''}
            </button>
          )}
        </header>

        {inActions ? (
          <AgentActionsPanel
            agentId={agent?.id}
            agentName={agentName}
            onBack={() => setView('chat')}
            onCountChange={setPendingActions}
          />
        ) : (
          <>

            <div ref={listRef} className="ch-scroll" style={{ flex: 1, overflowY: 'auto', padding: '24px 16px' }}>
              <div style={{ maxWidth: 760, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 18 }}>
                {chat.loading && <span style={{ fontSize: 14, color: C.muted, textAlign: 'center' }}>Loading chat...</span>}
                {messages.map((m) =>
                  m.role === 'user' ? (
                    <div key={m.id} className="ch-in" style={{ alignSelf: 'flex-end', maxWidth: '75%', display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 4 }}>
                      <div style={{ padding: '10px 14px', borderRadius: '16px 16px 4px 16px', backgroundColor: C.brown, color: '#FFFFFF', fontSize: 14, lineHeight: 1.55, whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>
                        {m.text}
                      </div>
                      {agent?.id && (
                        <button
                          type="button"
                          onClick={() => setAssignText(m.text)}
                          style={{ border: 'none', background: 'transparent', color: C.muted, fontSize: 11, fontWeight: 600, cursor: 'pointer', padding: '0 4px' }}
                        >
                          Assign work
                        </button>
                      )}
                    </div>
                  ) : (
                    <div key={m.id} className="ch-in" style={{ display: 'flex', gap: 12, alignItems: 'flex-start', maxWidth: '85%' }}>
                      <AgentAvatar size={30} radius={8} />
                      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 6, minWidth: 0 }}>
                        {m.steps && m.steps.length > 0 && (
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 2 }}>
                            {m.steps.map((s, idx) => (
                              <span
                                key={`${m.id}-step-${idx}`}
                                title={s.detail || s.label}
                                style={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: 5,
                                  padding: '3px 9px',
                                  borderRadius: 999,
                                  backgroundColor: '#F4F7FC',
                                  border: `1px solid ${C.border}`,
                                  fontSize: 11,
                                  fontWeight: 600,
                                  color: C.brown,
                                }}
                              >
                                <span>{s.icon}</span>
                                <span>{s.label}</span>
                              </span>
                            ))}
                          </div>
                        )}
                        <div style={{ fontSize: 14, lineHeight: 1.65, color: C.brown, paddingTop: 2, whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>{m.text}</div>
                    {m.report && (
                      <div
                        style={{
                          marginTop: 6,
                          padding: '14px 16px',
                          borderRadius: 12,
                          border: `1px solid ${C.border}`,
                          borderLeft: '4px solid #0047FF',
                          backgroundColor: '#FFFFFF',
                          boxShadow: '0 4px 14px rgba(11, 31, 77, 0.06)',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: 10,
                          width: '100%',
                          maxWidth: 560,
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}>
                          <div>
                            <span style={{ padding: '2px 8px', borderRadius: 999, backgroundColor: '#EEF4FF', color: '#0047FF', fontSize: 10, fontWeight: 700 }}>
                              {m.report.reportType} Report
                            </span>
                            <div style={{ fontSize: 14, fontWeight: 700, color: C.brown, marginTop: 4 }}>{m.report.title}</div>
                          </div>
                          <div style={{ display: 'flex', gap: 6, flexShrink: 0 }}>
                            <button
                              type="button"
                              onClick={() => m.report && printReportPdf(m.report, agentName)}
                              style={{
                                height: 32,
                                padding: '0 10px',
                                borderRadius: 8,
                                border: `1px solid ${C.border}`,
                                backgroundColor: '#FFFFFF',
                                color: C.brown,
                                fontSize: 12,
                                fontWeight: 600,
                                cursor: 'pointer',
                              }}
                            >
                              🖨 Print / PDF
                            </button>
                            <button
                              type="button"
                              onClick={() => m.report && downloadReportFile(m.report, agentName)}
                              style={{
                                height: 32,
                                padding: '0 12px',
                                borderRadius: 8,
                                border: 'none',
                                backgroundColor: '#0047FF',
                                color: '#FFFFFF',
                                fontSize: 12,
                                fontWeight: 600,
                                cursor: 'pointer',
                              }}
                            >
                              ⬇ Download
                            </button>
                          </div>
                        </div>
                        {m.report.highlights && m.report.highlights.length > 0 && (
                          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                            {m.report.highlights.map((h, hIdx) => (
                              <div
                                key={hIdx}
                                style={{
                                  padding: '8px 10px',
                                  borderRadius: 8,
                                  border: `1px solid ${C.border}`,
                                  borderTop: `2.5px solid ${SECTION_COLORS[hIdx % SECTION_COLORS.length].color}`,
                                  backgroundColor: '#F8FAFC',
                                }}
                              >
                                <div style={{ fontSize: 14, fontWeight: 800, color: C.brown }}>{h.value}</div>
                                <div style={{ fontSize: 10.5, color: C.muted, marginTop: 1 }}>{h.label}</div>
                              </div>
                            ))}
                          </div>
                        )}
                        {m.report.executiveSummary && (
                          <div style={{ fontSize: 12.5, color: C.brown, lineHeight: 1.55, padding: '8px 10px', borderRadius: 8, backgroundColor: '#F8FAFC' }}>
                            {m.report.executiveSummary}
                          </div>
                        )}
                        {getReportSections(m.report).map((sec, sIdx) => {
                          const theme = SECTION_COLORS[sIdx % SECTION_COLORS.length]
                          return (
                            <div key={sIdx} style={{ display: 'flex', flexDirection: 'column', gap: 5, paddingTop: 4 }}>
                              <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                                <span
                                  style={{
                                    padding: '2px 9px',
                                    borderRadius: 6,
                                    backgroundColor: theme.bg,
                                    color: theme.color,
                                    fontSize: 12,
                                    fontWeight: 700,
                                  }}
                                >
                                  {sIdx + 1}. {sec.heading}
                                </span>
                              </div>
                              {sIdx % 2 === 0 ? (
                                <ol style={{ margin: '2px 0 0', paddingLeft: 20, fontSize: 12.5, color: C.brown, lineHeight: 1.55, listStyleType: 'decimal' }}>
                                  {sec.points.map((pt, pIdx) => (
                                    <li key={pIdx} style={{ marginBottom: 3 }}>
                                      {pt}
                                    </li>
                                  ))}
                                </ol>
                              ) : (
                                <ul style={{ margin: '2px 0 0', paddingLeft: 20, fontSize: 12.5, color: C.brown, lineHeight: 1.55, listStyleType: 'disc' }}>
                                  {sec.points.map((pt, pIdx) => (
                                    <li key={pIdx} style={{ marginBottom: 3 }}>
                                      {pt}
                                    </li>
                                  ))}
                                </ul>
                              )}
                            </div>
                          )
                        })}
                        <div style={{ marginTop: 4, paddingTop: 8, borderTop: `1px solid ${C.border}`, display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: 6, fontSize: 11, color: C.muted }}>
                          <span>
                            {m.report.sourcesCited?.length
                              ? `Sources: ${m.report.sourcesCited.join(', ')}`
                              : `Prepared by ${agentName}`}
                          </span>
                          <span>Confidential · iC-Suite</span>
                        </div>
                      </div>
                    )}
                        {m.pendingApproval && (
                          <div
                            style={{
                              marginTop: 4,
                              padding: '10px 12px',
                              borderRadius: 10,
                              border: `1px solid ${C.border}`,
                              backgroundColor: '#F4F7FC',
                              display: 'flex',
                              flexDirection: 'column',
                              gap: 8,
                              maxWidth: 460,
                            }}
                          >
                            <div style={{ fontSize: 12, fontWeight: 700, color: C.brown }}>
                              {m.pendingApproval.status === 'pending'
                                ? 'Approval Required'
                                : m.pendingApproval.status === 'approved'
                                  ? '✓ Approved & Executed'
                                  : '✕ Rejected'}
                            </div>
                            <div style={{ fontSize: 12, color: C.muted }}>{m.pendingApproval.summary}</div>
                            {m.pendingApproval.status === 'pending' && (
                              <div style={{ display: 'flex', gap: 8 }}>
                                <button
                                  type="button"
                                  disabled={chat.sending}
                                  onClick={() => chat.resolveApproval(m.id, 'approve')}
                                  style={{
                                    height: 30,
                                    padding: '0 14px',
                                    borderRadius: 6,
                                    border: 'none',
                                    backgroundColor: '#16A34A',
                                    color: '#FFFFFF',
                                    fontSize: 12,
                                    fontWeight: 600,
                                    cursor: chat.sending ? 'not-allowed' : 'pointer',
                                  }}
                                >
                                  Approve
                                </button>
                                <button
                                  type="button"
                                  disabled={chat.sending}
                                  onClick={() => chat.resolveApproval(m.id, 'reject')}
                                  style={{
                                    height: 30,
                                    padding: '0 14px',
                                    borderRadius: 6,
                                    border: '1px solid rgba(220,38,38,0.35)',
                                    backgroundColor: '#FFFFFF',
                                    color: '#DC2626',
                                    fontSize: 12,
                                    fontWeight: 600,
                                    cursor: chat.sending ? 'not-allowed' : 'pointer',
                                  }}
                                >
                                  Reject
                                </button>
                              </div>
                            )}
                          </div>
                        )}
                        {agent?.id && (
                          <button
                            type="button"
                            onClick={() => setAssignText(m.text)}
                            style={{ border: 'none', background: 'transparent', color: C.orange, fontSize: 11, fontWeight: 600, cursor: 'pointer', padding: 0 }}
                          >
                            + Assign work
                          </button>
                        )}
                      </div>
                    </div>
                  ),
                )}
                {chat.sending && (
                  <div className="ch-in" style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                    <AgentAvatar size={30} radius={8} />
                    <TypingDots />
                  </div>
                )}
              </div>
            </div>

            {/* Input */}
            <div style={{ padding: '12px 16px 18px' }}>
              <div style={{ maxWidth: 760, margin: '0 auto', display: 'flex', alignItems: 'flex-end', gap: 8, padding: '8px 8px 8px 14px', borderRadius: 18, border: `1px solid ${chat.listening ? C.orange : C.border}`, boxShadow: '0 6px 20px rgba(62,39,35,.08)', backgroundColor: '#FFFFFF', transition: 'border-color .2s' }}>
                <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
                  {chat.listening && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, paddingTop: 4, color: C.orange, fontSize: 12, fontWeight: 600 }}>
                      <Waveform bars={10} height={14} /> Listening... speak in English
                    </div>
                  )}
                  <textarea
                    className="ch-input"
                    rows={1}
                    value={chat.input}
                    disabled={!chat.active}
                    onChange={(e) => chat.setInput(e.target.value)}
                    onKeyDown={enterToSend(() => chat.send())}
                    placeholder={chat.listening ? 'Start speaking...' : `Message ${agentName}...`}
                    style={{ resize: 'none', border: 'none', outline: 'none', fontSize: 14, lineHeight: '20px', padding: '9px 0', maxHeight: 140, fontFamily: 'inherit', color: C.brown, background: 'transparent' }}
                  />
                </div>
                <button
                  type="button"
                  onClick={chat.toggleMic}
                  disabled={!chat.active}
                  className={`ch-btn${chat.listening ? ' ch-ring' : ''}`}
                  aria-label={chat.listening ? 'Stop voice typing' : 'Voice typing'}
                  title={chat.listening ? 'Stop voice typing' : 'Voice typing'}
                  style={roundBtn(chat.listening ? C.orange : 'rgba(0, 71, 255,.15)', chat.listening ? '#FFFFFF' : C.brown, 38)}
                >
                  {chat.listening ? <span style={{ width: 11, height: 11, borderRadius: 2, backgroundColor: '#FFFFFF' }} /> : Icons.mic()}
                </button>
                <button type="button" onClick={() => chat.send()} disabled={!chat.input.trim() || chat.sending || !chat.active} className="ch-btn" aria-label="Send" style={roundBtn(C.orange, '#FFFFFF', 38)}>
                  {Icons.send()}
                </button>
              </div>
            </div>
            </>
        )}
          </section>
        {agent?.id && (
          <AssignWorkModal
            open={assignText !== null}
            agentId={agent.id}
            chatId={chat.active?.id || null}
            initialText={assignText || ''}
            onClose={() => setAssignText(null)}
            onCreated={() => setPendingActions((c) => c + 1)}
          />
        )}
    </div>
  )
}

export default ChatOption1

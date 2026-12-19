import { useEffect, useState } from 'react'
import { agentActionApi } from '../../api/agentApi'
import { downloadsApi } from '../../api/downloadsApi'
import { downloadReportFile, getReportSections, printReportPdf } from '../../Reports/reportFile'
import { AgentActionsPanel, AssignWorkModal } from './AgentActionsPanel'
import { C, Icons, AgentAvatar, TypingDots, Waveform, enterToSend, roundBtn, useAutoScroll, type DesignProps } from './chatShared'
import EmptyState from '../../components/EmptyState'

const SECTION_COLORS = [
  { color: 'var(--c-main-ink)', bg: 'var(--c-tint)' },
  { color: '#15803D', bg: 'rgba(22,163,74,0.1)' },
  { color: 'var(--c-accent)', bg: 'rgba(var(--c-accent-rgb),0.1)' },
  { color: '#7C3AED', bg: 'rgba(124,58,237,0.1)' },
  { color: '#DC2626', bg: 'rgba(220,38,38,0.1)' },
  { color: 'var(--c-text)', bg: 'rgba(var(--c-text-rgb),0.08)' },
]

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

  // Every downloaded document is also listed on the Reports page
  const saveToReports = (messageId: string) => {
    if (chat.active) void downloadsApi.record({ kind: 'document', chatId: chat.active.id, messageId })
  }

  useEffect(() => {
    if (!agent?.id) return
    agentActionApi
      .list(agent.id)
      .then((list) => setPendingActions(list.filter((a) => a.status === 'pending').length))
      .catch(() => { })
  }, [agent?.id])

  return (
    <div style={{ display: 'flex', height: '100%', minHeight: 0, backgroundColor: 'var(--c-card)' }}>
      {/* History */}
      <aside style={{ width: 270, flexShrink: 0, display: 'flex', flexDirection: 'column', gap: 12, padding: 14, backgroundColor: C.cream, borderRight: `1px solid ${C.border}` }}>
        <button
          type="button"
          onClick={chat.newChat}
          className="ch-btn"
          style={{ height: 40, borderRadius: 8, border: `1px solid ${C.border}`, backgroundColor: 'var(--c-card)', color: C.brown, fontWeight: 600, fontSize: 14, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}
        >
          {Icons.plus(16)} New chat
        </button>
        <label className="c-field" style={{ display: 'flex', alignItems: 'center', gap: 8, height: 36, padding: '0 10px', borderRadius: 8, backgroundColor: 'var(--c-card)', border: `1px solid ${C.border}`, color: C.muted }}>
          {Icons.search(15)}
          <input className="ch-input" value={chat.search} onChange={(e) => chat.setSearch(e.target.value)} placeholder="Search chats" style={{ flex: 1, minWidth: 0, border: 'none', outline: 'none', fontSize: 13, background: 'transparent', color: C.brown }} />
        </label>
        <div className="ch-scroll" style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 14 }}>
          {chat.groups.length === 0 && !chat.loading && (
            <EmptyState>{chat.search ? 'No chats match your search.' : 'No chats yet.'}</EmptyState>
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
              style={{ marginLeft: 'auto', height: 34, padding: '0 14px', borderRadius: 8, border: 'none', backgroundColor: 'var(--c-button)', color: 'var(--c-button-ink)', fontWeight: 600, fontSize: 13, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}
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
                      <div style={{ padding: '10px 14px', borderRadius: '16px 16px 4px 16px', backgroundColor: 'var(--c-dark)', color: '#FFFFFF', fontSize: 14, lineHeight: 1.55, whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>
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
                                  backgroundColor: 'var(--c-tint-2)',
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
                        {m.text && !m.report && (
                          <div style={{ fontSize: 14, lineHeight: 1.65, color: C.brown, paddingTop: 2, whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>{m.text}</div>
                        )}
                    {m.report && (
                      <div
                        style={{
                          marginTop: 6,
                          padding: '14px 16px',
                          borderRadius: 12,
                          border: `1px solid ${C.border}`,
                          borderLeft: '4px solid var(--c-main)',
                          backgroundColor: 'var(--c-card)',
                          boxShadow: '0 4px 14px rgba(var(--c-dark-rgb), 0.06)',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: 10,
                          width: '100%',
                          maxWidth: 560,
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}>
                          <div>
                            <span style={{ padding: '2px 8px', borderRadius: 999, backgroundColor: 'var(--c-tint)', color: 'var(--c-main-ink)', fontSize: 10, fontWeight: 700 }}>
                              {m.report.reportType || 'Document'}
                            </span>
                            <div style={{ fontSize: 14, fontWeight: 700, color: C.brown, marginTop: 4 }}>{m.report.title}</div>
                          </div>
                          <div style={{ display: 'flex', gap: 6, flexShrink: 0 }}>
                            <button
                              type="button"
                              onClick={() => {
                                if (!m.report) return
                                printReportPdf(m.report)
                                saveToReports(m.id)
                              }}
                              style={{
                                height: 32,
                                padding: '0 10px',
                                borderRadius: 8,
                                border: `1px solid ${C.border}`,
                                backgroundColor: 'var(--c-card)',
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
                              onClick={() => {
                                if (!m.report) return
                                downloadReportFile(m.report)
                                saveToReports(m.id)
                              }}
                              style={{
                                height: 32,
                                padding: '0 12px',
                                borderRadius: 8,
                                border: 'none',
                                backgroundColor: 'var(--c-main)',
                                color: 'var(--c-button-ink)',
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
                                  backgroundColor: 'var(--c-tint-2)',
                                }}
                              >
                                <div style={{ fontSize: 14, fontWeight: 800, color: C.brown }}>{h.value}</div>
                                <div style={{ fontSize: 10.5, color: C.muted, marginTop: 1 }}>{h.label}</div>
                              </div>
                            ))}
                          </div>
                        )}
                        {getReportSections(m.report).map((sec, sIdx) => {
                          const theme = SECTION_COLORS[sIdx % SECTION_COLORS.length]
                          const List = sec.numbered ? 'ol' : 'ul'
                          return (
                            <div key={sIdx} style={{ display: 'flex', flexDirection: 'column', gap: 5, paddingTop: 4, fontSize: 12.5, color: C.brown, lineHeight: 1.55 }}>
                              {sec.heading && (
                                <span
                                  style={{
                                    alignSelf: 'flex-start',
                                    padding: '2px 9px',
                                    borderRadius: 6,
                                    backgroundColor: theme.bg,
                                    color: theme.color,
                                    fontSize: 12,
                                    fontWeight: 700,
                                  }}
                                >
                                  {sec.heading}
                                </span>
                              )}
                              {sec.paragraphs?.map((p, pIdx) => (
                                <p key={pIdx} style={{ margin: 0, whiteSpace: 'pre-line' }}>
                                  {p}
                                </p>
                              ))}
                              {sec.points && sec.points.length > 0 && (
                                <List style={{ margin: '2px 0 0', paddingLeft: 20, listStyleType: sec.numbered ? 'decimal' : 'disc' }}>
                                  {sec.points.map((pt, pIdx) => (
                                    <li key={pIdx} style={{ marginBottom: 3 }}>
                                      {pt}
                                    </li>
                                  ))}
                                </List>
                              )}
                              {sec.table && (
                                <div style={{ overflowX: 'auto' }}>
                                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
                                    <thead>
                                      <tr>
                                        {sec.table.columns.map((c, cIdx) => (
                                          <th key={cIdx} style={{ border: `1px solid ${C.border}`, padding: '5px 8px', textAlign: 'left', backgroundColor: C.cream }}>
                                            {c}
                                          </th>
                                        ))}
                                      </tr>
                                    </thead>
                                    <tbody>
                                      {sec.table.rows.map((row, rIdx) => (
                                        <tr key={rIdx}>
                                          {row.map((cell, cIdx) => (
                                            <td key={cIdx} style={{ border: `1px solid ${C.border}`, padding: '5px 8px', verticalAlign: 'top' }}>
                                              {cell}
                                            </td>
                                          ))}
                                        </tr>
                                      ))}
                                    </tbody>
                                  </table>
                                </div>
                              )}
                            </div>
                          )
                        })}
                      </div>
                    )}
                        {m.pendingApproval && (
                          <div
                            style={{
                              marginTop: 4,
                              padding: '10px 12px',
                              borderRadius: 10,
                              border: `1px solid ${C.border}`,
                              backgroundColor: 'var(--c-tint-2)',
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
                                    backgroundColor: 'var(--c-card)',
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
              <div className="c-field" style={{ maxWidth: 760, margin: '0 auto', display: 'flex', alignItems: 'flex-end', gap: 8, padding: '8px 8px 8px 14px', borderRadius: 18, border: `1px solid ${chat.listening ? C.orange : C.border}`, boxShadow: '0 6px 20px rgba(62,39,35,.08)', backgroundColor: 'var(--c-card)', transition: 'border-color .2s' }}>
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
                  style={roundBtn(chat.listening ? C.orange : 'rgba(var(--c-main-rgb),.15)', chat.listening ? '#FFFFFF' : C.brown, 38)}
                >
                  {chat.listening ? <span style={{ width: 11, height: 11, borderRadius: 2, backgroundColor: '#FFFFFF' }} /> : Icons.mic()}
                </button>
                <button type="button" onClick={() => chat.send()} disabled={!chat.input.trim() || chat.sending || !chat.active} className="ch-btn" aria-label="Send" style={roundBtn('var(--c-button-2)', '#FFFFFF', 38)}>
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

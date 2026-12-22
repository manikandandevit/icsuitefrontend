import { useEffect, useMemo, useState, type CSSProperties, type ReactNode } from 'react'
import AppLayout from '../Layout/AppLayout'
import { toast } from '../components/Toast'
import { agentApi, type AgentItem, type AgentUser, type CustomCapability } from '../api/agentApi'
import { Modal } from './AgentModals'
import HelpTip from '../components/HelpTip'
import { SECTION_HELP } from './sourceHelp'
import CapabilityModal from './CapabilityModal'
import ScheduleFields from './ScheduleFields'
import { newSchedule, scheduleText } from './schedule'
import UserAccessPicker from './UserAccessPicker'
import Dropdown from '../components/Dropdown'
import { RISKS, riskTierApi, type RiskTierItem } from '../api/riskTierApi'
import {
  knowledgeSourceApi,
  type CustomApiItem,
  type DocumentFolderItem,
  type GoogleFileItem,
  type KnowledgeStatusMap,
} from '../api/knowledgeSourceApi'
import { apiIcon, connectorIcon, connectorLabel, docIcon } from './sourceMeta'

const BROWN = 'var(--c-text)'
const ORANGE = 'var(--c-accent)'
const MUTED = 'rgba(var(--c-text-rgb), 0.6)'
const BORDER = 'rgba(var(--c-text-rgb), 0.15)'

const STEPS = ['Agent Details', 'Connect Sources', 'Skills', 'Configuration', 'Review & Submit']

const CAPABILITY_OPTIONS = [
  { id: 'retrieve_information', title: 'Retrieve information', desc: 'Search connected knowledge sources' },
  { id: 'analyse_data', title: 'Analyse data', desc: 'Calculate totals, trends and changes' },
  { id: 'identify_risks', title: 'Identify risks', desc: 'Check limits, expiry dates and unusual values' },
  { id: 'execute_tasks', title: 'Execute tasks', desc: 'Assign tasks and send emails' },
  { id: 'recommend_actions', title: 'Recommend actions', desc: 'Suggest next steps and assign them' },
  { id: 'generate_reports', title: 'Generate reports', desc: 'Prepare documents to download' },
  { id: 'forecast_outcomes', title: 'Forecast outcomes', desc: 'Calculate next values from past values' },
  { id: 'automate_workflows', title: 'Automate workflows', desc: 'Check your automation rules and start their actions' },
  { id: 'monitor_alert', title: 'Monitor & alert', desc: 'Email you when something needs attention' },
  { id: 'follow_up_escalate', title: 'Follow-up & escalate', desc: 'Remind before the due date, escalate late tasks' },
] as const

const EXECUTION_MODES = [
  { id: 'on_demand', label: 'On demand — user initiates' },
  { id: 'autonomous', label: 'Autonomous — scheduled or event-driven' },
  { id: 'hybrid', label: 'Hybrid — manual and automated' },
] as const

const AI_PROVIDERS = [
  { id: '', label: 'Global Settings (Default)' },
  { id: 'groq', label: 'Groq' },
  { id: 'openrouter', label: 'OpenRouter' },
  { id: 'openai', label: 'OpenAI' },
] as const

const css = `
.ca-body { margin: 0; padding: 0; border: 0; min-width: 0; }
.ca-body:disabled * { cursor: default !important; }
@keyframes ca-in { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: none; } }
.ca-in { animation: ca-in .35s cubic-bezier(.2,.7,.2,1); }
.ca-input:focus { border-color: ${ORANGE} !important; box-shadow: 0 0 0 3px rgba(var(--c-accent-soft-rgb),.15); }
.ca-row { transition: background-color .15s, border-color .15s; }
.ca-icon { width: 30px; height: 30px; display: flex; align-items: center; justify-content: center; border: 0; border-radius: 6px; background: transparent; cursor: pointer; }
.ca-switch { position: relative; width: 34px; height: 20px; margin-right: 4px; flex-shrink: 0; border: 0; border-radius: 999px; padding: 0; cursor: pointer; background: rgba(var(--c-text-rgb), 0.25); transition: background-color .15s; }
.ca-switch[aria-checked="true"] { background: var(--c-main); }
.ca-switch i { position: absolute; top: 3px; left: 3px; width: 14px; height: 14px; border-radius: 50%; background: #FFFFFF; transition: transform .15s; }
.ca-switch[aria-checked="true"] i { transform: translateX(14px); }
.ca-switch:focus-visible { outline: 2px solid var(--c-main); outline-offset: 2px; }
.ca-icon:hover { background: rgba(var(--c-text-rgb), 0.08); }
.ca-row:hover { background-color: rgba(var(--c-main-rgb), 0.08); }
@media (prefers-reduced-motion: reduce) { .ca-in { animation: none; } }
`

const inputStyle: CSSProperties = {
  width: '100%',
  boxSizing: 'border-box',
  padding: '10px 12px',
  fontSize: 14,
  color: BROWN,
  borderRadius: 6,
  border: `1px solid ${BORDER}`,
  outline: 'none',
  fontFamily: 'inherit',
  backgroundColor: 'var(--c-card)',
}

const goToHub = () => window.location.assign('/intelligent-hub')

// ?id=..&view=1 opens the same screen read-only
const query = new URLSearchParams(window.location.search)
const editId = query.get('id')
const viewOnly = Boolean(editId) && query.get('view') === '1'
const fromApproval = viewOnly && query.get('from') === 'approval'
const goBack = () => (fromApproval ? window.location.assign('/approval-governance') : goToHub())
const pageTitle = viewOnly ? 'View Agent' : editId ? 'Edit Agent' : 'Create Agent'

// ---------- small building blocks ----------

const STEP_INFO = [
  { hint: 'Name, description and instructions', icon: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM4 21a8 8 0 0 1 16 0' },
  { hint: 'Pick the knowledge sources', icon: 'M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1' },
  { hint: 'Operational abilities & mode', icon: 'M13 2 3 14h9l-1 8 10-12h-9l1-8z' },
  { hint: 'Check sources and set status', icon: 'M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0M14 4v4M8 10v4M16 16v4' },
  { hint: 'Confirm and create the agent', icon: 'M9 12l2 2 4-4M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z' },
]

const stepperCss = `
@keyframes st-glow { 0%, 100% { box-shadow: 0 0 0 0 rgba(var(--c-accent-glow-rgb),.55); } 50% { box-shadow: 0 0 0 7px rgba(var(--c-accent-glow-rgb),0); } }
.st-active { animation: st-glow 1.8s ease-out infinite; }
.st-step { transition: transform .2s, opacity .2s; }
.st-step.st-click:hover { transform: translateY(-2px); }
@media (prefers-reduced-motion: reduce) { .st-active { animation: none; } }
`

// Header band in the sidebar colour, with a progress bar and the 4 steps
function Stepper({ current, title, onJump, allowAll = false }: { current: number; title: string; onJump: (i: number) => void; allowAll?: boolean }) {
  const pct = Math.round((current / (STEPS.length - 1)) * 100)
  return (
    <div style={{ position: 'relative', overflow: 'hidden', padding: '22px 28px 24px', backgroundImage: 'linear-gradient(120deg, var(--c-dark) 0%, var(--c-banner-2) 60%, var(--c-dark-2) 100%)', color: '#FFFFFF' }}>
      <style>{stepperCss}</style>
      <span aria-hidden="true" style={{ position: 'absolute', right: -50, top: -70, width: 200, height: 200, borderRadius: '50%', backgroundColor: 'rgba(var(--c-accent-soft-rgb),.15)' }} />

      <div style={{ position: 'relative', display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap' }}>
        <div>
          <h2 style={{ margin: 0, fontSize: 20, fontWeight: 700 }}>{title}</h2>
          <span style={{ fontSize: 13, color: 'rgba(255,255,255,.7)' }}>
            Step {current + 1} of {STEPS.length} · {STEP_INFO[current].hint}
          </span>
        </div>
        <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--c-accent-2)' }}>{pct}% complete</span>
      </div>

      {/* Progress bar */}
      <div style={{ position: 'relative', height: 4, borderRadius: 2, backgroundColor: 'rgba(255,255,255,.15)', margin: '14px 0 20px' }}>
        <div style={{ height: '100%', width: `${pct}%`, borderRadius: 2, backgroundImage: 'linear-gradient(90deg, var(--c-accent), var(--c-accent-2))', transition: 'width .4s cubic-bezier(.2,.7,.2,1)' }} />
      </div>

      <div style={{ position: 'relative', display: 'grid', gridTemplateColumns: `repeat(${STEPS.length}, minmax(0, 1fr))`, gap: 12 }}>
        {STEPS.map((label, i) => {
          const done = i < current
          const active = i === current
          const clickable = allowAll ? !active : done
          return (
            <button
              key={label}
              type="button"
              disabled={!clickable}
              onClick={() => clickable && onJump(i)}
              className={`st-step${clickable ? ' st-click' : ''}`}
              title={clickable ? `Go to ${label}` : undefined}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 12,
                padding: '10px 12px',
                borderRadius: 10,
                textAlign: 'left',
                cursor: clickable ? 'pointer' : 'default',
                color: '#FFFFFF',
                border: `1px solid ${active ? 'rgba(var(--c-accent-glow-rgb),.6)' : 'rgba(255,255,255,.12)'}`,
                backgroundColor: active ? 'rgba(255,255,255,.12)' : 'rgba(255,255,255,.04)',
                opacity: active || done || allowAll ? 1 : 0.6,
              }}
            >
              <span
                className={active ? 'st-active' : undefined}
                style={{
                  width: 38,
                  height: 38,
                  flexShrink: 0,
                  borderRadius: '50%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  transition: 'all .25s',
                  color: active ? 'var(--c-text)' : '#FFFFFF',
                  backgroundColor: active ? 'var(--c-accent-2)' : done ? 'var(--c-accent)' : 'transparent',
                  border: active || done ? 'none' : '1.5px solid rgba(255,255,255,.4)',
                }}
              >
                <svg viewBox="0 0 24 24" width={18} height={18} fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d={done ? 'm5 12 5 5 9-10' : STEP_INFO[i].icon} />
                </svg>
              </span>
              <span style={{ display: 'flex', flexDirection: 'column', minWidth: 0, lineHeight: 1.3 }}>
                <span style={{ fontSize: 11, fontWeight: 600, letterSpacing: 0.4, textTransform: 'uppercase', color: active ? 'var(--c-accent-2)' : 'rgba(255,255,255,.6)' }}>
                  Step {i + 1}
                </span>
                <span style={{ fontSize: 14, fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{label}</span>
              </span>
            </button>
          )
        })}
      </div>
    </div>
  )
}

function Field({ label, required, hint, children }: { label: string; required?: boolean; hint?: string; children: ReactNode }) {
  return (
    <label style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
      <span style={{ fontSize: 13, fontWeight: 600, color: BROWN }}>
        {label} {required && <span style={{ color: '#C62828' }}>*</span>}
      </span>
      {children}
      {hint && <span style={{ fontSize: 12, color: MUTED }}>{hint}</span>}
    </label>
  )
}

function Checkbox({ checked, onChange }: { checked: boolean; onChange: () => void }) {
  return (
    <input
      type="checkbox"
      checked={checked}
      onChange={onChange}
      style={{ width: 17, height: 17, accentColor: BROWN, cursor: 'pointer', flexShrink: 0, margin: 0 }}
    />
  )
}

function IconBox({ children }: { children: ReactNode }) {
  return (
    <span
      style={{
        width: 34,
        height: 34,
        flexShrink: 0,
        borderRadius: 6,
        border: `1px solid ${BORDER}`,
        backgroundColor: 'var(--c-card)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      {children}
    </span>
  )
}

function SourceRow({
  checked,
  onToggle,
  icon,
  title,
  subtitle,
  nested,
}: {
  checked: boolean
  onToggle: () => void
  icon: ReactNode
  title: string
  subtitle?: string
  nested?: boolean
}) {
  return (
    <label
      className="ca-row"
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 12,
        minWidth: 0,
        overflow: 'hidden',
        padding: nested ? '8px 12px' : '12px 14px',
        borderRadius: 6,
        cursor: 'pointer',
        border: `1px solid ${checked ? 'rgba(var(--c-accent-soft-rgb), 0.55)' : BORDER}`,
        backgroundColor: checked ? 'rgba(var(--c-accent-soft-rgb), 0.06)' : 'var(--c-card)',
      }}
    >
      <Checkbox checked={checked} onChange={onToggle} />
      <IconBox>{icon}</IconBox>
      <span style={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}>
        <span style={{ fontSize: 14, fontWeight: 600, color: BROWN, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{title}</span>
        {subtitle && (
          <span style={{ fontSize: 12, color: MUTED, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {subtitle}
          </span>
        )}
      </span>
    </label>
  )
}

function SectionTitle({ children, extra, help }: { children: ReactNode; extra?: ReactNode; help?: keyof typeof SECTION_HELP }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
      <h3 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 6, fontSize: 14, fontWeight: 700, color: BROWN }}>
        {children}
        {help && <HelpTip {...SECTION_HELP[help]} />}
      </h3>
      {extra}
    </div>
  )
}

function Chip({ icon, label, onRemove }: { icon: ReactNode; label: string; onRemove?: () => void }) {
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 8,
        padding: '6px 10px',
        borderRadius: 999,
        fontSize: 13,
        fontWeight: 500,
        color: BROWN,
        backgroundColor: 'rgba(var(--c-main-rgb), 0.12)',
        border: '1px solid rgba(var(--c-main-rgb), 0.35)',
      }}
    >
      {icon}
      {label}
      {onRemove && (
        <button
          type="button"
          onClick={onRemove}
          aria-label={`Remove ${label}`}
          style={{ border: 'none', background: 'transparent', cursor: 'pointer', color: MUTED, padding: 0, fontSize: 16, lineHeight: 1 }}
        >
          ×
        </button>
      )}
    </span>
  )
}

const linkBtn: CSSProperties = { border: 'none', background: 'transparent', color: ORANGE, fontWeight: 600, fontSize: 12, cursor: 'pointer', padding: 0 }

// ---------- page ----------

function CreateAgent() {
  const [step, setStep] = useState(0)
  const [saving, setSaving] = useState(false)
  const [loading, setLoading] = useState(true)
  const [viewed, setViewed] = useState<AgentItem | null>(null)

  // Step 1
  const [name, setName] = useState('')
  const [platform, setPlatform] = useState<'vanden' | 'isafety' | 'agriculture'>('vanden')
  const [description, setDescription] = useState('')
  const [instructions, setInstructions] = useState('')

  // Step 2: what is available
  const [status, setStatus] = useState<KnowledgeStatusMap | null>(null)
  const [folders, setFolders] = useState<DocumentFolderItem[]>([])
  const [customApis, setCustomApis] = useState<CustomApiItem[]>([])

  // Step 2: what is picked
  const [connectors, setConnectors] = useState<string[]>([])
  const [driveFiles, setDriveFiles] = useState<GoogleFileItem[]>([])
  const [driveLoading, setDriveLoading] = useState(false)
  const [driveFileIds, setDriveFileIds] = useState<string[]>([])
  const [useFolders, setUseFolders] = useState(false)
  const [folderIds, setFolderIds] = useState<string[]>([])
  const [useApis, setUseApis] = useState(false)
  const [apiIds, setApiIds] = useState<string[]>([])

  // Step 3: Capabilities
  const [capabilities, setCapabilities] = useState<string[]>(['retrieve_information', 'analyse_data'])
  const [customCapabilities, setCustomCapabilities] = useState<CustomCapability[]>([])
  const [riskTierId, setRiskTierId] = useState('')
  // Active tiers, plus the agent's own tier if it was made inactive later
  const [riskTiers, setRiskTiers] = useState<Pick<RiskTierItem, 'id' | 'level' | 'risk' | 'description'>[]>([])
  // The capability open in the popup: 'new', one to change, or null when it is closed
  const [capabilityForm, setCapabilityForm] = useState<CustomCapability | 'new' | null>(null)
  // The skill waiting for the user to confirm its deletion
  const [skillToDelete, setSkillToDelete] = useState<CustomCapability | null>(null)
  const [purpose, setPurpose] = useState('')
  const [control, setControl] = useState('')
  const [executionMode, setExecutionMode] = useState<'on_demand' | 'autonomous' | 'hybrid'>('hybrid')
  const [requireHumanApproval, setRequireHumanApproval] = useState(true)
  const [schedule, setSchedule] = useState(newSchedule)

  // Step 4: Configuration
  const [aiProvider, setAiProvider] = useState<'' | 'groq' | 'openrouter' | 'openai'>('')
  const [isActive, setIsActive] = useState(true)
  const [allUsers, setAllUsers] = useState<AgentUser[]>([])
  const [allowedUserIds, setAllowedUserIds] = useState<string[]>([])

  useEffect(() => {
    // Viewing shows the agent's own sources and users, so the viewer's lists are not needed
    const sources = viewOnly ? Promise.resolve() : Promise.all([
      knowledgeSourceApi.getStatus(),
      knowledgeSourceApi.listFolders(),
      knowledgeSourceApi.listCustomApis(),
    ]).then(([s, f, a]) => {
      setStatus(s)
      setFolders(f)
      setCustomApis(a)
    })

    // Tiers to pick from. Viewing shows only the agent's own tier.
    if (!viewOnly) {
      riskTierApi
        .options()
        .then((list) => setRiskTiers((own) => [...list, ...own.filter((t) => !list.some((x) => x.id === t.id))]))
        .catch(() => toast.error('Failed to load risk tiers'))
    }

    // Users list for the access picker (not critical: the agent still works without it)
    if (!viewOnly) agentApi.users().then(setAllUsers).catch(() => setAllUsers([]))

    const agent = editId
      ? agentApi.get(editId).then((a) => {
          // Opened from a link: an agent cannot be edited before it is approved
          if (!viewOnly && a.approval?.status !== 'approved') return goToHub()
          if (viewOnly) {
            setViewed(a)
            setAllUsers(a.allowedUsers)
          }
          setName(a.name)
          if (a.platform) setPlatform(a.platform)
          setDescription(a.description)
          setInstructions(a.instructions)
          setPurpose(a.purpose || '')
          setControl(a.control || '')
          setConnectors(a.connectors)
          setDriveFileIds(a.driveFileIds || [])
          const existingFolders = (a.folders || []).map((f) => f.id)
          setFolderIds(existingFolders)
          setUseFolders(existingFolders.length > 0)
          setApiIds(a.customApis.map((c) => c.id))
          setUseApis(a.customApis.length > 0)
          setIsActive(a.isActive)
          setAllowedUserIds(a.allowedUsers.map((u) => u.id))
          if (a.capabilities) setCapabilities(a.capabilities)
          setCustomCapabilities(a.customCapabilities || [])
          if (a.riskTier) {
            const own = a.riskTier
            setRiskTierId(own.id)
            setRiskTiers((list) => (list.some((t) => t.id === own.id) ? list : [...list, { id: own.id, level: own.level, risk: own.risk, description: '' }]))
          }
          if (a.executionMode) setExecutionMode(a.executionMode)
          if (a.schedule) setSchedule({ every: a.schedule.every, time: a.schedule.time, weekday: a.schedule.weekday, timeZone: a.schedule.timeZone })
          if (typeof a.requireHumanApproval === 'boolean') setRequireHumanApproval(a.requireHumanApproval)
          if (a.aiConfig) {
            setAiProvider(a.aiConfig.provider || '')
          }
        })
      : Promise.resolve()

    Promise.all([sources, agent])
      .catch((err) => toast.error(err instanceof Error ? err.message : 'Failed to load data'))
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => {
    if (!connectors.includes('google_drive') || !status?.google_drive?.connected) {
      return
    }
    if (driveFiles.length > 0) return
    setDriveLoading(true)
    knowledgeSourceApi
      .listDriveFiles()
      .then(setDriveFiles)
      .catch((err) => toast.error(err instanceof Error ? err.message : 'Failed to load Google Drive files'))
      .finally(() => setDriveLoading(false))
  }, [connectors, status, driveFiles.length])

  const connectedConnectors = useMemo(
    () => (status ? Object.entries(status).filter(([, v]) => v?.connected) : []),
    [status],
  )

  const toggle = (list: string[], set: (v: string[]) => void, id: string) =>
    set(list.includes(id) ? list.filter((x) => x !== id) : [...list, id])

  const pickedFolders: { id: string; name: string; fileCount?: number }[] = viewed
    ? viewed.folders || []
    : useFolders
      ? folders.filter((f) => folderIds.includes(f.id))
      : []
  const pickedApis: { id: string; name: string }[] = viewed ? viewed.customApis : useApis ? customApis.filter((a) => apiIds.includes(a.id)) : []
  const totalPicked = connectors.length + pickedFolders.length + pickedApis.length

  const validate = (s: number) => {
    if (viewOnly) return ''
    if (s === 0) {
      if (name.trim().length < 2) return 'Agent name must be at least 2 characters'
      if (!instructions.trim()) return 'Please add agent instructions'
    }
    if (s === 1) {
      if (useFolders && pickedFolders.length === 0) return 'Select at least one folder, or untick Document Folders'
      if (useApis && pickedApis.length === 0) return 'Select at least one custom API, or untick Custom APIs'
      if (totalPicked === 0) return 'Select at least one knowledge source'
    }
    if (s === 2) {
      if (capabilities.length === 0) return 'Select at least one skill'
      if (!riskTierId) return 'Select a risk tier for this agent'
      if (executionMode === 'autonomous' && schedule.every === 'off') return 'Select when the autonomous agent runs'
    }
    if (s === 3 && totalPicked === 0) return 'Select at least one knowledge source'
    return ''
  }

  const next = () => {
    const err = validate(step)
    if (err) return toast.error(err)
    setStep((s) => Math.min(s + 1, STEPS.length - 1))
  }

  const submit = async () => {
    for (let s = 0; s < 4; s++) {
      const err = validate(s)
      if (err) {
        setStep(s)
        return toast.error(err)
      }
    }
    setSaving(true)
    const payload = {
      name: name.trim(),
      platform,
      description: description.trim(),
      instructions: instructions.trim(),
      purpose: purpose.trim(),
      control: control.trim(),
      connectors,
      driveFileIds: connectors.includes('google_drive') ? driveFileIds : [],
      folderIds: pickedFolders.map((f) => f.id),
      documentIds: [],
      customApiIds: pickedApis.map((a) => a.id),
      capabilities,
      customCapabilities,
      riskTierId,
      executionMode,
      requireHumanApproval,
      schedule,
      aiConfig: {
        provider: aiProvider,
      },
      isActive,
      allowedUserIds,
    }
    try {
      const saved = editId ? await agentApi.update(editId, payload) : await agentApi.create(payload)
      const waiting = saved.approval?.status === 'pending'
      toast.success(editId ? 'Agent updated' : waiting ? `Agent created. Waiting for ${saved.approval.steps[0].name} to approve` : 'Agent created')
      setTimeout(goToHub, 600)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save agent')
      setSaving(false)
    }
  }

  // ---------- step bodies ----------

  const stepDetails = (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18, maxWidth: 760 }}>
      <Field label="Agent Name" required>
        <input className="ca-input" style={inputStyle} value={name} maxLength={80} onChange={(e) => setName(e.target.value)} placeholder="e.g. Farm Advisor" />
      </Field>
      <Field label="Platform">
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 10 }}>
          {[
            { id: 'vanden' as const, label: 'Vanden AI Platform' },
            { id: 'isafety' as const, label: 'iSafety' },
            { id: 'agriculture' as const, label: 'Agriculture Agent' },
          ].map((p) => {
            const active = platform === p.id
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => setPlatform(p.id)}
                style={{
                  padding: '10px 12px',
                  borderRadius: 6,
                  border: active ? '2px solid var(--c-main)' : `1px solid ${BORDER}`,
                  backgroundColor: active ? 'rgba(var(--c-main-rgb), 0.06)' : 'var(--c-card)',
                  color: BROWN,
                  fontSize: 13,
                  fontWeight: active ? 700 : 600,
                  cursor: 'pointer',
                }}
              >
                {p.label}
              </button>
            )
          })}
        </div>
      </Field>
      <Field label="Agent Description" hint={`${description.length}/300`}>
        <textarea
          className="ca-input"
          style={{ ...inputStyle, minHeight: 80, resize: 'vertical' }}
          value={description}
          maxLength={300}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="A short summary of what this agent does"
        />
      </Field>
      <Field label="Agent Instructions" required hint="Tell the agent how it should answer and what it should focus on.">
        <textarea
          className="ca-input"
          style={{ ...inputStyle, minHeight: 160, resize: 'vertical' }}
          value={instructions}
          maxLength={5000}
          onChange={(e) => setInstructions(e.target.value)}
          placeholder="e.g. Answer questions using the selected documents. Keep answers short and clear."
        />
      </Field>
    </div>
  )

  const emptyNote = (text: string) => (
    <div style={{ padding: '12px 14px', borderRadius: 6, border: `1px dashed ${BORDER}`, fontSize: 13, color: MUTED }}>
      {text}{' '}
      <a href="/knowledge-source" style={{ color: ORANGE, fontWeight: 600 }}>
        Go to Knowledge Source
      </a>
    </div>
  )

  const nestedList = (children: ReactNode) => (
    <div className="ca-in" style={{ marginLeft: 28, paddingLeft: 14, borderLeft: `2px solid rgba(var(--c-accent-soft-rgb), 0.35)`, display: 'flex', flexDirection: 'column', gap: 8 }}>
      {children}
    </div>
  )

  const stepSources = (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <SectionTitle help="connectors">Connectors</SectionTitle>
        {connectedConnectors.length === 0 ? (
          emptyNote('No connectors are connected yet.')
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {connectedConnectors.map(([id, info]) => (
              <SourceRow
                key={id}
                checked={connectors.includes(id)}
                onToggle={() => toggle(connectors, setConnectors, id)}
                icon={connectorIcon(id, 20)}
                title={connectorLabel(id)}
                subtitle={
                  id === 'acra'
                    ? 'Singapore Registry & Financials'
                    : id === 'crif_bizinsights'
                      ? 'ACRA Data & Credit Score API'
                      : id === 'workday'
                        ? 'HR, employees & payroll'
                      : info.connectedEmail && info.connectedEmail !== 'Demo Connected'
                        ? `Connected as ${info.connectedEmail}`
                        : 'Connected'
                }
              />
            ))}
          </div>
        )}
        {connectors.includes('google_drive') &&
          nestedList(
            <>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
                <span style={{ fontSize: 12, fontWeight: 700, color: BROWN }}>
                  Google Drive Files &amp; Folders {driveFileIds.length > 0 ? `(${driveFileIds.length} selected)` : '(All if none selected)'}
                </span>
                {driveFiles.length > 0 && (
                  <button
                    type="button"
                    onClick={() =>
                      setDriveFileIds(
                        driveFileIds.length === driveFiles.length ? [] : driveFiles.map((f) => f.id)
                      )
                    }
                    style={{
                      border: 'none',
                      background: 'transparent',
                      color: 'var(--c-main-ink)',
                      fontSize: 12,
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    {driveFileIds.length === driveFiles.length ? 'Clear All' : 'Select All'}
                  </button>
                )}
              </div>
              {driveLoading ? (
                <span style={{ fontSize: 13, color: MUTED }}>Loading Google Drive files...</span>
              ) : driveFiles.length === 0 ? (
                <span style={{ fontSize: 13, color: MUTED }}>No files found in connected Google Drive.</span>
              ) : (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  {driveFiles.map((f) => (
                    <SourceRow
                      key={f.id}
                      checked={driveFileIds.includes(f.id)}
                      onToggle={() => toggle(driveFileIds, setDriveFileIds, f.id)}
                      icon={connectorIcon('google_drive', 18)}
                      title={f.name}
                      subtitle={
                        f.mimeType === 'application/vnd.google-apps.folder'
                          ? 'Folder'
                          : f.mimeType.split('.').pop() || 'File'
                      }
                    />
                  ))}
                </div>
              )}
            </>
          )}
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <SectionTitle help="folders">Document Folders</SectionTitle>
        {folders.length === 0 ? (
          emptyNote('No folders created yet. Create a folder in Knowledge Source -> Internal Documents.')
        ) : (
          <>
            <SourceRow
              checked={useFolders}
              onToggle={() => setUseFolders((v) => !v)}
              icon={docIcon(20)}
              title="Document Folders"
              subtitle={`${folders.length} folder${folders.length === 1 ? '' : 's'} available (all files inside selected folders become knowledge)`}
            />
            {useFolders &&
              nestedList(
                <>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: MUTED }}>
                    <span>{folderIds.filter((id) => folders.some((f) => f.id === id)).length} selected</span>
                    <button
                      type="button"
                      style={linkBtn}
                      onClick={() => setFolderIds(pickedFolders.length === folders.length ? [] : folders.map((f) => f.id))}
                    >
                      {pickedFolders.length === folders.length ? 'Clear all' : 'Select all'}
                    </button>
                  </div>
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
                    {folders.map((f) => (
                      <SourceRow
                        key={f.id}
                        nested
                        checked={folderIds.includes(f.id)}
                        onToggle={() => toggle(folderIds, setFolderIds, f.id)}
                        icon={docIcon(18)}
                        title={f.name}
                        subtitle={`${f.fileCount} ${f.fileCount === 1 ? 'file' : 'files'}${f.description ? ` · ${f.description}` : ''}`}
                      />
                    ))}
                  </div>
                </>,
              )}
          </>
        )}
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <SectionTitle help="apis">Custom APIs</SectionTitle>
        {customApis.length === 0 ? (
          emptyNote('No custom APIs added yet.')
        ) : (
          <>
            <SourceRow
              checked={useApis}
              onToggle={() => setUseApis((v) => !v)}
              icon={apiIcon(20)}
              title="Custom APIs"
              subtitle={`${customApis.length} API${customApis.length === 1 ? '' : 's'} available`}
            />
            {useApis &&
              nestedList(
                <>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: MUTED }}>
                    <span>{pickedApis.length} selected</span>
                    <button
                      type="button"
                      style={linkBtn}
                      onClick={() => setApiIds(pickedApis.length === customApis.length ? [] : customApis.map((a) => a.id))}
                    >
                      {pickedApis.length === customApis.length ? 'Clear all' : 'Select all'}
                    </button>
                  </div>
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
                    {customApis.map((a) => (
                      <SourceRow
                        key={a.id}
                        nested
                        checked={apiIds.includes(a.id)}
                        onToggle={() => toggle(apiIds, setApiIds, a.id)}
                        icon={apiIcon(18)}
                        title={a.name}
                        subtitle={`${a.method} · Connected API`}
                      />
                    ))}
                  </div>
                </>,
              )}
          </>
        )}
      </div>
    </div>
  )

  const selectedGroups = (removable: boolean) => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {connectors.length > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <span style={{ fontSize: 12, fontWeight: 600, color: MUTED }}>Connectors ({connectors.length})</span>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {connectors.map((id) => (
              <Chip key={id} icon={connectorIcon(id, 16)} label={connectorLabel(id)} onRemove={removable ? () => toggle(connectors, setConnectors, id) : undefined} />
            ))}
          </div>
        </div>
      )}
      {pickedFolders.length > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <span style={{ fontSize: 12, fontWeight: 600, color: MUTED }}>Folders ({pickedFolders.length})</span>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {pickedFolders.map((f) => (
              <Chip key={f.id} icon={docIcon(16)} label={f.fileCount === undefined ? f.name : `${f.name} (${f.fileCount} files)`} onRemove={removable ? () => toggle(folderIds, setFolderIds, f.id) : undefined} />
            ))}
          </div>
        </div>
      )}
      {pickedApis.length > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <span style={{ fontSize: 12, fontWeight: 600, color: MUTED }}>Custom APIs ({pickedApis.length})</span>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {pickedApis.map((a) => (
              <Chip key={a.id} icon={apiIcon(16)} label={a.name} onRemove={removable ? () => toggle(apiIds, setApiIds, a.id) : undefined} />
            ))}
          </div>
        </div>
      )}
      {totalPicked === 0 && <span style={{ fontSize: 13, color: MUTED }}>No knowledge sources selected.{viewOnly ? '' : ' Go back to step 2 to pick some.'}</span>}
    </div>
  )

  const statusToggle = (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16, padding: '14px 16px', borderRadius: 6, border: `1px solid ${BORDER}` }}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
        <span style={{ fontSize: 14, fontWeight: 600, color: BROWN }}>Agent Status</span>
        <span style={{ fontSize: 12, color: MUTED }}>Inactive agents are saved but can't be opened.</span>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={isActive}
        onClick={() => setIsActive((v) => !v)}
        style={{ display: 'inline-flex', alignItems: 'center', gap: 10, border: 'none', background: 'transparent', cursor: 'pointer', padding: 0 }}
      >
        <span style={{ fontSize: 13, fontWeight: 600, color: isActive ? '#2E7D32' : MUTED }}>{isActive ? 'Active' : 'Inactive'}</span>
        <span style={{ position: 'relative', width: 42, height: 24, borderRadius: 999, backgroundColor: isActive ? '#2E7D32' : 'rgba(var(--c-text-rgb),.25)', transition: 'background-color .2s' }}>
          <span style={{ position: 'absolute', top: 3, left: isActive ? 21 : 3, width: 18, height: 18, borderRadius: '50%', backgroundColor: '#FFFFFF', transition: 'left .2s', boxShadow: '0 1px 3px rgba(0,0,0,.3)' }} />
        </span>
      </button>
    </div>
  )

  const needsSchedule = capabilities.includes('automate_workflows') || capabilities.includes('monitor_alert')

  const allCapabilities: { id: string; title: string; desc: string; custom?: CustomCapability }[] = [
    ...CAPABILITY_OPTIONS,
    ...customCapabilities.map((c) => ({ id: c.key, title: c.name, desc: c.description || c.rule, custom: c })),
  ]

  // A new capability is selected right away
  const saveCapability = (saved: CustomCapability) => {
    const isNew = !customCapabilities.some((c) => c.key === saved.key)
    setCustomCapabilities((list) => (isNew ? [...list, saved] : list.map((c) => (c.key === saved.key ? saved : c))))
    if (isNew) setCapabilities((list) => [...list, saved.key])
    setCapabilityForm(null)
  }

  const deleteCapability = (key: string) => {
    setCustomCapabilities((list) => list.filter((c) => c.key !== key))
    setCapabilities((list) => list.filter((id) => id !== key))
    setCapabilityForm(null)
    setSkillToDelete(null)
  }

  const selectedTier = riskTiers.find((t) => t.id === riskTierId)

  const stepCapabilities = (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <SectionTitle
          help="skills"
          extra={
            !viewOnly &&
            customCapabilities.length < 20 && (
              <button
                type="button"
                onClick={() => setCapabilityForm('new')}
                style={{ height: 36, padding: '0 16px', borderRadius: 6, border: 'none', fontSize: 13, fontWeight: 600, cursor: 'pointer', backgroundColor: 'var(--c-button)', color: 'var(--c-button-ink)' }}
              >
                + Create Skill
              </button>
            )
          }
        >
          Agent Skills
        </SectionTitle>
        <span style={{ fontSize: 12, color: MUTED, marginTop: -6 }}>
          Configure the intelligence and operational skills of your AI Agent.
        </span>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {allCapabilities.map((cap) => {
            const active = capabilities.includes(cap.id)
            return (
              <div key={cap.id} style={{ position: 'relative', display: 'flex' }}>
                <button
                  type="button"
                  aria-pressed={active}
                  onClick={() => toggle(capabilities, setCapabilities, cap.id)}
                  className="ca-row"
                  style={{
                    flex: 1,
                    minWidth: 0,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 12,
                    padding: viewOnly ? '12px 14px' : cap.custom ? '12px 120px 12px 14px' : '12px 56px 12px 14px',
                    borderRadius: 8,
                    textAlign: 'left',
                    cursor: 'pointer',
                    border: `1px solid ${active ? 'var(--c-main)' : BORDER}`,
                    backgroundColor: active ? 'rgba(var(--c-main-rgb), 0.06)' : 'var(--c-card)',
                  }}
                >
                  <span style={{ display: 'flex', flexDirection: 'column', gap: 2, minWidth: 0 }}>
                    <span style={{ fontSize: 13, fontWeight: 700, color: BROWN, overflowWrap: 'anywhere' }}>
                      {cap.title}
                      {!active && (
                        <span style={{ marginLeft: 8, padding: '1px 8px', borderRadius: 999, fontSize: 11, fontWeight: 600, color: MUTED, backgroundColor: 'rgba(var(--c-text-rgb), 0.08)', whiteSpace: 'nowrap' }}>Disabled</span>
                      )}
                    </span>
                    <span style={{ fontSize: 12, color: MUTED, overflowWrap: 'anywhere', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{cap.desc}</span>
                  </span>
                </button>
                {!viewOnly && (
                  <span style={{ position: 'absolute', top: '50%', right: 10, transform: 'translateY(-50%)', display: 'flex', alignItems: 'center', gap: 4 }}>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={active}
                      aria-label={`${cap.title} enabled`}
                      title={active ? 'Disable' : 'Enable'}
                      className="ca-switch"
                      onClick={() => toggle(capabilities, setCapabilities, cap.id)}
                    >
                      <i />
                    </button>
                    {cap.custom && (
                      <>
                    <button type="button" className="ca-icon" aria-label={`Edit ${cap.title}`} title="Edit" onClick={() => setCapabilityForm(cap.custom || null)} style={{ color: 'var(--c-main)' }}>
                      <svg viewBox="0 0 24 24" width={15} height={15} fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M12 20h9" />
                        <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" />
                      </svg>
                    </button>
                    <button type="button" className="ca-icon" aria-label={`Delete ${cap.title}`} title="Delete" onClick={() => setSkillToDelete(cap.custom || null)} style={{ color: '#C62828' }}>
                      <svg viewBox="0 0 24 24" width={15} height={15} fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M3 6h18" />
                        <path d="M8 6V4h8v2" />
                        <path d="M19 6l-1 14H6L5 6" />
                        <path d="M10 11v6M14 11v6" />
                      </svg>
                    </button>
                      </>
                    )}
                  </span>
                )}
              </div>
            )
          })}
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <SectionTitle>
          Risk Tier<span style={{ color: '#C62828' }}> *</span>
        </SectionTitle>
        <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
          <Dropdown
            label="Risk tier"
            value={riskTierId}
            options={riskTiers.map((t) => ({ value: t.id, label: t.level, hint: RISKS[t.risk].label }))}
            placeholder={riskTiers.length === 0 && !viewOnly ? 'No active tiers yet' : 'Select risk tier'}
            onChange={setRiskTierId}
            disabled={viewOnly || riskTiers.length === 0}
            style={{ width: 280 }}
          />
        </div>
        {selectedTier?.description ? (
          <div style={{ maxWidth: 720, padding: '10px 14px', borderRadius: 4, borderLeft: `3px solid ${RISKS[selectedTier.risk].color}`, backgroundColor: 'rgba(var(--c-text-rgb), 0.04)', fontSize: 13, lineHeight: 1.6, color: 'rgba(var(--c-text-rgb), 0.8)' }}>
            {selectedTier.description}
          </div>
        ) : (
          <span style={{ fontSize: 12, color: MUTED, lineHeight: 1.5 }}>
            {riskTiers.length === 0 && !viewOnly ? 'Ask an admin to add risk tiers in Teams & Permission → Risk Tiers.' : 'Which risk tier this agent belongs to.'}
          </span>
        )}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 16 }}>
        <Field label="Purpose" hint="Define what this agent is designed to do and support.">
          <textarea
            className="ca-input"
            style={{ ...inputStyle, minHeight: 130, resize: 'vertical', lineHeight: 1.5 }}
            value={purpose}
            maxLength={4000}
            onChange={(e) => setPurpose(e.target.value)}
            placeholder="Enter agent purpose"
          />
        </Field>
        <Field label="Control" hint="Define strict boundaries, rules, and restrictions the agent must enforce.">
          <textarea
            className="ca-input"
            style={{ ...inputStyle, minHeight: 130, resize: 'vertical', lineHeight: 1.5 }}
            value={control}
            maxLength={4000}
            onChange={(e) => setControl(e.target.value)}
            placeholder="Enter agent controls"
          />
        </Field>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <SectionTitle>Agent execution mode</SectionTitle>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {EXECUTION_MODES.map((m) => {
            const active = executionMode === m.id
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => setExecutionMode(m.id)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                  border: 'none',
                  background: 'transparent',
                  padding: '4px 0',
                  cursor: 'pointer',
                  textAlign: 'left',
                }}
              >
                <span
                  style={{
                    width: 18,
                    height: 18,
                    borderRadius: '50%',
                    border: `2px solid ${active ? 'var(--c-main)' : BORDER}`,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  {active && <span style={{ width: 8, height: 8, borderRadius: '50%', backgroundColor: 'var(--c-main)' }} />}
                </span>
                <span style={{ fontSize: 13, fontWeight: active ? 600 : 500, color: BROWN }}>{m.label}</span>
              </button>
            )
          })}
        </div>
      </div>

      {executionMode !== 'on_demand' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <SectionTitle>Run automatically</SectionTitle>
          <ScheduleFields value={schedule} onChange={setSchedule} disabled={viewOnly} />
          <span style={{ fontSize: 12, color: MUTED }}>
            {schedule.every === 'off'
              ? needsSchedule
                ? 'Automate workflows and Monitor & alert only work by themselves when this is on.'
                : 'The agent only works when someone chats with it or clicks Run Agent.'
              : 'Every run uses AI tokens, also when nobody is using the app.'}
          </span>
        </div>
      )}

      <label style={{ display: 'inline-flex', alignItems: 'center', gap: 10, cursor: 'pointer', paddingTop: 4 }}>
        <Checkbox checked={requireHumanApproval} onChange={() => setRequireHumanApproval((v) => !v)} />
        <span style={{ fontSize: 13, fontWeight: 600, color: BROWN }}>Require human approval for sensitive actions</span>
      </label>
    </div>
  )

  const stepConfig = (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20, maxWidth: 760 }}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <SectionTitle>Selected Knowledge Sources</SectionTitle>
        {!viewOnly && <span style={{ fontSize: 12, color: MUTED, marginTop: -6 }}>Only the sources you picked in step 2 are shown. Remove any you don't need.</span>}
        {selectedGroups(!viewOnly)}
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <SectionTitle>AI Provider</SectionTitle>
        <span style={{ fontSize: 12, color: MUTED, marginTop: -6 }}>
          Select which AI provider from Settings this agent should use.
        </span>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 10 }}>
          {AI_PROVIDERS.map((p) => {
            const active = aiProvider === p.id
            return (
              <button
                key={p.id || 'default'}
                type="button"
                onClick={() => setAiProvider(p.id)}
                style={{
                  padding: '10px 12px',
                  borderRadius: 8,
                  border: active ? '2px solid var(--c-main)' : `1px solid ${BORDER}`,
                  backgroundColor: active ? 'rgba(var(--c-main-rgb), 0.06)' : 'var(--c-card)',
                  color: BROWN,
                  fontSize: 13,
                  fontWeight: active ? 700 : 600,
                  textAlign: 'left',
                  cursor: 'pointer',
                }}
              >
                {p.label}
              </button>
            )
          })}
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <SectionTitle>Who can view this agent</SectionTitle>
        <span style={{ fontSize: 12, color: MUTED, marginTop: -6 }}>
          {viewOnly
            ? `Superadmin and ${viewed?.ownerName || 'the creator'} always have access. The other users listed here can see it too.`
            : 'Superadmin always has access, and so do you. Only the users you pick here will see this agent in Intelligent Hub.'}
        </span>
        <UserAccessPicker users={allUsers} selected={allowedUserIds} onChange={setAllowedUserIds} readOnly={viewOnly} />
      </div>
      {statusToggle}
    </div>
  )

  const reviewRow = (label: string, value: ReactNode) => (
    <div style={{ display: 'grid', gridTemplateColumns: '180px 1fr', gap: 16, padding: '12px 0', borderBottom: `1px solid ${BORDER}` }}>
      <span style={{ fontSize: 13, fontWeight: 600, color: MUTED }}>{label}</span>
      <div style={{ fontSize: 14, color: BROWN, whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>{value}</div>
    </div>
  )

  const stepReview = (
    <div style={{ display: 'flex', flexDirection: 'column', maxWidth: 860 }}>
      {reviewRow('Agent Name', name || '-')}
      {reviewRow(
        'Platform',
        platform === 'vanden' ? 'Vanden AI Platform' : platform === 'isafety' ? 'iSafety' : 'Agriculture Agent',
      )}
      {reviewRow('Description', description || '-')}
      {reviewRow('Instructions', instructions || '-')}
      {reviewRow('Knowledge Sources', selectedGroups(false))}
      {reviewRow(
        'Skills',
        capabilities.length > 0
          ? capabilities
              .map((id) => allCapabilities.find((c) => c.id === id)?.title || id)
              .join(', ')
          : '-',
      )}
      {customCapabilities
        .filter((c) => capabilities.includes(c.key))
        .map((c) => (
          <div key={c.key}>{reviewRow(`Purpose: ${c.name}`, c.rule)}</div>
        ))}
      {reviewRow('Risk Tier', selectedTier ? `${selectedTier.level} (${RISKS[selectedTier.risk].label})` : '-')}
      {reviewRow('Purpose', purpose || '-')}
      {reviewRow('Control', control || '-')}
      {reviewRow(
        'Execution Mode',
        `${EXECUTION_MODES.find((m) => m.id === executionMode)?.label || executionMode}${requireHumanApproval ? ' · Human approval required' : ''}`,
      )}
      {reviewRow('Run automatically', executionMode === 'on_demand' ? 'Only when someone runs it' : scheduleText(schedule))}
      {reviewRow(
        'AI Provider',
        aiProvider ? aiProvider.toUpperCase() : 'Global Settings (Default)',
      )}
      {reviewRow('Access', <UserAccessPicker users={allUsers} selected={allowedUserIds} onChange={setAllowedUserIds} readOnly />)}
      {reviewRow(
        'Status',
        <span style={{ fontWeight: 600, color: isActive ? '#2E7D32' : MUTED }}>{isActive ? 'Active' : 'Inactive'}</span>,
      )}
    </div>
  )

  const viewSources = (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {selectedGroups(false)}
      {connectors.includes('google_drive') && (
        <span style={{ fontSize: 13, color: MUTED }}>
          Google Drive: {driveFileIds.length > 0 ? `${driveFileIds.length} chosen file${driveFileIds.length === 1 ? '' : 's'} or folders` : 'all files'}
        </span>
      )}
    </div>
  )

  const bodies = [stepDetails, viewOnly ? viewSources : stepSources, stepCapabilities, stepConfig, stepReview]
  const btn: CSSProperties = { height: 40, padding: '0 20px', borderRadius: 6, fontSize: 14, fontWeight: 600, cursor: 'pointer' }

  return (
    <AppLayout title={pageTitle}>
      <style>{css}</style>
      <div style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 16 }}>
        <button
          type="button"
          onClick={goBack}
          style={{ alignSelf: 'flex-start', display: 'inline-flex', alignItems: 'center', gap: 6, border: 'none', background: 'transparent', color: MUTED, fontSize: 13, fontWeight: 600, cursor: 'pointer', padding: 0 }}
        >
          <svg viewBox="0 0 24 24" width={16} height={16} fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" aria-hidden="true">
            <path d="M15 18l-6-6 6-6" />
          </svg>
          {fromApproval ? 'Back to Approval & Governance' : 'Back to Intelligent Hub'}
        </button>

        <div style={{ borderRadius: 12, border: `1px solid ${BORDER}`, backgroundColor: 'var(--c-card)', overflow: 'hidden', boxShadow: '0 10px 30px rgba(var(--c-dark-rgb), 0.08)' }}>
          <Stepper current={step} title={pageTitle} onJump={setStep} allowAll={Boolean(editId)} />

          <div style={{ padding: '24px 28px', minHeight: 320 }}>
            <h3 style={{ margin: '0 0 18px', fontSize: 17, fontWeight: 700, color: BROWN, display: 'flex', alignItems: 'center', gap: 10 }}><span style={{ width: 4, height: 18, borderRadius: 2, backgroundColor: ORANGE }} />{STEPS[step]}</h3>
            {loading ? (
              <span style={{ fontSize: 14, color: MUTED }}>Loading...</span>
            ) : (
              // Disabled: every field and button of the step is locked while viewing
              <fieldset key={step} className="ca-in ca-body" disabled={viewOnly}>
                {bodies[step]}
              </fieldset>
            )}
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, padding: '16px 28px', borderTop: `1px solid ${BORDER}`, backgroundColor: 'rgba(var(--c-main-rgb), 0.05)' }}>
            <button
              type="button"
              onClick={() => (step === 0 ? goBack() : setStep((s) => s - 1))}
              style={{ ...btn, border: `1px solid ${BORDER}`, backgroundColor: 'var(--c-card)', color: BROWN }}
            >
              {step === 0 ? (viewOnly ? 'Close' : 'Cancel') : 'Back'}
            </button>
            {step < STEPS.length - 1 ? (
              <button type="button" onClick={next} disabled={loading} style={{ ...btn, border: 'none', backgroundColor: 'var(--c-button)', color: 'var(--c-button-ink)' }}>
                Next
              </button>
            ) : viewOnly ? (
              <button type="button" onClick={goBack} style={{ ...btn, border: 'none', backgroundColor: 'var(--c-button)', color: 'var(--c-button-ink)' }}>
                Close
              </button>
            ) : (
              <button
                type="button"
                onClick={submit}
                disabled={saving}
                style={{ ...btn, border: 'none', backgroundColor: 'var(--c-button-2)', color: 'var(--c-button-ink)', opacity: saving ? 0.7 : 1 }}
              >
                {saving ? 'Saving...' : editId ? 'Save Changes' : 'Create Agent'}
              </button>
            )}
          </div>
        </div>
      </div>
      {skillToDelete && (
        <Modal
          title="Delete skill"
          onClose={() => setSkillToDelete(null)}
          width={420}
          footer={
            <>
              <button type="button" onClick={() => setSkillToDelete(null)} style={{ ...btn, height: 38, border: `1px solid ${BORDER}`, backgroundColor: 'var(--c-card)', color: BROWN }}>
                Cancel
              </button>
              <button type="button" onClick={() => deleteCapability(skillToDelete.key)} style={{ ...btn, height: 38, border: 'none', backgroundColor: '#C62828', color: '#FFFFFF' }}>
                Delete
              </button>
            </>
          }
        >
          <p style={{ margin: 0, fontSize: 14, lineHeight: 1.6, color: BROWN }}>
            Delete the skill <strong>{skillToDelete.name}</strong>? It is removed from this agent when you save the agent.
          </p>
        </Modal>
      )}
      {capabilityForm && (
        <CapabilityModal
          capability={capabilityForm === 'new' ? null : capabilityForm}
          usedNames={allCapabilities.filter((c) => capabilityForm === 'new' || c.id !== capabilityForm.key).map((c) => c.title.toLowerCase())}
          onSave={saveCapability}
          onDelete={deleteCapability}
          onClose={() => setCapabilityForm(null)}
        />
      )}
    </AppLayout>
  )
}

export default CreateAgent

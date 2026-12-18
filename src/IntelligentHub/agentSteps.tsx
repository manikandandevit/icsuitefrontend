import type { ReactNode } from 'react'
import { CustomApiIcon, GoogleDriveIcon, InternalDocsIcon } from '../KnowledgeSource/brandIcons'

// Robot icon for the final "agent" tile
export const AgentIcon = ({ size }: { size: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" strokeWidth={1.8} strokeLinecap="round" aria-hidden="true">
    <path stroke="var(--c-accent)" d="M12 3v3" />
    <circle cx="12" cy="3" r="1" fill="var(--c-accent)" stroke="none" />
    <rect x="4" y="6" width="16" height="13" rx="4" stroke="var(--c-dark-2)" />
    <circle className="ih-eye" cx="9" cy="12" r="1.6" fill="var(--c-dark)" stroke="none" />
    <circle className="ih-eye" cx="15" cy="12" r="1.6" fill="var(--c-dark)" stroke="none" />
    <path stroke="var(--c-dark-2)" d="M9.5 16h5" />
  </svg>
)

export type AgentSource = { label: string; icon: (size: number) => ReactNode }

// What an agent is built from: the sources added on the Knowledge Source page
export const agentSources: AgentSource[] = [
  { label: 'Connectors', icon: (s) => <GoogleDriveIcon size={s} /> },
  { label: 'Internal Docs', icon: (s) => <InternalDocsIcon size={s} /> },
  { label: 'Custom APIs', icon: (s) => <CustomApiIcon size={s} /> },
]

// Tiles in the banner: the three sources, then the agent they make
export const agentSteps: AgentSource[] = [
  ...agentSources,
  { label: 'Your Agent', icon: (s) => <AgentIcon size={s} /> },
]

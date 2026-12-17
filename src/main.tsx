import { StrictMode, type ComponentType } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import Home from './Home/Home.tsx'
import Profile from './Profile/Profile.tsx'
import AccountSecurity from './AccountSecurity/AccountSecurity.tsx'
import TeamPermission from './TeamPermission/TeamPermission.tsx'
import AuditLog from './AuditLog/AuditLog.tsx'
import KnowledgeSource from './KnowledgeSource/KnowledgeSource.tsx'
import InternalDocumentsPage from './KnowledgeSource/InternalDocumentsPage.tsx'
import IntelligentHub from './IntelligentHub/IntelligentHub.tsx'
import CreateAgent from './IntelligentHub/CreateAgent.tsx'
import AgentChat from './IntelligentHub/chat/AgentChat.tsx'
import CommandCenter from './CommandCenter/CommandCenter.tsx'
import Settings from './Settings/Settings.tsx'
import Reports from './Reports/Reports.tsx'
import { getAccessToken, getStoredUser, hasPermission } from './api/authApi.ts'
import { ToastContainer } from './components/Toast.tsx'

// Simple path-based routing with auth + profile-completion guard
const protectedRoutes: Record<string, ComponentType> = {
  '/homepage': Home,
  '/profile': Profile,
  '/account-security': AccountSecurity,
  '/team-permission': TeamPermission,
  '/audit-log': AuditLog,
  '/knowledge-source': KnowledgeSource,
  '/knowledge-source/documents': InternalDocumentsPage,
  '/intelligent-hub': IntelligentHub,
  '/intelligent-hub/create': CreateAgent,
  '/intelligent-hub/chat': AgentChat,
  '/command-center': CommandCenter,
  '/settings': Settings,
  '/reports': Reports,
}

const path = window.location.pathname
const hasToken = Boolean(getAccessToken())
const storedUser = getStoredUser()
const needsProfileCompletion = Boolean(hasToken && storedUser && !storedUser.isProfileCompleted)

let Page: ComponentType = App
if (path in protectedRoutes) {
  if (!hasToken) {
    window.history.replaceState(null, '', '/')
    Page = App
  } else if (needsProfileCompletion && path !== '/profile') {
    window.history.replaceState(null, '', '/profile')
    Page = Profile
  } else if (path === '/team-permission' && !hasPermission(storedUser, 'teams_permission', 'view')) {
    window.history.replaceState(null, '', '/homepage')
    Page = Home
  } else if (path === '/audit-log' && !hasPermission(storedUser, 'audit_log', 'view')) {
    window.history.replaceState(null, '', '/homepage')
    Page = Home
  } else if (path === '/knowledge-source' && !hasPermission(storedUser, 'knowledge_source', 'view')) {
    window.history.replaceState(null, '', '/homepage')
    Page = Home
  } else if (path === '/knowledge-source/documents' && !hasPermission(storedUser, 'knowledge_source', 'view')) {
    window.history.replaceState(null, '', '/homepage')
    Page = Home
  } else if (path === '/intelligent-hub' && !hasPermission(storedUser, 'intelligent_hub', 'view')) {
    window.history.replaceState(null, '', '/homepage')
    Page = Home
  } else if (path === '/command-center' && !hasPermission(storedUser, 'command_center', 'view')) {
    window.history.replaceState(null, '', '/homepage')
    Page = Home
  } else {
    Page = protectedRoutes[path]
  }
} else if (hasToken && path === '/') {
  const canCommandCenter = hasPermission(storedUser, 'command_center', 'view')
  const target = needsProfileCompletion ? '/profile' : canCommandCenter ? '/command-center' : '/homepage'
  window.history.replaceState(null, '', target)
  Page = needsProfileCompletion ? Profile : canCommandCenter ? CommandCenter : Home
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ToastContainer />
    <Page />
  </StrictMode>,
)

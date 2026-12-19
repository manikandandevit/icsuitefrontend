import { useState, type ReactNode } from 'react'
import Navbar from '../Navbar/Navbar'
import Sidebar from '../Sidebar/Sidebar'

type Props = {
  title?: string
  children?: ReactNode
}

// Shared page frame: navbar on top, sidebar on the left, page content in the white area
function AppLayout({ title, children }: Props) {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)

  return (
    <main className="flex h-screen w-full flex-col bg-[color:var(--c-navbar)]">
      <Navbar
        title={title}
        sidebarCollapsed={sidebarCollapsed}
        onToggleSidebar={() => setSidebarCollapsed((c) => !c)}
      />
      <div className="flex min-h-0 flex-1">
        <Sidebar collapsed={sidebarCollapsed} />
        {/* Small rounded corner where the navbar and sidebar meet */}
        <section className="flex-1 rounded-tl-[4px] bg-[color:var(--c-body)]" style={{ overflowY: 'auto' }}>
          {children}
        </section>
      </div>
    </main>
  )
}

export default AppLayout

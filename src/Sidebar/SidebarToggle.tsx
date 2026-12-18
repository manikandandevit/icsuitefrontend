import { useState } from 'react'

type Props = {
  collapsed: boolean
  onToggle: () => void
}

// Neumorphism shadows, tuned for the brown (var(--c-dark)) background
const raised =
  '4px 4px 8px rgba(0, 0, 0, 0.45), -3px -3px 7px rgba(255, 255, 255, 0.10)'
const pressed =
  'inset 3px 3px 6px rgba(var(--c-dark-rgb), 0.30), inset -3px -3px 6px rgba(255, 255, 255, 0.90)'

// Round white neumorphic button that collapses / expands the sidebar
function SidebarToggle({ collapsed, onToggle }: Props) {
  const [isPressed, setIsPressed] = useState(false)

  return (
    <button
      type="button"
      onClick={onToggle}
      onMouseDown={() => setIsPressed(true)}
      onMouseUp={() => setIsPressed(false)}
      onMouseLeave={() => setIsPressed(false)}
      aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
      className="flex h-[22px] w-[22px] cursor-pointer items-center justify-center rounded-full border-0 outline-none transition-shadow duration-150"
      style={{
        backgroundColor: '#FFFFFF',
        backgroundImage: isPressed
          ? 'linear-gradient(145deg, #ECE6E3, #FFFFFF)'
          : 'linear-gradient(145deg, #FFFFFF, #ECE6E3)',
        boxShadow: isPressed ? pressed : raised,
      }}
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="var(--c-dark)"
        strokeWidth={2.5}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        className={`h-[14px] w-[14px] transition-transform duration-200 ${collapsed ? 'rotate-180' : ''}`}
      >
        <path d="M15 18l-6-6 6-6" />
      </svg>
    </button>
  )
}

export default SidebarToggle

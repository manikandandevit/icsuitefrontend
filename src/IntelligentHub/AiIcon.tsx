// AI chip icon used for agents: a processor chip with "AI" in the middle
export const aiIconCss = `
@keyframes ai-pulse { 0%, 100% { opacity: 1; } 50% { opacity: .55; } }
.ai-core { animation: ai-pulse 2.4s ease-in-out infinite; }
@media (prefers-reduced-motion: reduce) { .ai-core { animation: none; } }
`

function AiIcon({ size = 24, color = '#FFFFFF', accent = 'var(--c-accent-2)' }: { size?: number; color?: string; accent?: string }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" aria-hidden="true">
      <style>{aiIconCss}</style>
      {/* pins */}
      <path stroke={color} strokeWidth={1.6} strokeLinecap="round" d="M9 2.5v2.5M15 2.5v2.5M9 19v2.5M15 19v2.5M2.5 9H5M2.5 15H5M19 9h2.5M19 15h2.5" />
      {/* chip body */}
      <rect x="5" y="5" width="14" height="14" rx="3.2" stroke={color} strokeWidth={1.7} />
      <text
        className="ai-core"
        x="12"
        y="15.1"
        textAnchor="middle"
        fontSize="7.6"
        fontWeight="800"
        fontFamily="system-ui, -apple-system, Segoe UI, sans-serif"
        fill={accent}
      >
        AI
      </text>
    </svg>
  )
}

export default AiIcon

import { RISKS, type RiskLevel } from '../api/riskTierApi'

// Coloured label with the risk
function RiskBadge({ risk }: { risk: RiskLevel }) {
  const { label, color } = RISKS[risk]
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '3px 8px', borderRadius: 4, fontSize: 12, fontWeight: 600, color, backgroundColor: `${color}1A`, border: `1px solid ${color}55`, whiteSpace: 'nowrap' }}>
      <span style={{ width: 7, height: 7, borderRadius: '50%', backgroundColor: color }} />
      {label}
    </span>
  )
}

export default RiskBadge

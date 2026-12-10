import AppLayout from '../Layout/AppLayout'
import TwoFactorCard from './TwoFactorCard'
import PasswordResetCard from './PasswordResetCard'

function AccountSecurity() {
  return (
    <AppLayout title="Account Security">
      <div
        style={{
          padding: 32,
          display: 'flex',
          flexDirection: 'column',
          gap: 20,
          width: '100%',
          boxSizing: 'border-box',
        }}
      >
        {/* Two cards side by side; they stack on narrow screens */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))',
            gap: 20,
            alignItems: 'start',
          }}
        >
          <TwoFactorCard />
          <PasswordResetCard />
        </div>
      </div>
    </AppLayout>
  )
}

export default AccountSecurity

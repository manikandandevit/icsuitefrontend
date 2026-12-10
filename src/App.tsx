import { useState, type FormEvent } from 'react'
import LeftDesign from './left/LeftDesign'
import { authApi } from './api/authApi'
import { toast } from './components/Toast'

type CardMode = 'login' | '2fa' | 'forgot-email' | 'forgot-reset'

function App() {
  const [mode, setMode] = useState<CardMode>('login')
  const [identifier, setIdentifier] = useState('')
  const [password, setPassword] = useState('')
  const [twoFactorToken, setTwoFactorToken] = useState<string | null>(null)
  const [otpCode, setOtpCode] = useState('')
  const [forgotEmail, setForgotEmail] = useState('')
  const [resetOtp, setResetOtp] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [unlocked, setUnlocked] = useState({ email: false, password: false })
  const [loading, setLoading] = useState(false)

  // Block copy, cut, paste and drag-drop in the inputs
  const block = (e: React.SyntheticEvent) => e.preventDefault()
  const noClipboard = { onCopy: block, onCut: block, onPaste: block, onDrop: block }

  const backToLogin = (successMsg = '') => {
    setMode('login')
    setTwoFactorToken(null)
    setOtpCode('')
    setResetOtp('')
    setNewPassword('')
    if (successMsg) toast.success(successMsg)
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (!identifier.trim() || !password) {
      toast.error('Email/Username and password are required')
      return
    }
    setLoading(true)
    try {
      const res = await authApi.login(identifier.trim(), password)
      if ('requiresTwoFactor' in res && res.requiresTwoFactor) {
        setTwoFactorToken(res.twoFactorToken)
        setOtpCode('')
        setMode('2fa')
        toast.info('Enter the 6-digit code from your authenticator app')
        return
      }
      window.location.href = res.user.isProfileCompleted ? '/command-center' : '/profile'
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Login failed')
    } finally {
      setLoading(false)
    }
  }

  const handleVerify2FA = async (e: FormEvent) => {
    e.preventDefault()
    if (!twoFactorToken || otpCode.length !== 6) {
      toast.error('Enter the 6-digit authenticator code')
      return
    }
    setLoading(true)
    try {
      const res = await authApi.verifyTwoFactorLogin(twoFactorToken, otpCode)
      window.location.href = res.user.isProfileCompleted ? '/command-center' : '/profile'
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Verification failed')
    } finally {
      setLoading(false)
    }
  }

  const handleSendResetOtp = async (e: FormEvent) => {
    e.preventDefault()
    if (!forgotEmail.trim()) {
      toast.error('Email is required')
      return
    }
    setLoading(true)
    try {
      await authApi.forgotPassword(forgotEmail.trim())
      setResetOtp('')
      setNewPassword('')
      setMode('forgot-reset')
      toast.success('6-digit OTP has been sent to your email.')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to send OTP')
    } finally {
      setLoading(false)
    }
  }

  const handleResetPassword = async (e: FormEvent) => {
    e.preventDefault()
    if (resetOtp.length !== 6 || newPassword.length < 8) {
      toast.error('Enter the 6-digit OTP and a password of at least 8 characters')
      return
    }
    setLoading(true)
    try {
      await authApi.resetPassword(forgotEmail.trim(), resetOtp, newPassword)
      backToLogin('Password reset successful. Please login.')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to reset password')
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="flex h-screen w-full">
      <div className="w-1/2 bg-[#EEF4FF]">
        <LeftDesign />
      </div>
      <div className="flex w-1/2 items-center justify-center bg-[#0B1F4D]">
        <div className="relative h-[430px] w-[480px] rounded-xl bg-white px-8 pt-[88px] pb-6 text-[#0B1F4D] shadow-2xl">
          <img
            src="/Product%20Logo.png"
            alt="CSuite"
            className="pointer-events-none absolute left-[60px] top-5 w-[190px] select-none"
          />

          {mode === '2fa' && twoFactorToken ? (
            <form className="mx-auto flex w-[360px] flex-col" autoComplete="off" onSubmit={handleVerify2FA}>
              <h2 className="mb-1 text-base font-semibold text-[#0B1F4D]">Two-Factor Authentication</h2>
              <p className="mb-5 text-xs text-[#0B1F4D]/80">
                Enter the 6-digit code from your authenticator app to finish logging in.
              </p>

              <label htmlFor="otp" className="mb-1.5 text-sm">
                Authenticator Code
              </label>
              <div className="relative">
                <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-[#0B1F4D]/60">
                  <path d="M12 1.5 3.75 4.88v6.07c0 5.1 3.52 9.86 8.25 11.05 4.73-1.19 8.25-5.95 8.25-11.05V4.88L12 1.5Zm-1.2 14.7-3.6-3.6 1.4-1.4 2.2 2.2 5-5 1.4 1.4-6.4 6.4Z" />
                </svg>
                <input
                  id="otp"
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  placeholder="000000"
                  value={otpCode}
                  onChange={(e) => {
                    setOtpCode(e.target.value.replace(/\D/g, ''))
                  }}
                  autoFocus
                  className="h-12 w-full rounded-lg border border-slate-200 bg-[#F8FAFC] pl-10 pr-3 text-lg tracking-[0.35em] text-[#0B1F4D] shadow-xs outline-none transition-all placeholder:text-slate-400 hover:border-[#0047FF]/40 focus:border-[#0047FF] focus:bg-white focus:ring-4 focus:ring-[#0047FF]/12"
                />
              </div>

              <div className="mt-3 flex items-center justify-end">
                <button
                  type="button"
                  onClick={() => backToLogin()}
                  className="shrink-0 cursor-pointer border-0 bg-transparent p-0 text-sm text-[#0B1F4D] underline"
                >
                  Back to login
                </button>
              </div>

              <button
                type="submit"
                disabled={loading || otpCode.length !== 6}
                className="mt-5 h-12 cursor-pointer rounded-lg bg-[#0047FF] font-semibold text-white shadow-md shadow-[#0047FF]/25 transition-all hover:bg-[#0039CC] disabled:opacity-60"
              >
                {loading ? 'Verifying...' : 'Verify & Login'}
              </button>

              <p className="absolute inset-x-0 bottom-3 flex items-center justify-center gap-1.5 text-xs text-[#0B1F4D]/70">
                <span className="flex h-[28px] w-[28px] shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#0B1F4D]">
                  <img src="/Tabbar%20logo.png" alt="" aria-hidden="true" className="h-[38px] w-[38px] max-w-none object-cover" />
                </span>
                Your data is protected with end-to-end security
              </p>
            </form>
          ) : mode === 'forgot-email' ? (
            <form className="mx-auto flex w-[360px] flex-col" autoComplete="off" onSubmit={handleSendResetOtp}>
              <h2 className="mb-1 text-base font-semibold text-[#0B1F4D]">Forgot Password</h2>
              <p className="mb-5 text-xs text-[#0B1F4D]/80">
                Enter your registered email to receive a 6-digit OTP.
              </p>

              <label htmlFor="forgot-email" className="mb-1.5 text-sm">
                Email
              </label>
              <div className="relative">
                <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-[#0B1F4D]/60">
                  <path d="M1.5 8.67v8.58a3 3 0 0 0 3 3h15a3 3 0 0 0 3-3V8.67l-8.928 5.493a3 3 0 0 1-3.144 0L1.5 8.67Z" />
                  <path d="M22.5 6.908V6.75a3 3 0 0 0-3-3h-15a3 3 0 0 0-3 3v.158l9.714 5.978a1.5 1.5 0 0 0 1.572 0L22.5 6.908Z" />
                </svg>
                <input
                  id="forgot-email"
                  type="email"
                  value={forgotEmail}
                  onChange={(e) => {
                    setForgotEmail(e.target.value)
                  }}
                  autoFocus
                  className="h-12 w-full rounded-lg border border-slate-200 bg-[#F8FAFC] pl-10 pr-3 text-[#0B1F4D] shadow-xs outline-none transition-all placeholder:text-slate-400 hover:border-[#0047FF]/40 focus:border-[#0047FF] focus:bg-white focus:ring-4 focus:ring-[#0047FF]/12"
                />
              </div>

              <div className="mt-3 flex items-center justify-end">
                <button
                  type="button"
                  onClick={() => backToLogin()}
                  className="shrink-0 cursor-pointer border-0 bg-transparent p-0 text-sm text-[#0B1F4D] underline"
                >
                  Back to login
                </button>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="mt-5 h-12 cursor-pointer rounded-lg bg-[#0047FF] font-semibold text-white shadow-md shadow-[#0047FF]/25 transition-all hover:bg-[#0039CC] disabled:opacity-60"
              >
                {loading ? 'Sending OTP...' : 'Send OTP'}
              </button>

              <p className="absolute inset-x-0 bottom-3 flex items-center justify-center gap-1.5 text-xs text-[#0B1F4D]/70">
                <span className="flex h-[28px] w-[28px] shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#0B1F4D]">
                  <img src="/Tabbar%20logo.png" alt="" aria-hidden="true" className="h-[38px] w-[38px] max-w-none object-cover" />
                </span>
                Your data is protected with end-to-end security
              </p>
            </form>
          ) : mode === 'forgot-reset' ? (
            <form className="mx-auto flex w-[360px] flex-col" autoComplete="off" onSubmit={handleResetPassword}>
              <label htmlFor="reset-otp" className="mb-1.5 text-sm">
                6-Digit OTP
              </label>
              <input
                id="reset-otp"
                type="text"
                inputMode="numeric"
                maxLength={6}
                placeholder="000000"
                value={resetOtp}
                onChange={(e) => {
                  setResetOtp(e.target.value.replace(/\D/g, ''))
                }}
                autoFocus
                className="h-12 w-full rounded-lg border border-slate-200 bg-[#F8FAFC] px-3 text-lg tracking-[0.35em] text-[#0B1F4D] shadow-xs outline-none transition-all placeholder:text-slate-400 hover:border-[#0047FF]/40 focus:border-[#0047FF] focus:bg-white focus:ring-4 focus:ring-[#0047FF]/12"
              />

              <label htmlFor="reset-new-pw" className="mt-4 mb-1.5 text-sm">
                New Password (min 8 chars)
              </label>
              <div className="relative">
                <input
                  id="reset-new-pw"
                  type={showPassword ? 'text' : 'password'}
                  value={newPassword}
                  onChange={(e) => {
                    setNewPassword(e.target.value)
                  }}
                  className="h-12 w-full rounded-lg border border-slate-200 bg-[#F8FAFC] pl-3 pr-16 text-[#0B1F4D] shadow-xs outline-none transition-all placeholder:text-slate-400 hover:border-[#0047FF]/40 focus:border-[#0047FF] focus:bg-white focus:ring-4 focus:ring-[#0047FF]/12"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer text-[10px] font-normal text-[#0B1F4D]/70"
                >
                  {showPassword ? 'Hide' : 'Show'}
                </button>
              </div>

              <div className="mt-3 flex items-center justify-end">
                <button
                  type="button"
                  onClick={() => backToLogin()}
                  className="shrink-0 cursor-pointer border-0 bg-transparent p-0 text-sm text-[#0B1F4D] underline"
                >
                  Back to login
                </button>
              </div>

              <button
                type="submit"
                disabled={loading || resetOtp.length !== 6 || newPassword.length < 8}
                className="mt-4 h-12 cursor-pointer rounded-lg bg-[#0047FF] font-semibold text-white shadow-md shadow-[#0047FF]/25 transition-all hover:bg-[#0039CC] disabled:opacity-60"
              >
                {loading ? 'Resetting...' : 'Reset Password'}
              </button>

              <p className="absolute inset-x-0 bottom-3 flex items-center justify-center gap-1.5 text-xs text-[#0B1F4D]/70">
                <span className="flex h-[28px] w-[28px] shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#0B1F4D]">
                  <img src="/Tabbar%20logo.png" alt="" aria-hidden="true" className="h-[38px] w-[38px] max-w-none object-cover" />
                </span>
                Your data is protected with end-to-end security
              </p>
            </form>
          ) : (
          <form className="mx-auto flex w-[360px] flex-col" autoComplete="off" onSubmit={handleSubmit}>
            <label htmlFor="email" className="mb-1.5 text-sm">
              Email or Username
            </label>
            <div className="relative">
              <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-[#0B1F4D]/60">
                <path d="M1.5 8.67v8.58a3 3 0 0 0 3 3h15a3 3 0 0 0 3-3V8.67l-8.928 5.493a3 3 0 0 1-3.144 0L1.5 8.67Z" />
                <path d="M22.5 6.908V6.75a3 3 0 0 0-3-3h-15a3 3 0 0 0-3 3v.158l9.714 5.978a1.5 1.5 0 0 0 1.572 0L22.5 6.908Z" />
              </svg>
              <input
                id="email"
                type="text"
                name="csuite-login-id"
                value={identifier}
                onChange={(e) => {
                  setIdentifier(e.target.value)
                }}
                autoComplete="off"
                readOnly={!unlocked.email}
                onFocus={() => setUnlocked((u) => ({ ...u, email: true }))}
                {...noClipboard}
                className="h-12 w-full rounded-lg border border-slate-200 bg-[#F8FAFC] pl-10 pr-3 text-[#0B1F4D] shadow-xs outline-none transition-all placeholder:text-slate-400 hover:border-[#0047FF]/40 focus:border-[#0047FF] focus:bg-white focus:ring-4 focus:ring-[#0047FF]/12"
              />
            </div>

            <label htmlFor="password" className="mt-4 mb-1.5 text-sm">
              Password
            </label>
            <div className="relative">
              <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-[#0B1F4D]/60">
                <path fillRule="evenodd" clipRule="evenodd" d="M12 1.5a5.25 5.25 0 0 0-5.25 5.25v3a3 3 0 0 0-3 3v6.75a3 3 0 0 0 3 3h10.5a3 3 0 0 0 3-3v-6.75a3 3 0 0 0-3-3v-3c0-2.9-2.35-5.25-5.25-5.25Zm3.75 8.25v-3a3.75 3.75 0 1 0-7.5 0v3h7.5Z" />
              </svg>
              <input
                id="password"
                type={showPassword ? 'text' : 'password'}
                name="csuite-login-secret"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value)
                }}
                autoComplete="new-password"
                readOnly={!unlocked.password}
                onFocus={() => setUnlocked((u) => ({ ...u, password: true }))}
                {...noClipboard}
                className="h-12 w-full rounded-lg border border-slate-200 bg-[#F8FAFC] pl-10 pr-16 text-[#0B1F4D] shadow-xs outline-none transition-all placeholder:text-slate-400 hover:border-[#0047FF]/40 focus:border-[#0047FF] focus:bg-white focus:ring-4 focus:ring-[#0047FF]/12"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer text-[10px] font-normal text-[#0B1F4D]/70"
              >
                {showPassword ? 'Hide' : 'Show'}
              </button>
            </div>

            <div className="mt-3 flex items-center justify-end">
              <button
                type="button"
                onClick={() => {
                  setForgotEmail(identifier.includes('@') ? identifier : '')
                  setMode('forgot-email')
                }}
                className="shrink-0 cursor-pointer border-0 bg-transparent p-0 text-sm text-[#0B1F4D] no-underline"
              >
                Forgot password?
              </button>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="mt-4 h-12 cursor-pointer rounded-sm bg-[#0047FF] font-semibold text-white hover:bg-[#2E1C19] disabled:opacity-60"
            >
              {loading ? 'Logging in...' : 'Login'}
            </button>

            <p className="absolute inset-x-0 bottom-3 flex items-center justify-center gap-1.5 text-xs text-[#0B1F4D]/70">
              <span className="flex h-[28px] w-[28px] shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#0B1F4D]">
                <img src="/Tabbar%20logo.png" alt="" aria-hidden="true" className="h-[38px] w-[38px] max-w-none object-cover" />
              </span>
              Your data is protected with end-to-end security
            </p>
          </form>
          )}
        </div>
      </div>
    </main>
  )
}

export default App

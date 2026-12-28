import type { FormEvent } from 'react'
import { CreditCard, LockKeyhole, ShieldCheck } from 'lucide-react'

type AuthMode = 'login' | 'signup'

type AuthGateProps = {
  loading: boolean
  message: string
  mode: AuthMode
  email: string
  password: string
  name: string
  saving: boolean
  onModeChange: (mode: AuthMode) => void
  onEmailChange: (value: string) => void
  onPasswordChange: (value: string) => void
  onNameChange: (value: string) => void
  onSubmit: (event: FormEvent<HTMLFormElement>) => void
}

function BrandHeader({ privateLabel }: { privateLabel: string }) {
  return (
    <header className="topbar">
      <a className="brand" href="#home" aria-label="Pocket Budget home">
        <span className="brand-mark"><CreditCard size={21} strokeWidth={2.2} /></span>
        <span>Pocket<span className="brand-light">Budget</span></span>
      </a>
      <div className="secure-badge"><ShieldCheck size={16} /><span>{privateLabel}</span></div>
    </header>
  )
}

export function AuthGate(props: AuthGateProps) {
  if (props.loading) {
    return (
      <div className="app-shell">
        <BrandHeader privateLabel="Private sign-in" />
        <main className="auth-page"><div className="auth-card auth-loading"><span className="spinner" /> Checking your private session…</div></main>
      </div>
    )
  }

  return (
    <div className="app-shell">
      <BrandHeader privateLabel="Your budget stays private" />
      <main id="home" className="auth-page">
        <section className="auth-card">
          <div className="auth-mark"><CreditCard size={24} /></div>
          <p className="eyebrow">A CALMER VIEW OF YOUR MONEY</p>
          <h1>Your budget, just for you<span className="hello-dot">.</span></h1>
          <p className="auth-copy">PocketBudget helps you record income and expenses, see monthly totals, and understand spending by category. Your entries stay private to your account.</p>
          <ul className="public-features">
            <li>Record and edit income or expenses</li>
            <li>Group entries by your own categories</li>
            <li>See a monthly spending chart and balance</li>
          </ul>
          {props.message && <p className="auth-message" role="alert">{props.message}</p>}
          <a className="google-login-button" href="/api/auth/google/start"><span className="google-mark">G</span>Continue with Google</a>
          <div className="auth-switch">
            <button type="button" className={props.mode === 'login' ? 'active' : ''} onClick={() => props.onModeChange('login')}>Sign in</button>
            <button type="button" className={props.mode === 'signup' ? 'active' : ''} onClick={() => props.onModeChange('signup')}>Create account</button>
          </div>
          <form className="email-auth-form" onSubmit={props.onSubmit}>
            {props.mode === 'signup' && <label className="form-label">Name<input className="text-input" autoComplete="name" value={props.name} onChange={(event) => props.onNameChange(event.target.value)} maxLength={120} /></label>}
            <label className="form-label">Email<input className="text-input" type="email" autoComplete="email" required value={props.email} onChange={(event) => props.onEmailChange(event.target.value)} /></label>
            <label className="form-label">Password<input className="text-input" type="password" autoComplete={props.mode === 'signup' ? 'new-password' : 'current-password'} minLength={12} maxLength={256} required value={props.password} onChange={(event) => props.onPasswordChange(event.target.value)} /></label>
            <button className="save-button" type="submit" disabled={props.saving}>{props.saving ? 'Please wait…' : props.mode === 'signup' ? 'Create account' : 'Sign in with email'}</button>
            <p className="auth-foot"><LockKeyhole size={14} /> Passwords must be at least 12 characters. Password reset is not available; contact support if you lose access.</p>
          </form>
          <p className="auth-foot"><LockKeyhole size={14} /> Your categories and transactions are private to your account.</p>
        </section>
      </main>
      <footer className="footer"><span>Made for your money and your eyes only.</span><span><a href="/privacy">Privacy policy</a><LockKeyhole size={13} /> Protected by a private sign-in</span></footer>
    </div>
  )
}

import { useState } from 'react'
import type { FormEvent } from 'react'
import { ArrowRight, Leaf, ShieldCheck, Wind } from 'lucide-react'
import { api, googleSignInUrl } from '../api'
import { useLanguage } from '../language'
import type { User } from '../types'
import { LanguageSelect } from './LanguageSelect'
import { ThemeToggle } from './ThemeToggle'

export function AuthPage({ onAuthenticated, apiUnavailable, googleMessage }: {
  onAuthenticated: (user: User) => void
  apiUnavailable: boolean
  googleMessage: string
}) {
  const { t } = useLanguage()
  const [register, setRegister] = useState(false)
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(event: FormEvent) {
    event.preventDefault()
    setBusy(true)
    setError('')
    try {
      const user = register
        ? await api.register(name, email, password)
        : await api.login(email, password)
      onAuthenticated(user)
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : 'Please try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <main id="main-content" className="auth-page">
      <a className="skip-link" href="#auth-form">{t('Skip to sign-in form')}</a>
      <header className="auth-topbar">
        <a className="brand" href="/" aria-label="Breathe Easy home">
          <span className="brand-icon" aria-hidden="true"><Wind size={20} /></span>
          <span>Breathe<span className="brand-light">Easy</span></span>
        </a>
        <LanguageSelect compact />
        <ThemeToggle />
      </header>
      <section className="auth-story">
        <div className="auth-copy">
          <span className="eyebrow"><Leaf size={14} /> {t('AIR THAT WORKS FOR YOUR FAMILY')}</span>
          <h1>{t('Small choices.')}<br /><em>{t('Breathable days.')}</em></h1>
          <p>{t('Understand the air around you and make a calmer, safer plan for every member of your home.')}</p>
          <div className="auth-points">
            <span><ShieldCheck size={17} /> {t('Live local air-quality readings')}</span>
            <span><ShieldCheck size={17} /> {t('Personal routines, not panic')}</span>
            <span><ShieldCheck size={17} /> {t('Your family data stays private')}</span>
          </div>
        </div>
        <p className="auth-note">{t('Built for India’s winter air. Informed by real data.')}</p>
      </section>
      <section className="auth-panel">
        <form id="auth-form" className="auth-card" aria-busy={busy} onSubmit={submit}>
          <span className="eyebrow">{register ? t('A CLEARER START') : t('WELCOME BACK')}</span>
          <h1 className="mobile-auth-heading">{register ? t('Create your account') : t('Sign in to Breathe Easy')}</h1>
          <h2>{register ? t('Create your account') : t('Your air, at a glance')}</h2>
          <p>{register ? t('Make a private space for your family’s daily air plan.') : t('Sign in to pick up where your family left off.')}</p>
          {apiUnavailable && <div role="status" className="offline-banner">{t('The account service is currently unreachable. Please try again when the API is online.')}</div>}
          {error && <div role="alert" className="error-banner">{error}</div>}
          {googleMessage && <div role="alert" className="error-banner">{googleMessage}</div>}
          {register && <label>{t('Your name')}<input autoComplete="name" required minLength={2} maxLength={80} value={name} onChange={(event) => setName(event.target.value)} placeholder="उदा. आन्या शर्मा" /></label>}
          <label>{t('Email address')}<input type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" /></label>
          <label>{t('Password')}<input type="password" autoComplete={register ? 'new-password' : 'current-password'} required minLength={8} maxLength={72} value={password} onChange={(event) => setPassword(event.target.value)} placeholder={t('At least 8 characters')} /></label>
          <button className="button primary wide" disabled={busy}>{busy ? t('One moment…') : register ? t('Create account') : t('Sign in')}<ArrowRight size={17} /></button>
          <div className="auth-divider"><span>{t('OR')}</span></div>
          <a className="google-button" href={googleSignInUrl}>
            <svg aria-hidden="true" viewBox="0 0 48 48" width="18" height="18">
              <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.76 7.18l7.73 6C44.42 38.05 46.98 31.9 46.98 24.55Z" />
              <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.91-5.8l-7.73-6c-2.15 1.45-4.89 2.3-8.18 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48Z" />
              <path fill="#FBBC05" d="M10.53 28.41A14.4 14.4 0 0 1 9.75 24c0-1.53.27-3.01.75-4.41l-7.98-6.19A23.9 23.9 0 0 0 0 24c0 3.85.92 7.49 2.56 10.6l7.97-6.19Z" />
              <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5Z" />
            </svg>
            {t('Continue with Google')}
          </a>
          <div className="auth-switch">{register ? t('Already have an account?') : t('New here?')} <button type="button" onClick={() => { setRegister(!register); setError('') }}>{register ? t('Sign in') : t('Create an account')}</button></div>
          <div className="secure-note"><ShieldCheck size={14} /> {t('Private family space, protected sign-in')}</div>
        </form>
        <span className="auth-foot">{t('AQI guidance is informational and not a medical diagnosis.')}</span>
      </section>
    </main>
  )
}

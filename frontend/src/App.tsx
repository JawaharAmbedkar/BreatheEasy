import { lazy, Suspense, useCallback, useEffect, useMemo, useState } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { AppContext } from './context'
import { api } from './api'
import type { AirData, Place, User } from './types'
import { AuthPage } from './components/AuthPage'
import { AppShell } from './components/AppShell'

const Dashboard = lazy(() => import('./pages/Dashboard'))
const LiveAir = lazy(() => import('./pages/LiveAir'))
const Planner = lazy(() => import('./pages/Planner'))
const Indoor = lazy(() => import('./pages/Indoor'))
const Family = lazy(() => import('./pages/Family'))
const Travel = lazy(() => import('./pages/Travel'))
const Assistant = lazy(() => import('./pages/Assistant'))
const Alerts = lazy(() => import('./pages/Alerts'))

const defaultPlace: Place = { name: 'New Delhi', country: 'India', latitude: 28.6139, longitude: 77.209 }

export default function App() {
  const location = useLocation()
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)
  const [apiUnavailable, setApiUnavailable] = useState(false)
  const [googleMessage, setGoogleMessage] = useState('')
  const [place, setPlaceState] = useState<Place>(() => {
    try { return JSON.parse(localStorage.getItem('breathe-place') || 'null') || defaultPlace } catch { return defaultPlace }
  })
  const [air, setAir] = useState<AirData | null>(null)
  const [airError, setAirError] = useState('')
  const [airLoading, setAirLoading] = useState(false)

  useEffect(() => {
    api.me().then(setUser).catch((error: { status?: number }) => {
      if (error.status !== 401) setApiUnavailable(true)
      setUser(null)
    }).finally(() => setLoading(false))
  }, [])

  useEffect(() => {
    const error = new URLSearchParams(location.search).get('google_error')
    if (!error) return
    const messages: Record<string, string> = {
      google_not_configured: 'Google sign-in is not configured yet. Add the Google OAuth settings to the backend.',
      google_cancelled: 'Google sign-in was cancelled.',
      google_invalid_state: 'Google sign-in could not be verified. Please try again.',
      google_email_unverified: 'Please use a Google account with a verified email address.',
      google_account_conflict: 'This email is already linked to a different Google account. Sign in with your existing method or contact support.',
      google_failed: 'Google sign-in failed. Please try again.',
    }
    setGoogleMessage(messages[error] || 'Google sign-in failed. Please try again.')
    window.history.replaceState({}, '', `${location.pathname}${location.hash}`)
  }, [location.hash, location.pathname, location.search])

  const setPlace = useCallback((next: Place) => {
    setPlaceState(next)
    localStorage.setItem('breathe-place', JSON.stringify(next))
  }, [])

  const refreshAir = useCallback(async () => {
    setAirLoading(true)
    setAirError('')
    try {
      setAir(await api.getAir(place.latitude, place.longitude))
    } catch (error) {
      setAir(null)
      setAirError(error instanceof Error ? error.message : 'Live readings are unavailable right now.')
    } finally {
      setAirLoading(false)
    }
  }, [place])

  useEffect(() => { void refreshAir() }, [refreshAir])

  const logout = useCallback(async () => {
    await api.logout()
    setUser(null)
  }, [])

  const contextValue = useMemo(() => user ? ({
    user, logout, place, setPlace, air, airError, airLoading, refreshAir,
  }) : null, [user, logout, place, setPlace, air, airError, airLoading, refreshAir])

  if (loading) return <div className="boot" role="status" aria-live="polite"><span className="brand-icon" aria-hidden="true">b.</span><span>Breathe Easy</span></div>
  if (!user) return <AuthPage onAuthenticated={(profile) => { setUser(profile); setApiUnavailable(false) }} apiUnavailable={apiUnavailable} googleMessage={googleMessage} />

  return (
    <AppContext.Provider value={contextValue!}>
      <AppShell>
        <Suspense fallback={<div className="page-loading">Preparing your air-quality view…</div>}>
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/live" element={<LiveAir />} />
            <Route path="/planner" element={<Planner />} />
            <Route path="/indoor" element={<Indoor />} />
            <Route path="/family" element={<Family />} />
            <Route path="/travel" element={<Travel />} />
            <Route path="/assistant" element={<Assistant />} />
            <Route path="/alerts" element={<Alerts />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </AppShell>
    </AppContext.Provider>
  )
}

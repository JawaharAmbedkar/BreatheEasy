import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { NavLink, useLocation, useNavigate } from 'react-router-dom'
import { Activity, Bell, Bot, ChevronDown, CloudSun, House, Leaf, LogOut, MapPin, Menu, Plane, Sparkles, Users, Wind, X } from 'lucide-react'
import { api } from '../api'
import { useApp } from '../context'
import { useLanguage } from '../language'
import type { Place } from '../types'
import { LanguageSelect } from './LanguageSelect'
import { ThemeToggle } from './ThemeToggle'

const navigation = [
  { to: '/', label: 'Overview', icon: CloudSun, end: true },
  { to: '/live', label: 'Live air quality', icon: Activity },
  { to: '/planner', label: 'Daily planner', icon: Sparkles },
  { to: '/indoor', label: 'Indoor air', icon: House },
  { to: '/family', label: 'Family profiles', icon: Users },
  { to: '/travel', label: 'Low-emission travel', icon: Plane },
  { to: '/assistant', label: 'Ask the assistant', icon: Bot },
  { to: '/alerts', label: 'Air alerts', icon: Bell },
]
const pageTitle: Record<string, string> = {
  '/': 'Your family’s air, at a glance', '/live': 'Air quality, live', '/planner': 'A gentler daily rhythm',
  '/indoor': 'Make home a healthier haven', '/family': 'A plan for everyone', '/travel': 'Move through the city mindfully',
  '/assistant': 'Clear answers, calmly', '/alerts': 'Today’s air notes',
}
const defaultPlace: Place = { name: 'New Delhi', country: 'India', latitude: 28.6139, longitude: 77.209 }

export function AppShell({ children }: { children: React.ReactNode }) {
  const { user, logout, place, setPlace, air, airLoading } = useApp()
  const { language, t } = useLanguage()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [isMobile, setIsMobile] = useState(() => window.matchMedia?.('(max-width: 640px)').matches ?? false)
  const [searchOpen, setSearchOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<Place[]>([])
  const [searching, setSearching] = useState(false)
  const [searchError, setSearchError] = useState('')
  const mobileMenuButton = useRef<HTMLButtonElement>(null)
  const mobileNavigation = useRef<HTMLElement>(null)
  const mobileSidebar = useRef<HTMLElement>(null)
  const mainContent = useRef<HTMLElement>(null)
  const wasMobileOpen = useRef(false)
  const locationToggle = useRef<HTMLButtonElement>(null)
  const location = useLocation()
  const navigate = useNavigate()

  useEffect(() => {
    if (!window.matchMedia) return
    const media = window.matchMedia('(max-width: 640px)')
    const updateMobileLayout = (event: MediaQueryListEvent) => {
      setIsMobile(event.matches)
      if (!event.matches) setMobileOpen(false)
    }
    if (media.addEventListener) {
      media.addEventListener('change', updateMobileLayout)
      return () => media.removeEventListener('change', updateMobileLayout)
    }
    media.addListener(updateMobileLayout)
    return () => media.removeListener(updateMobileLayout)
  }, [])
  useEffect(() => setMobileOpen(false), [location.pathname])
  useLayoutEffect(() => {
    if (mobileSidebar.current) mobileSidebar.current.inert = isMobile && !mobileOpen
    if (mainContent.current) mainContent.current.inert = mobileOpen
  }, [isMobile, mobileOpen])
  useEffect(() => {
    if (!mobileOpen) {
      if (wasMobileOpen.current) {
        wasMobileOpen.current = false
        mobileMenuButton.current?.focus()
      }
      return
    }
    wasMobileOpen.current = true
    mobileNavigation.current?.querySelector<HTMLElement>('a')?.focus()
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        setMobileOpen(false)
        return
      }
      if (event.key !== 'Tab') return
      const focusable = mobileSidebar.current?.querySelectorAll<HTMLElement>(
        'a[href], button:not(:disabled), select:not(:disabled), input:not(:disabled), [tabindex]:not([tabindex="-1"])',
      )
      if (!focusable?.length) return
      const first = focusable[0]
      const last = focusable[focusable.length - 1]
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }
    window.addEventListener('keydown', closeOnEscape)
    return () => window.removeEventListener('keydown', closeOnEscape)
  }, [mobileOpen])
  useEffect(() => {
    if (query.trim().length < 2) {
      setResults([])
      setSearching(false)
      setSearchError('')
      return
    }
    setSearching(true)
    setSearchError('')
    let active = true
    const timer = window.setTimeout(() => {
      api.searchPlaces(query.trim())
        .then((places) => { if (active) setResults(places) })
        .catch((problem) => {
          if (!active) return
          setResults([])
          setSearchError(problem instanceof Error ? problem.message : 'Location search is unavailable.')
        })
        .finally(() => { if (active) setSearching(false) })
    }, 350)
    return () => { active = false; window.clearTimeout(timer) }
  }, [query])

  async function signOut() {
    try { await logout(); navigate('/'); } catch (error) { window.alert(error instanceof Error ? error.message : 'Sign out failed.') }
  }

  const closeMobileNav = () => {
    setMobileOpen(false)
  }
  const closeLocationSearch = () => {
    setSearchOpen(false)
    locationToggle.current?.focus()
  }
  const locationSearchStatus = query.trim().length < 2
    ? ''
    : searching
      ? t('Searching for locations…')
      : searchError || (results.length ? `${results.length} ${t('locations found.')}` : t('No matching locations found.'))

  const menu = <nav ref={mobileNavigation} id="primary-navigation" className="side-nav" aria-label={t('Main navigation')}>
    <span className="nav-caption">{t('YOUR AIR SPACE')}</span>
    {navigation.map(({ to, label, icon: Icon, end }) => (
      <NavLink key={to} to={to} end={end} onClick={() => { if (mobileOpen) closeMobileNav() }} className={({ isActive }) => `nav-link ${isActive ? 'nav-active' : ''}`}>
        <Icon size={18} strokeWidth={1.8} /><span>{t(label)}</span>
        {to === '/alerts' && air && air.current.aqi > 100 && <i className="nav-alert" aria-hidden="true" />}
      </NavLink>
    ))}
  </nav>

  return (
    <div className="app-shell">
      <a className="skip-link" href="#main-content">{t('Skip to main content')}</a>
      {mobileOpen && <button className="mobile-backdrop" aria-label="Close navigation" aria-hidden="true" tabIndex={-1} onClick={closeMobileNav} />}
      <aside ref={mobileSidebar} className={`sidebar ${mobileOpen ? 'sidebar-open' : ''}`} role={mobileOpen ? 'dialog' : undefined} aria-modal={mobileOpen || undefined} aria-label={mobileOpen ? t('Navigation menu') : undefined} aria-hidden={isMobile && !mobileOpen}>
        <a className="brand" href="/"><span className="brand-icon"><Wind size={20} /></span><span>Breathe<span className="brand-light">Easy</span><small>{t('YOUR FAMILY AIR GUIDE')}</small></span></a>
        {menu}
        <div className="sidebar-card"><div className="sidebar-leaf"><Leaf size={17} /></div><strong>{t('One breath at a time')}</strong><p>{t('Small, doable habits make healthier routines stick.')}</p><NavLink to="/planner">{t('See today’s plan')} <span>↗</span></NavLink></div>
        <div className="sidebar-language"><LanguageSelect /></div>
        <div className="user-row"><div className="user-avatar">{user.name[0]?.toUpperCase()}</div><div className="user-info"><strong>{user.name}</strong><span>{t('Private family space')}</span></div><button className="icon-btn" onClick={signOut} aria-label={t('Sign out')}><LogOut size={17} /></button></div>
        {mobileOpen && <button className="mobile-close" aria-label={t('Close navigation')} onClick={closeMobileNav}><X size={20} /></button>}
      </aside>
      <main ref={mainContent} id="main-content" className="main-area">
        <header className="topbar">
          <button ref={mobileMenuButton} className="icon-btn mobile-menu" aria-label={t('Open navigation')} aria-expanded={mobileOpen} aria-controls="primary-navigation" onClick={() => setMobileOpen(true)}><Menu size={20} /></button>
          <div className="top-location">
            <MapPin size={15} />
            <button ref={locationToggle} aria-expanded={searchOpen} aria-controls="global-location-search" onClick={() => setSearchOpen(!searchOpen)}>{place.name}<ChevronDown size={14} /></button>
            {searchOpen && <div id="global-location-search" className="location-popover" role="region" aria-label="Location search">
              <label htmlFor="place-search">{t('Find a city')}</label>
              <input autoFocus id="place-search" aria-controls="global-location-results" aria-describedby={query.trim().length >= 2 ? 'global-location-status' : undefined} value={query} onChange={(event) => setQuery(event.target.value)} placeholder={t('Search any city…')} onKeyDown={(event) => { if (event.key === 'Escape') closeLocationSearch() }} />
              <div id="global-location-results" className="location-results" aria-relevant="additions text">
                {results.map((result) => <button type="button" key={`${result.name}-${result.latitude}`} onClick={() => { setPlace(result); setQuery(''); setResults([]); closeLocationSearch() }}><MapPin size={14} aria-hidden="true" /><span>{result.name}<small>{[result.admin1, result.country].filter(Boolean).join(', ')}</small></span></button>)}
                <small id="global-location-status" className="muted" role="status" aria-live="polite" aria-atomic="true">{locationSearchStatus}</small>
                {!query && <button type="button" onClick={() => { setPlace(defaultPlace); closeLocationSearch() }}><MapPin size={14} aria-hidden="true" /><span>New Delhi<small>{t('India · default location')}</small></span></button>}
              </div>
            </div>}
          </div>
          <div className="topbar-right">
            <ThemeToggle compact />
            <div className="live-status" role="status" aria-live="polite"><span aria-hidden="true" className={airLoading ? 'status-loading' : ''} />{airLoading ? t('Updating air data') : air ? t('Live data') : t('Data unavailable')}</div>
            <NavLink className="alerts-shortcut" to="/alerts" aria-label={t('View air alerts')}><Bell size={18} />{air && air.current.aqi > 100 && <i />}</NavLink>
            <div className="top-avatar" aria-hidden="true">{user.name[0]?.toUpperCase()}</div>
          </div>
        </header>
        <div className="content-wrap">
          <div className="page-title-row"><span className="page-context">{t(pageTitle[location.pathname] || 'Breathe Easy')}</span><span className="date-label">{new Date().toLocaleDateString(language === 'hi' ? 'hi-IN' : 'en-IN', { weekday: 'long', day: 'numeric', month: 'short' })}</span></div>
          {children}
          <footer className="footer"><span>{t('Designed for real days, not perfect ones.')}</span><span>{t('Air data: Open-Meteo · General guidance only')}</span></footer>
        </div>
      </main>
    </div>
  )
}

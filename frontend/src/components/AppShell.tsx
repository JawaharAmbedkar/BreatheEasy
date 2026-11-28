import { useEffect, useState } from 'react'
import { NavLink, useLocation, useNavigate } from 'react-router-dom'
import { Activity, Bell, Bot, ChevronDown, CloudSun, House, Leaf, LogOut, MapPin, Menu, Plane, Sparkles, Users, Wind, X } from 'lucide-react'
import { api } from '../api'
import { useApp } from '../context'
import type { Place } from '../types'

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
  const [mobileOpen, setMobileOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<Place[]>([])
  const location = useLocation()
  const navigate = useNavigate()

  useEffect(() => setMobileOpen(false), [location.pathname])
  useEffect(() => {
    if (query.trim().length < 2) { setResults([]); return }
    let active = true
    const timer = window.setTimeout(() => {
      api.searchPlaces(query.trim())
        .then((places) => { if (active) setResults(places) })
        .catch(() => { if (active) setResults([]) })
    }, 350)
    return () => { active = false; window.clearTimeout(timer) }
  }, [query])

  async function signOut() {
    try { await logout(); navigate('/'); } catch (error) { window.alert(error instanceof Error ? error.message : 'Sign out failed.') }
  }

  const menu = <nav className="side-nav" aria-label="Main navigation">
    <span className="nav-caption">YOUR AIR SPACE</span>
    {navigation.map(({ to, label, icon: Icon, end }) => (
      <NavLink key={to} to={to} end={end} className={({ isActive }) => `nav-link ${isActive ? 'nav-active' : ''}`}>
        <Icon size={18} strokeWidth={1.8} /><span>{label}</span>
        {to === '/alerts' && air && air.current.aqi > 100 && <i className="nav-alert" aria-label="Air quality alert" />}
      </NavLink>
    ))}
  </nav>

  return (
    <div className="app-shell">
      {mobileOpen && <button className="mobile-backdrop" aria-label="Close navigation" onClick={() => setMobileOpen(false)} />}
      <aside className={`sidebar ${mobileOpen ? 'sidebar-open' : ''}`}>
        <a className="brand" href="/"><span className="brand-icon"><Wind size={20} /></span><span>Breathe<span className="brand-light">Easy</span><small>YOUR FAMILY AIR GUIDE</small></span></a>
        {menu}
        <div className="sidebar-card"><div className="sidebar-leaf"><Leaf size={17} /></div><strong>One breath at a time</strong><p>Small, doable habits make healthier routines stick.</p><NavLink to="/planner">See today’s plan <span>↗</span></NavLink></div>
        <div className="user-row"><div className="user-avatar">{user.name[0]?.toUpperCase()}</div><div className="user-info"><strong>{user.name}</strong><span>Private family space</span></div><button className="icon-btn" onClick={signOut} aria-label="Sign out"><LogOut size={17} /></button></div>
      </aside>
      <main className="main-area">
        <header className="topbar">
          <button className="icon-btn mobile-menu" aria-label="Open navigation" onClick={() => setMobileOpen(true)}><Menu size={20} /></button>
          <div className="top-location">
            <MapPin size={15} />
            <button aria-expanded={searchOpen} onClick={() => setSearchOpen(!searchOpen)}>{place.name}<ChevronDown size={14} /></button>
            {searchOpen && <div className="location-popover">
              <label htmlFor="place-search">Find a city</label>
              <input autoFocus id="place-search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search any city…" onKeyDown={(event) => { if (event.key === 'Escape') setSearchOpen(false) }} />
              <div className="location-results">
                {results.map((result) => <button key={`${result.name}-${result.latitude}`} onClick={() => { setPlace(result); setSearchOpen(false); setQuery(''); setResults([]) }}><MapPin size={14} /><span>{result.name}<small>{[result.admin1, result.country].filter(Boolean).join(', ')}</small></span></button>)}
                {!results.length && query.length >= 2 && <small className="muted">{query.length < 2 ? 'Type at least two characters.' : 'Searching for locations…'}</small>}
                {!query && <button onClick={() => { setPlace(defaultPlace); setSearchOpen(false) }}><MapPin size={14} /><span>New Delhi<small>India · default location</small></span></button>}
              </div>
            </div>}
          </div>
          <div className="topbar-right">
            <div className="live-status"><span className={airLoading ? 'status-loading' : ''} />{airLoading ? 'Updating' : air ? 'Live data' : 'Data unavailable'}</div>
            <NavLink className="alerts-shortcut" to="/alerts" aria-label="View air alerts"><Bell size={18} />{air && air.current.aqi > 100 && <i />}</NavLink>
            <div className="top-avatar" title={user.name}>{user.name[0]?.toUpperCase()}</div>
          </div>
        </header>
        <div className="content-wrap">
          <div className="page-title-row"><span className="page-context">{pageTitle[location.pathname] || 'Breathe Easy'}</span><span className="date-label">{new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'short' })}</span></div>
          {children}
          <footer className="footer"><span>Designed for real days, not perfect ones.</span><span>Air data: Open-Meteo · General guidance only</span></footer>
        </div>
      </main>
      {mobileOpen && <button className="mobile-close" aria-label="Close navigation" onClick={() => setMobileOpen(false)}><X size={20} /></button>}
    </div>
  )
}

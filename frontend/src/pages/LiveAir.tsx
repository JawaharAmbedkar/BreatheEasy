import { useEffect, useState } from 'react'
import { Activity, MapPin, RefreshCw, Star, Trash2, Wind } from 'lucide-react'
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { api } from '../api'
import { useApp } from '../context'
import { useLanguage } from '../language'
import type { Favorite, Place } from '../types'
import { LocationSearch } from '../components/LocationSearch'
import { AirUnavailable, AqiBadge, Card, DataFootnote, PageHeading } from '../components/ui'

export default function LiveAir() {
  const { air, airError, airLoading, refreshAir, place, setPlace } = useApp()
  const { language, t } = useLanguage()
  const [favorites, setFavorites] = useState<Favorite[]>([])
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function loadFavorites() {
    try { setFavorites(await api.favorites()) } catch (problem) { setError(problem instanceof Error ? problem.message : 'Could not load saved locations.') }
  }
  useEffect(() => { void loadFavorites() }, [])

  const currentSaved = favorites.some((favorite) => favorite.latitude === place.latitude && favorite.longitude === place.longitude)
  async function savePlace() {
    setBusy(true); setError('')
    try {
      await api.addFavorite({ ...place, country: place.country || 'India' })
      await loadFavorites()
    } catch (problem) { setError(problem instanceof Error ? problem.message : 'Could not save this location.') }
    finally { setBusy(false) }
  }
  async function removeFavorite(favorite: Favorite) {
    setError('')
    try {
      await api.removeFavorite(favorite.id)
      setFavorites((items) => items.filter((item) => item.id !== favorite.id))
    } catch (problem) { setError(problem instanceof Error ? problem.message : 'Could not remove this location.') }
  }
  function choose(placeResult: Place) {
    setPlace(placeResult)
  }

  return <div className="page-stack">
    <PageHeading eyebrow={t('LOCAL CONDITIONS, WITHOUT THE GUESSWORK')} title={t('The air, where you are.')} description={t('Search a location for current air-quality estimates and the recent trend. Readings are fetched from a live public source, not generated demo data.')} />
    <LocationSearch onSelect={choose} />
    {error && <div role="alert" className="error-banner">{error}</div>}
    <div className="live-layout">
      {!air ? <Card className="live-reading-card"><AirUnavailable loading={airLoading} error={airError} onRetry={() => void refreshAir()} /></Card> :
        <Card className={`live-reading-card tone-outline-${air.category.tone}`}>
          <div className="live-card-head"><div className="location-title"><span className="location-pin"><MapPin size={17} /></span><div><span className="eyebrow">{t('SELECTED LOCATION')}</span><h2>{place.name}</h2><p>{t(place.country)}</p></div></div>
            <button className={`button ${currentSaved ? 'saved' : 'outline'} small`} disabled={busy || currentSaved} onClick={savePlace}><Star size={15} fill={currentSaved ? 'currentColor' : 'none'} />{currentSaved ? t('Saved') : busy ? t('Saving…') : t('Save location')}</button>
          </div>
          <div className="live-reading"><div className={`aqi-ring tone-ring-${air.category.tone}`}><strong>{air.current.aqi}</strong><span>{t('US AQI')}</span></div><div><AqiBadge air={air} /><p>{t(air.category.advice)}</p><small>{t('Reading at')} {new Date(air.current.observedAt).toLocaleTimeString(language === 'hi' ? 'hi-IN' : 'en-IN', { hour: 'numeric', minute: '2-digit', timeZone: air.timezone })} {t('local time')}</small></div></div>
          <div className="pollutant-row"><div><span><Activity size={15} /> PM2.5</span><strong>{air.current.pm25.toFixed(1)} <small>µg/m³</small></strong></div><div><span><Wind size={15} /> PM10</span><strong>{air.current.pm10.toFixed(1)} <small>µg/m³</small></strong></div></div>
          <DataFootnote time={air.fetchedAt} timezone={air.timezone} />
        </Card>}
      <Card className="live-trend-card"><div className="section-heading"><div><span className="eyebrow">{t('RECENT READINGS')}</span><h2>{t('Last 24 hours')}</h2><p>{t('A view of how conditions have moved')}</p></div><button className="icon-btn" onClick={() => void refreshAir()} disabled={airLoading} aria-label={t('Refresh air data')}><RefreshCw size={16} className={airLoading ? 'spin' : ''} /></button></div>
        {air ? <div className="chart-wrap live-chart" role="img" aria-label={t('Area chart showing hourly US AQI readings for {place} over the last 24 hours. Current reading: {aqi}.').replace('{place}', place.name).replace('{aqi}', String(air.current.aqi))}><ResponsiveContainer width="100%" height="100%"><AreaChart data={air.history} margin={{ left: -15, right: 4, top: 10, bottom: 0 }}>
          <defs><linearGradient id="live-aqi-fill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#5c8064" stopOpacity={0.25} /><stop offset="100%" stopColor="#5c8064" stopOpacity={0} /></linearGradient></defs>
          <CartesianGrid stroke="#e8ece5" strokeDasharray="3 5" vertical={false} />
          <XAxis dataKey="time" tickFormatter={(value: string) => new Date(value).toLocaleTimeString(language === 'hi' ? 'hi-IN' : 'en-IN', { hour: 'numeric', timeZone: air.timezone })} tickLine={false} axisLine={false} tick={{ fill: '#5b685d', fontSize: 11 }} minTickGap={35} />
          <YAxis tickLine={false} axisLine={false} tick={{ fill: '#5b685d', fontSize: 11 }} />
          <Tooltip labelFormatter={(value) => new Date(value).toLocaleString(language === 'hi' ? 'hi-IN' : 'en-IN', { weekday: 'short', hour: 'numeric', minute: '2-digit', timeZone: air.timezone })} contentStyle={{ border: '1px solid #e4e9e1', borderRadius: 10 }} />
          <Area type="monotone" dataKey="aqi" name="US AQI" stroke="#527b5d" strokeWidth={2.2} fill="url(#live-aqi-fill)" />
        </AreaChart></ResponsiveContainer></div> : <AirUnavailable loading={airLoading} error={airError} onRetry={() => void refreshAir()} />}
        {air && <div className="chart-legend"><span><i /> {t('US AQI')}</span><span className="chart-caption">{t('Hourly estimates · local time')}</span></div>}
      </Card>
    </div>
    <Card className="favorites-card"><div className="section-heading"><div><span className="eyebrow">{t('YOUR SHORTLIST')}</span><h2>{t('Saved locations')}</h2><p>{t('Quickly switch between places your family cares about.')}</p></div><span className="count-chip">{favorites.length} {t('saved')}</span></div>
      {!favorites.length ? <div className="favorites-empty"><Star size={19} /><span>{t('Save a city to keep it close. Your saved places are private to your account.')}</span></div> :
        <div className="favorite-list">{favorites.map((favorite) => <div className="favorite-row" key={favorite.id}>
          <button className="favorite-location" onClick={() => choose(favorite)}><MapPin size={17} /><span><strong>{favorite.name}</strong><small>{t(favorite.country)}</small></span><i>{t(favorite.latitude === place.latitude && favorite.longitude === place.longitude ? 'Viewing' : 'View')}</i></button>
          <button className="icon-btn remove-favorite" aria-label={`Remove ${favorite.name}`} onClick={() => void removeFavorite(favorite)}><Trash2 size={16} /></button>
        </div>)}</div>}
    </Card>
  </div>
}

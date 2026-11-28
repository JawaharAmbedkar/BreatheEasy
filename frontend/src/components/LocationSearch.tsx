import { useEffect, useState } from 'react'
import { MapPin, Search } from 'lucide-react'
import { api } from '../api'
import { useLanguage } from '../language'
import type { Place } from '../types'

export function LocationSearch({ onSelect }: { onSelect: (place: Place) => void }) {
  const { t } = useLanguage()
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<Place[]>([])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (query.trim().length < 2) { setResults([]); setError(''); return }
    let active = true
    const timer = window.setTimeout(async () => {
      setBusy(true)
      try {
        const places = await api.searchPlaces(query.trim())
        if (active) { setResults(places); setError('') }
      } catch (problem) {
        if (active) setError(problem instanceof Error ? problem.message : 'Location search is unavailable.')
      } finally {
        if (active) setBusy(false)
      }
    }, 350)
    return () => { active = false; window.clearTimeout(timer) }
  }, [query])

  return <div className="location-search" aria-busy={busy}>
    <Search size={17} aria-hidden="true" />
    <input aria-label={t('Search a city')} aria-controls="location-search-results" aria-expanded={Boolean(query)} value={query} onChange={(event) => setQuery(event.target.value)} placeholder={t('Search a city to check its air…')} />
    {query && <div className="search-results" id="location-search-results" aria-live="polite" aria-relevant="additions text">
      {busy && <span className="search-hint">{t('Looking up locations…')}</span>}
      {!busy && error && <span className="search-hint error-text" role="alert">{error}</span>}
      {!busy && !error && !results.length && query.trim().length >= 2 && <span className="search-hint">{t('No matching cities found.')}</span>}
      {results.map((place) => <button type="button" key={`${place.name}-${place.latitude}`} onClick={() => { onSelect(place); setQuery('') }}>
        <MapPin size={15} aria-hidden="true" /><span>{place.name}<small>{[place.admin1, place.country].filter(Boolean).join(', ')}</small></span>
      </button>)}
    </div>}
  </div>
}

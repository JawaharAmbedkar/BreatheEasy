import { useEffect, useState } from 'react'
import { MapPin, Search } from 'lucide-react'
import { api } from '../api'
import type { Place } from '../types'

export function LocationSearch({ onSelect }: { onSelect: (place: Place) => void }) {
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

  return <div className="location-search">
    <Search size={17} />
    <input aria-label="Search a city" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search a city to check its air…" />
    {query && <div className="search-results">
      {busy && <span className="search-hint">Looking up locations…</span>}
      {!busy && error && <span className="search-hint error-text">{error}</span>}
      {!busy && !error && !results.length && query.trim().length >= 2 && <span className="search-hint">No matching cities found.</span>}
      {results.map((place) => <button key={`${place.name}-${place.latitude}`} onClick={() => { onSelect(place); setQuery('') }}>
        <MapPin size={15} /><span>{place.name}<small>{[place.admin1, place.country].filter(Boolean).join(', ')}</small></span>
      </button>)}
    </div>}
  </div>
}

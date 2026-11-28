type CacheEntry = { expiresAt: number; value: unknown }
const cache = new Map<string, CacheEntry>()
const AIR_TTL_MS = 10 * 60 * 1000
const SEARCH_TTL_MS = 60 * 60 * 1000

function getCached<T>(key: string): T | undefined {
  const entry = cache.get(key)
  if (!entry || entry.expiresAt <= Date.now()) {
    cache.delete(key)
    return undefined
  }
  return entry.value as T
}

function setCached(key: string, value: unknown, ttl: number) {
  if (cache.size > 500) {
    for (const [cacheKey, entry] of cache) if (entry.expiresAt <= Date.now()) cache.delete(cacheKey)
    if (cache.size > 500) cache.delete(cache.keys().next().value!)
  }
  cache.set(key, { value, expiresAt: Date.now() + ttl })
}

function localTimeToIso(value: string, offsetSeconds: number) {
  const [datePart, timePart = '00:00'] = value.split('T')
  const [year, month, day] = datePart.split('-').map(Number)
  const [hour, minute, second = '0'] = timePart.split(':')
  const wallTime = Date.UTC(year, month - 1, day, Number(hour), Number(minute), Number(second))
  return new Date(wallTime - offsetSeconds * 1000).toISOString()
}

async function fetchJson(url: URL) {
  let response: Response
  try {
    response = await fetch(url, { signal: AbortSignal.timeout(9000) })
  } catch {
    const error = new Error('The air-quality service is temporarily unavailable.')
    Object.assign(error, { statusCode: 502 })
    throw error
  }
  if (!response.ok) {
    const error = new Error('The air-quality service is temporarily unavailable.')
    Object.assign(error, { statusCode: 502 })
    throw error
  }
  return response.json()
}

export type Place = {
  name: string
  admin1?: string
  country: string
  latitude: number
  longitude: number
}

export async function searchPlaces(query: string): Promise<Place[]> {
  const key = `search:${query.toLocaleLowerCase()}`
  const cached = getCached<Place[]>(key)
  if (cached) return cached
  const url = new URL('https://geocoding-api.open-meteo.com/v1/search')
  url.search = new URLSearchParams({ name: query, count: '8', language: 'en', format: 'json' }).toString()
  const data = await fetchJson(url) as { results?: Array<Record<string, unknown>> }
  const results = (data.results ?? []).map((item) => ({
    name: String(item.name ?? ''),
    admin1: typeof item.admin1 === 'string' ? item.admin1 : undefined,
    country: String(item.country ?? ''),
    latitude: Number(item.latitude),
    longitude: Number(item.longitude),
  }))
  setCached(key, results, SEARCH_TTL_MS)
  return results
}

export async function getAirQuality(latitude: number, longitude: number) {
  const roundedLat = Number(latitude.toFixed(2))
  const roundedLon = Number(longitude.toFixed(2))
  const key = `air:${roundedLat}:${roundedLon}`
  const cached = getCached<ReturnType<typeof formatAirQuality>>(key)
  if (cached) return cached

  const airUrl = new URL('https://air-quality-api.open-meteo.com/v1/air-quality')
  airUrl.search = new URLSearchParams({
    latitude: String(roundedLat),
    longitude: String(roundedLon),
    current: 'us_aqi,pm2_5,pm10',
    hourly: 'us_aqi,pm2_5,pm10',
    past_days: '1',
    forecast_days: '1',
    timezone: 'auto',
  }).toString()
  const weatherUrl = new URL('https://api.open-meteo.com/v1/forecast')
  weatherUrl.search = new URLSearchParams({
    latitude: String(roundedLat),
    longitude: String(roundedLon),
    current: 'temperature_2m,relative_humidity_2m,wind_speed_10m',
    timezone: 'auto',
  }).toString()
  const [air, weather] = await Promise.all([fetchJson(airUrl), fetchJson(weatherUrl)]) as [
    {
      current?: Record<string, number | string>
      hourly?: Record<string, Array<number | string | null>>
      timezone?: string
      utc_offset_seconds?: number
    },
    { current?: Record<string, number | string> },
  ]
  if (!air.current || !weather.current) {
    const error = new Error('Live air-quality readings are not available for this location right now.')
    Object.assign(error, { statusCode: 502 })
    throw error
  }
  const current = {
    aqi: Number(air.current.us_aqi),
    pm25: Number(air.current.pm2_5),
    pm10: Number(air.current.pm10),
    observedAt: String(air.current.time),
  }
  if (![current.aqi, current.pm25, current.pm10].every(Number.isFinite)) {
    const error = new Error('Live air-quality readings are incomplete for this location right now.')
    Object.assign(error, { statusCode: 502 })
    throw error
  }
  const weatherReading = {
    temperatureC: Number(weather.current.temperature_2m),
    humidity: Number(weather.current.relative_humidity_2m),
    windKph: Number(weather.current.wind_speed_10m),
  }
  if (!Object.values(weatherReading).every(Number.isFinite)) {
    const error = new Error('Live weather readings are incomplete for this location right now.')
    Object.assign(error, { statusCode: 502 })
    throw error
  }
  const hourlyTimes = air.hourly?.time ?? []
  const offsetSeconds = Number(air.utc_offset_seconds)
  const utcOffsetSeconds = Number.isFinite(offsetSeconds) ? offsetSeconds : 0
  const history = hourlyTimes.map((time, index) => ({
    localTime: String(time),
    aqi: Number(air.hourly?.us_aqi?.[index]),
    pm25: Number(air.hourly?.pm2_5?.[index]),
  })).filter((item) => (
    item.localTime <= current.observedAt && Number.isFinite(item.aqi) && Number.isFinite(item.pm25)
  )).slice(-24).map((item) => ({
    time: localTimeToIso(item.localTime, utcOffsetSeconds),
    aqi: item.aqi,
    pm25: item.pm25,
  }))
  current.observedAt = localTimeToIso(current.observedAt, utcOffsetSeconds)
  const result = formatAirQuality({
    current,
    history,
    timezone: air.timezone || 'UTC',
    weather: {
      ...weatherReading,
      observedAt: String(weather.current.time),
    },
    source: 'Open-Meteo',
  })
  setCached(key, result, AIR_TTL_MS)
  return result
}

function formatAirQuality(data: {
  current: { aqi: number; pm25: number; pm10: number; observedAt: string }
  history: Array<{ time: string; aqi: number; pm25: number }>
  timezone: string
  weather: { temperatureC: number; humidity: number; windKph: number; observedAt: string }
  source: string
}) {
  return {
    ...data,
    category: categoryForAqi(data.current.aqi),
    fetchedAt: new Date().toISOString(),
  }
}

export function categoryForAqi(aqi: number) {
  if (aqi <= 50) return { label: 'Good', tone: 'good', advice: 'Enjoy outdoor activities as usual.' }
  if (aqi <= 100) return { label: 'Moderate', tone: 'moderate', advice: 'Sensitive people should consider reducing prolonged outdoor exertion.' }
  if (aqi <= 150) return { label: 'Unhealthy for sensitive groups', tone: 'sensitive', advice: 'Children and sensitive groups should limit prolonged outdoor exertion.' }
  if (aqi <= 200) return { label: 'Unhealthy', tone: 'unhealthy', advice: 'Reduce outdoor exertion; choose indoor activity when practical.' }
  if (aqi <= 300) return { label: 'Very unhealthy', tone: 'very-unhealthy', advice: 'Avoid strenuous outdoor activity and keep windows closed when pollution is high.' }
  return { label: 'Hazardous', tone: 'hazardous', advice: 'Avoid outdoor exertion. Follow local health and public-safety guidance.' }
}

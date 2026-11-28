import test from 'node:test'
import assert from 'node:assert/strict'
import { categoryForAqi, getAirQuality, searchPlaces } from '../src/services/airQuality.js'

test('AQI categories follow the US EPA breakpoints used by the source', () => {
  assert.equal(categoryForAqi(50).label, 'Good')
  assert.equal(categoryForAqi(51).label, 'Moderate')
  assert.equal(categoryForAqi(100).label, 'Moderate')
  assert.equal(categoryForAqi(101).label, 'Unhealthy for sensitive groups')
  assert.equal(categoryForAqi(150).label, 'Unhealthy for sensitive groups')
  assert.equal(categoryForAqi(151).label, 'Unhealthy')
  assert.equal(categoryForAqi(201).label, 'Very unhealthy')
  assert.equal(categoryForAqi(300).label, 'Very unhealthy')
  assert.equal(categoryForAqi(301).label, 'Hazardous')
})

test('place search maps provider results and caches successful lookups', async () => {
  const originalFetch = globalThis.fetch
  const query = `Test city ${Date.now()}`
  let fetchCount = 0
  globalThis.fetch = async (input) => {
    fetchCount += 1
    const url = new URL(String(input))
    assert.equal(url.hostname, 'geocoding-api.open-meteo.com')
    return Response.json({ results: [{ name: 'Test City', admin1: 'Test State', country: 'India', latitude: 12.3, longitude: 45.6 }] })
  }
  try {
    const first = await searchPlaces(query)
    const second = await searchPlaces(query.toUpperCase())
    assert.deepEqual(first, [{ name: 'Test City', admin1: 'Test State', country: 'India', latitude: 12.3, longitude: 45.6 }])
    assert.deepEqual(second, first)
    assert.equal(fetchCount, 1)
  } finally {
    globalThis.fetch = originalFetch
  }
})

test('air service turns failed upstream requests into safe 502 errors', async () => {
  const originalFetch = globalThis.fetch
  const query = `Unavailable city ${Date.now()}`
  globalThis.fetch = async () => new Response(null, { status: 503 })
  try {
    await assert.rejects(searchPlaces(query), (error: unknown) => (
      error instanceof Error
      && error.message === 'The air-quality service is temporarily unavailable.'
      && 'statusCode' in error
      && error.statusCode === 502
    ))
  } finally {
    globalThis.fetch = originalFetch
  }
})

test('live readings retain the recent 24-hour history and use a short cache', async () => {
  const originalFetch = globalThis.fetch
  let fetchCount = 0
  const now = new Date()
  const localNow = new Date(now.getTime() + 19800 * 1000)
  const currentTime = localNow.toISOString().slice(0, 13) + ':00'
  const previous = Array.from({ length: 30 }, (_, index) => {
    const time = new Date(localNow.getTime() - (29 - index) * 60 * 60 * 1000)
    return time.toISOString().slice(0, 13) + ':00'
  })
  const future = Array.from({ length: 24 }, (_, index) => {
    const time = new Date(localNow.getTime() + (index + 1) * 60 * 60 * 1000)
    return time.toISOString().slice(0, 13) + ':00'
  })
  const times = [...previous, ...future]
  globalThis.fetch = async (input) => {
    fetchCount += 1
    const url = new URL(String(input))
    if (url.hostname === 'air-quality-api.open-meteo.com') {
      return Response.json({
        timezone: 'Asia/Kolkata',
        utc_offset_seconds: 19800,
        current: { us_aqi: 123, pm2_5: 31.2, pm10: 48, time: currentTime },
        hourly: {
          time: times,
          us_aqi: times.map((_, index) => index),
          pm2_5: times.map((_, index) => index / 2),
          pm10: times.map((_, index) => index),
        },
      })
    }
    return Response.json({
      current: { temperature_2m: 18, relative_humidity_2m: 42, wind_speed_10m: 8, time: currentTime },
    })
  }
  try {
    const first = await getAirQuality(19.076, 72.8777)
    const second = await getAirQuality(19.0761, 72.8778)
    assert.equal(first.current.aqi, 123)
    assert.equal(first.timezone, 'Asia/Kolkata')
    assert.equal(first.history.length, 24)
    assert.equal(first.history.at(-1)?.time, new Date(Date.parse(`${currentTime}:00Z`) - 19800 * 1000).toISOString())
    assert.deepEqual(second, first)
    assert.equal(fetchCount, 2)
  } finally {
    globalThis.fetch = originalFetch
  }
})

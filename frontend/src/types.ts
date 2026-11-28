export type User = { id: string; name: string; email: string }
export type Place = {
  name: string
  admin1?: string
  country: string
  latitude: number
  longitude: number
}
export type AirData = {
  current: { aqi: number; pm25: number; pm10: number; observedAt: string }
  history: Array<{ time: string; aqi: number; pm25: number }>
  timezone: string
  weather: { temperatureC: number; humidity: number; windKph: number; observedAt: string }
  source: string
  fetchedAt: string
  category: { label: string; tone: string; advice: string }
}
export type Favorite = Place & { id: string }
export type FamilyMember = {
  id: string
  name: string
  ageBand: string
  sensitivities: string[]
}
export type ApiError = Error & { status?: number }

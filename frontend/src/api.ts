import type { AirData, ApiError, FamilyMember, Favorite, Place, User } from './types'

const API = (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '')
export const googleSignInUrl = `${API}/api/auth/google`

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers)
  if (options.body && !headers.has('Content-Type')) headers.set('Content-Type', 'application/json')
  const response = await fetch(`${API}/api${path}`, {
    credentials: 'include',
    ...options,
    headers,
  })
  if (!response.ok) {
    let message: unknown
    try {
      const result = await response.json() as { error?: unknown }
      message = result.error
    } catch { /* Use the generic message for non-JSON responses. */ }
    const error = new Error(typeof message === 'string' ? message : 'Something went wrong. Please try again.') as ApiError
    error.status = response.status
    throw error
  }
  return response.status === 204 ? undefined as T : response.json()
}

const body = (value: unknown) => JSON.stringify(value)

export const api = {
  async me() {
    return (await request<{ user: User }>('/auth/me')).user
  },
  async login(email: string, password: string) {
    return (await request<{ user: User }>('/auth/login', { method: 'POST', body: body({ email, password }) })).user
  },
  async register(name: string, email: string, password: string) {
    return (await request<{ user: User }>('/auth/register', { method: 'POST', body: body({ name, email, password }) })).user
  },
  logout() {
    return request<void>('/auth/logout', { method: 'POST' })
  },
  async searchPlaces(query: string) {
    return (await request<{ places: Place[] }>(`/air/search?q=${encodeURIComponent(query)}`)).places
  },
  async getAir(latitude: number, longitude: number) {
    return (await request<{ air: AirData }>(`/air/current?latitude=${latitude}&longitude=${longitude}`)).air
  },
  async favorites() {
    return (await request<{ favorites: Favorite[] }>('/account/favorites')).favorites
  },
  async addFavorite(place: Place) {
    return (await request<{ favorite: Favorite }>('/account/favorites', { method: 'POST', body: body(place) })).favorite
  },
  removeFavorite(id: string) {
    return request<void>(`/account/favorites/${encodeURIComponent(id)}`, { method: 'DELETE' })
  },
  async family() {
    return (await request<{ members: FamilyMember[] }>('/account/family')).members
  },
  async addFamilyMember(member: Omit<FamilyMember, 'id'>) {
    return (await request<{ member: FamilyMember }>('/account/family', { method: 'POST', body: body(member) })).member
  },
  removeFamilyMember(id: string) {
    return request<void>(`/account/family/${encodeURIComponent(id)}`, { method: 'DELETE' })
  },
  async checklist() {
    return (await request<{ checklist: Record<string, boolean> }>('/account/checklist')).checklist
  },
  async updateChecklist(key: string, completed: boolean) {
    return request<{ item: { itemKey: string; completed: boolean } }>(`/account/checklist/${encodeURIComponent(key)}`, {
      method: 'PUT',
      body: body({ completed }),
    })
  },
  chat(message: string, language: 'en' | 'hi' | 'pa', context?: string) {
    return request<{ reply: string; demo: boolean }>('/assistant/chat', {
      method: 'POST',
      body: body({ message, language, context }),
    })
  },
}

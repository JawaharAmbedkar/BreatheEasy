import type { AirData, ApiError, FamilyMember, Favorite, Place, User } from './types'

type Fetcher = typeof fetch

const configuredApiUrl = import.meta.env?.VITE_API_URL || ''
const defaultApiBase = configuredApiUrl.replace(/\/+$/, '')

export function createApiClient(fetcher: Fetcher = fetch, apiBase = defaultApiBase) {
  const baseUrl = apiBase.replace(/\/+$/, '')

  async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
    const headers = new Headers(options.headers)
    if (options.body && !headers.has('Content-Type')) {
      headers.set('Content-Type', 'application/json')
    }

    const response = await fetcher(`${baseUrl}/api${path}`, {
      credentials: 'include',
      ...options,
      headers,
    })
    if (!response.ok) {
      let message: unknown
      try {
        const result = await response.json() as { error?: unknown }
        message = result.error
      } catch {
        // Keep a safe message when a proxy returns a non-JSON error page.
      }

      const error = new Error(
        typeof message === 'string' ? message : 'Something went wrong. Please try again.',
      ) as ApiError
      error.status = response.status
      throw error
    }

    return response.status === 204 ? undefined as T : response.json()
  }

  const jsonBody = (value: unknown) => JSON.stringify(value)

  return {
    googleSignInUrl: `${baseUrl}/api/auth/google`,

    async me() {
      return (await request<{ user: User }>('/auth/me')).user
    },

    async login(email: string, password: string) {
      const result = await request<{ user: User }>('/auth/login', {
        method: 'POST',
        body: jsonBody({ email, password }),
      })
      return result.user
    },

    async register(name: string, email: string, password: string) {
      const result = await request<{ user: User }>('/auth/register', {
        method: 'POST',
        body: jsonBody({ name, email, password }),
      })
      return result.user
    },

    logout() {
      return request<void>('/auth/logout', { method: 'POST' })
    },

    async searchPlaces(query: string) {
      const result = await request<{ places: Place[] }>(`/air/search?q=${encodeURIComponent(query)}`)
      return result.places
    },

    async getAir(latitude: number, longitude: number) {
      const result = await request<{ air: AirData }>(`/air/current?latitude=${latitude}&longitude=${longitude}`)
      return result.air
    },

    async favorites() {
      const result = await request<{ favorites: Favorite[] }>('/account/favorites')
      return result.favorites
    },

    async addFavorite(place: Place) {
      const result = await request<{ favorite: Favorite }>('/account/favorites', {
        method: 'POST',
        body: jsonBody(place),
      })
      return result.favorite
    },

    removeFavorite(id: string) {
      return request<void>(`/account/favorites/${encodeURIComponent(id)}`, { method: 'DELETE' })
    },

    async family() {
      const result = await request<{ members: FamilyMember[] }>('/account/family')
      return result.members
    },

    async addFamilyMember(member: Omit<FamilyMember, 'id'>) {
      const result = await request<{ member: FamilyMember }>('/account/family', {
        method: 'POST',
        body: jsonBody(member),
      })
      return result.member
    },

    removeFamilyMember(id: string) {
      return request<void>(`/account/family/${encodeURIComponent(id)}`, { method: 'DELETE' })
    },

    async checklist() {
      const result = await request<{ checklist: Record<string, boolean> }>('/account/checklist')
      return result.checklist
    },

    updateChecklist(key: string, completed: boolean) {
      return request<{ item: { itemKey: string; completed: boolean } }>(
        `/account/checklist/${encodeURIComponent(key)}`,
        { method: 'PUT', body: jsonBody({ completed }) },
      )
    },

    chat(message: string, language: 'en' | 'hi' | 'pa', context?: string) {
      return request<{ reply: string; demo: boolean }>('/assistant/chat', {
        method: 'POST',
        body: jsonBody({ message, language, context }),
      })
    },
  }
}

export const api = createApiClient()
export const googleSignInUrl = api.googleSignInUrl

import { createContext, useContext } from 'react'
import type { AirData, Place, User } from './types'

export type AppContextValue = {
  user: User
  logout: () => Promise<void>
  place: Place
  setPlace: (place: Place) => void
  air: AirData | null
  airError: string
  airLoading: boolean
  refreshAir: () => Promise<void>
}

export const AppContext = createContext<AppContextValue | null>(null)

export function useApp() {
  const context = useContext(AppContext)
  if (!context) throw new Error('useApp must be used within the application shell.')
  return context
}

import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useState } from 'react'
import type { PropsWithChildren } from 'react'
import { resolveTheme } from './themePreference'
import type { Theme } from './themePreference'

const STORAGE_KEY = 'breathe-theme'

function getInitialTheme(): Theme {
  let savedTheme: string | null = null
  try {
    savedTheme = localStorage.getItem(STORAGE_KEY)
  } catch { /* Storage can be disabled by the browser. */ }
  const prefersDark = window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false
  return resolveTheme(savedTheme, prefersDark)
}

type ThemeContextValue = {
  theme: Theme
  setTheme: (theme: Theme) => void
}

const ThemeContext = createContext<ThemeContextValue | null>(null)

export function ThemeProvider({ children }: PropsWithChildren) {
  const [theme, setTheme] = useState<Theme>(getInitialTheme)

  useLayoutEffect(() => {
    document.documentElement.dataset.theme = theme
    document.documentElement.style.colorScheme = theme
  }, [theme])

  useEffect(() => {
    if (!window.matchMedia) return
    const preference = window.matchMedia('(prefers-color-scheme: dark)')
    const syncSystemTheme = (event: MediaQueryListEvent) => {
      try {
        const savedTheme = localStorage.getItem(STORAGE_KEY)
        if (savedTheme !== 'light' && savedTheme !== 'dark') {
          setTheme(event.matches ? 'dark' : 'light')
        }
      } catch {
        setTheme(event.matches ? 'dark' : 'light')
      }
    }

    if (typeof preference.addEventListener === 'function') {
      preference.addEventListener('change', syncSystemTheme)
    } else {
      preference.addListener(syncSystemTheme)
    }
    return () => {
      if (typeof preference.removeEventListener === 'function') {
        preference.removeEventListener('change', syncSystemTheme)
      } else {
        preference.removeListener(syncSystemTheme)
      }
    }
  }, [])

  const chooseTheme = useCallback((nextTheme: Theme) => {
    setTheme(nextTheme)
    try {
      localStorage.setItem(STORAGE_KEY, nextTheme)
    } catch {
      // Keep the selected theme active for this session if storage is unavailable.
    }
  }, [])

  const value = useMemo(() => ({ theme, setTheme: chooseTheme }), [theme, chooseTheme])
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}

export function useTheme() {
  const context = useContext(ThemeContext)
  if (!context) throw new Error('useTheme must be used inside ThemeProvider.')
  return context
}

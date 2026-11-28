import { createContext, useCallback, useContext, useLayoutEffect, useMemo, useState } from 'react'
import type { PropsWithChildren } from 'react'
import { resolveLanguage } from './languagePreference'
import type { Language } from './languagePreference'
import { translate } from './translations'

const STORAGE_KEY = 'breathe-language'

function getInitialLanguage(): Language {
  let savedLanguage: string | null = null
  try {
    savedLanguage = localStorage.getItem(STORAGE_KEY)
  } catch { /* Language can still follow the browser setting without storage. */ }
  return resolveLanguage(savedLanguage, navigator.language || 'en')
}

type LanguageContextValue = {
  language: Language
  setLanguage: (language: Language) => void
  t: (source: string) => string
}

const LanguageContext = createContext<LanguageContextValue | null>(null)

export function LanguageProvider({ children }: PropsWithChildren) {
  const [language, setLanguageState] = useState<Language>(getInitialLanguage)

  useLayoutEffect(() => {
    document.documentElement.lang = language
  }, [language])

  const setLanguage = useCallback((nextLanguage: Language) => {
    setLanguageState(nextLanguage)
    try {
      localStorage.setItem(STORAGE_KEY, nextLanguage)
    } catch { /* Keep the selection active for this session if storage is unavailable. */ }
  }, [])

  const t = useCallback((source: string) => translate(language, source), [language])
  const value = useMemo(() => ({ language, setLanguage, t }), [language, setLanguage, t])
  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>
}

export function useLanguage() {
  const context = useContext(LanguageContext)
  if (!context) throw new Error('useLanguage must be used inside LanguageProvider.')
  return context
}

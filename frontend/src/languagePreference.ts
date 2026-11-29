export type Language = 'en' | 'hi'

export function getNextLanguage(language: Language): Language {
  return language === 'en' ? 'hi' : 'en'
}

export function resolveLanguage(savedLanguage: string | null, systemLanguage: string): Language {
  if (savedLanguage === 'en' || savedLanguage === 'hi') return savedLanguage
  return systemLanguage.toLowerCase().startsWith('hi') ? 'hi' : 'en'
}

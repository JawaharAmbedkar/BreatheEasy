import { Languages } from 'lucide-react'
import { useLanguage } from '../language'
import { getNextLanguage } from '../languagePreference'

export function LanguageSelect({ compact = false }: { compact?: boolean }) {
  const { language, setLanguage, t } = useLanguage()

  if (compact) {
    const nextLanguage = getNextLanguage(language)
    const nextLanguageName = nextLanguage === 'hi' ? 'Hindi' : 'English'

    return (
      <button
        className="language-picker language-picker-compact language-toggle"
        type="button"
        aria-label={t(`Switch language to ${nextLanguageName}`)}
        title={t(`Switch language to ${nextLanguageName}`)}
        onClick={() => setLanguage(nextLanguage)}
      >
        <Languages size={16} aria-hidden="true" />
        <span aria-hidden="true">{nextLanguage === 'hi' ? 'हिन्दी' : 'English'}</span>
      </button>
    )
  }

  return (
    <label className="language-picker">
      <Languages size={16} aria-hidden="true" />
      <span className="sr-only">{t('Language')}</span>
      <select
        aria-label={t('Language')}
        value={language}
        onChange={(event) => setLanguage(event.target.value === 'hi' ? 'hi' : 'en')}
      >
        <option value="en">English</option>
        <option value="hi">हिन्दी</option>
      </select>
    </label>
  )
}

import { Moon, Sun } from 'lucide-react'
import { useLanguage } from '../language'
import { useTheme } from '../theme'

export function ThemeToggle({ compact = false }: { compact?: boolean }) {
  const { theme, setTheme } = useTheme()
  const { t } = useLanguage()
  const isDark = theme === 'dark'
  const Icon = isDark ? Sun : Moon

  return (
    <button
      className={`theme-toggle${compact ? ' theme-toggle-compact' : ''}`}
      type="button"
      aria-label={t(isDark ? 'Switch to light theme' : 'Switch to dark theme')}
      aria-pressed={isDark}
      title={t(isDark ? 'Switch to light theme' : 'Switch to dark theme')}
      onClick={() => setTheme(isDark ? 'light' : 'dark')}
    >
      <Icon size={17} aria-hidden="true" />
      {!compact && <span>{t(isDark ? 'Dark' : 'Light')}</span>}
    </button>
  )
}

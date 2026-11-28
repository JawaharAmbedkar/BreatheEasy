import { Moon, Sun } from 'lucide-react'
import { useTheme } from '../theme'

export function ThemeToggle({ compact = false }: { compact?: boolean }) {
  const { theme, setTheme } = useTheme()
  const isDark = theme === 'dark'
  const Icon = isDark ? Sun : Moon

  return (
    <button
      className={`theme-toggle${compact ? ' theme-toggle-compact' : ''}`}
      type="button"
      aria-label="Dark theme"
      aria-pressed={isDark}
      title={`Dark theme ${isDark ? 'on' : 'off'}`}
      onClick={() => setTheme(isDark ? 'light' : 'dark')}
    >
      <Icon size={17} aria-hidden="true" />
      {!compact && <span>{isDark ? 'Dark' : 'Light'}</span>}
    </button>
  )
}

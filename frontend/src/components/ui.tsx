import { AlertCircle, CheckCircle2, RefreshCw, ShieldCheck } from 'lucide-react'
import { motion } from 'framer-motion'
import type { AirData } from '../types'
import { useLanguage } from '../language'

export function PageHeading({ eyebrow, title, description, action }: {
  eyebrow: string
  title: string
  description: string
  action?: React.ReactNode
}) {
  return <motion.div className="page-heading" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }}>
    <div><span className="eyebrow">{eyebrow}</span><h1>{title}</h1><p>{description}</p></div>{action}
  </motion.div>
}

export function Card({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return <section className={`card ${className}`}>{children}</section>
}

export function SectionHeading({ title, note, action }: { title: string; note?: string; action?: React.ReactNode }) {
  return <div className="section-heading"><div><h2>{title}</h2>{note && <p>{note}</p>}</div>{action}</div>
}

export function AqiBadge({ air, compact = false }: { air: AirData; compact?: boolean }) {
  const { t } = useLanguage()
  return <div className={`aqi-badge tone-${air.category.tone} ${compact ? 'aqi-compact' : ''}`}>
    <span className="aqi-label">{t(air.category.label)}</span>
    {!compact && <span className="aqi-scale">{t('US AQI')}</span>}
  </div>
}

export function AirUnavailable({ loading, error, onRetry }: { loading: boolean; error: string; onRetry: () => void }) {
  const { t } = useLanguage()
  return <div className="unavailable">
    <span className="unavailable-icon" aria-hidden="true">{loading ? <RefreshCw className="spin" size={20} /> : <AlertCircle size={20} />}</span>
    <strong role="status" aria-live="polite" aria-atomic="true">{loading ? t('Checking the latest air data…') : t('Live readings are unavailable')}</strong>
    <p role={!loading && error ? 'alert' : undefined}>{loading ? t('We’ll show the current reading as soon as the source responds.') : error || t('Please try again in a moment.')}</p>
    {!loading && <button className="button secondary small" onClick={onRetry}><RefreshCw size={15} /> {t('Try again')}</button>}
  </div>
}

export function DataFootnote({ time, timezone }: { time?: string; timezone?: string }) {
  const { language, t } = useLanguage()
  return <div className="data-footnote"><ShieldCheck size={14} /><span>{t('Live estimates from Open-Meteo')}{time ? ` · ${t('updated')} ${new Date(time).toLocaleTimeString(language === 'hi' ? 'hi-IN' : 'en-IN', { hour: 'numeric', minute: '2-digit', timeZone: timezone })}` : ''}. {t('Not a substitute for official local advisories.')}</span></div>
}

export function EmptyState({ title, children }: { title: string; children: React.ReactNode }) {
  return <div className="empty-state"><CheckCircle2 size={21} /><strong>{title}</strong><p>{children}</p></div>
}

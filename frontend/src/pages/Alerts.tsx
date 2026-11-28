import { useEffect, useMemo, useState } from 'react'
import { AlertTriangle, Bell, Check, ChevronRight, CircleCheck, ExternalLink, ShieldCheck, Wind } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useApp } from '../context'
import { AirUnavailable, Card, PageHeading } from '../components/ui'
import { useLanguage } from '../language'

type AirAlert = { id: string; level: 'high' | 'moderate' | 'info'; title: string; body: string; action: string }

function getAlerts(aqi: number): AirAlert[] {
  const items: AirAlert[] = []
  if (aqi > 300) items.push({ id: 'aqi-hazardous', level: 'high', title: 'Very high pollution reading', body: 'The current estimate is in the hazardous range. Avoid outdoor exertion, keep children and sensitive people away from polluted outdoor spaces, and check official local guidance.', action: 'View daily planner' })
  else if (aqi > 200) items.push({ id: 'aqi-very-unhealthy', level: 'high', title: 'Air quality is very unhealthy', body: 'Consider postponing strenuous outdoor activity. Reduce time near busy roads and follow local authority notices.', action: 'Plan a gentler day' })
  else if (aqi > 150) items.push({ id: 'aqi-unhealthy', level: 'high', title: 'Air quality is unhealthy', body: 'Keep outdoor exertion lighter and consider indoor alternatives, especially for children and sensitive family members.', action: 'See practical routines' })
  else if (aqi > 100) items.push({ id: 'aqi-sensitive', level: 'moderate', title: 'Extra care for sensitive groups', body: 'People who are more sensitive to air pollution may want to reduce prolonged outdoor exertion and check conditions again later.', action: 'Review family guidance' })
  else items.push({ id: 'aqi-clear', level: 'info', title: 'No elevated-AQI alert right now', body: 'This reading does not trigger an elevated alert. Conditions can change, so check again before outdoor plans.', action: 'Review live air' })
  return items
}

export default function Alerts() {
  const { air, airError, airLoading, refreshAir, place } = useApp()
  const { t } = useLanguage()
  const alertKey = `breathe-dismissed:${place.latitude}:${place.longitude}:${new Date().toISOString().slice(0, 10)}`
  const [dismissed, setDismissed] = useState(() => localStorage.getItem(alertKey) === 'true')
  useEffect(() => setDismissed(localStorage.getItem(alertKey) === 'true'), [alertKey])
  const alerts = useMemo(() => air ? getAlerts(air.current.aqi) : [], [air])
  const trendAlert = useMemo(() => {
    if (!air || air.history.length < 7) return null
    const earlier = air.history[air.history.length - 7]?.aqi
    const current = air.current.aqi
    if (Number.isFinite(earlier) && current - earlier >= 25) return {
      id: 'aqi-rising',
      level: 'moderate' as const,
      title: 'The recent trend is rising',
      body: `AQI is about ${Math.round(current - earlier)} points higher than roughly six readings ago. Keep an eye on the next update; hourly values can vary.`,
      action: 'Check the live trend',
    }
    return null
  }, [air])
  const allAlerts = [...alerts, ...(trendAlert ? [trendAlert] : [])]
  function dismiss() {
    localStorage.setItem(alertKey, 'true')
    setDismissed(true)
  }

  return <div className="page-stack">
    <PageHeading eyebrow={t('IN-APP NOTES, GROUNDED IN LIVE DATA')} title={t('A calmer heads-up.')} description={t('Alerts are created from the selected location’s live reading and recent hourly trend. We don’t send push alerts or claim to monitor continuously.')} action={air && <span className="alerts-location"><Wind size={14} /> {place.name}</span>} />
    {!air ? <Card><AirUnavailable loading={airLoading} error={airError} onRetry={() => void refreshAir()} /></Card> : <>
      <div className="alerts-summary">      <span className="alerts-summary-icon"><Bell size={20} /></span><div><span className="eyebrow">{t('CURRENT READING')}</span><strong>US AQI {air.current.aqi} · {t(air.category.label)}</strong><p>{t('Updated')} {new Date(air.fetchedAt).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', timeZone: air.timezone })}. {t('This is a point-in-time estimate, not a forecast.')}</p></div><span className="alerts-summary-value">{allAlerts.length}</span></div>
      <div className="alerts-grid">
        <div className="alert-list">{dismissed ? <Card className="dismissed-card"><CircleCheck size={22} /><strong>{t('Today’s alert notes are dismissed')}</strong><p>{t('You can bring them back if you want to review the latest guidance.')}</p><button className="button outline small" onClick={() => { localStorage.removeItem(alertKey); setDismissed(false) }}>{t('Show notes again')}</button></Card> :
          allAlerts.map((item) => <Card className={`alert-card alert-${item.level}`} key={item.id}><div className="alert-icon">{item.level === 'high' ? <AlertTriangle size={18} /> : item.level === 'moderate' ? <Bell size={18} /> : <CircleCheck size={18} />}</div><div className="alert-content"><span className="alert-kind">{t(item.level === 'high' ? 'ACTION SUGGESTED' : item.level === 'moderate' ? 'KEEP AN EYE ON IT' : 'AIR NOTE')}</span><h2>{t(item.title)}</h2><p>{t(item.body)}</p><Link to={item.id.includes('rising') ? '/live' : '/planner'}>{t(item.action)}<ChevronRight size={15} /></Link></div></Card>)}
          {!dismissed && <button className="dismiss-alerts" onClick={dismiss}><Check size={15} /> {t('Mark today’s notes as seen')}</button>}
        </div>
        <aside className="alerts-aside"><Card className="alert-help"><span className="alert-help-icon"><ShieldCheck size={20} /></span><span className="eyebrow">{t('WHAT THESE NOTES ARE')}</span><h2>{t('Helpful nudges, not emergency alerts.')}</h2><p>{t('Readings are estimates and may lag local conditions. Follow official local advisories for decisions, especially during severe pollution episodes.')}</p><a href="https://cpcb.nic.in/" target="_blank" rel="noreferrer">{t('Visit CPCB')} <ExternalLink size={13} /></a></Card><Card className="alert-help soft-alert"><span className="eyebrow">{t('YOUR NEXT SMALL STEP')}</span><h2>{t('Check the trend before you leave.')}</h2><p>{t('Conditions vary by neighbourhood and time. A fresh reading is more useful than yesterday’s plan.')}</p><Link to="/live">{t('Open live air quality')} <ChevronRight size={15} /></Link></Card></aside>
      </div>
      <div className="health-note"><ShieldCheck size={16} /> {t('These notes are generated only when you open this app. They do not replace local emergency warnings.')}</div>
    </>}
  </div>
}

import { useEffect, useMemo, useState } from 'react'
import {
  AlertTriangle,
  Bell,
  Check,
  ChevronRight,
  CircleCheck,
  ExternalLink,
  ShieldCheck,
  Wind,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { AirUnavailable, Card, PageHeading } from '../components/ui'
import { useApp } from '../context'
import { useLanguage } from '../language'
import type { AirData } from '../types'

type AlertLevel = 'high' | 'moderate' | 'info'

type AirAlert = {
  id: string
  level: AlertLevel
  title: string
  body: string
  action: string
  destination: '/live' | '/planner'
}

const aqiAlertBands: Array<{ above: number; alert: AirAlert }> = [
  {
    above: 300,
    alert: {
      id: 'aqi-hazardous',
      level: 'high',
      title: 'Very high pollution reading',
      body: 'The current estimate is in the hazardous range. Avoid outdoor exertion, keep children and sensitive people away from polluted outdoor spaces, and check official local guidance.',
      action: 'View daily planner',
      destination: '/planner',
    },
  },
  {
    above: 200,
    alert: {
      id: 'aqi-very-unhealthy',
      level: 'high',
      title: 'Air quality is very unhealthy',
      body: 'Consider postponing strenuous outdoor activity. Reduce time near busy roads and follow local authority notices.',
      action: 'Plan a gentler day',
      destination: '/planner',
    },
  },
  {
    above: 150,
    alert: {
      id: 'aqi-unhealthy',
      level: 'high',
      title: 'Air quality is unhealthy',
      body: 'Keep outdoor exertion lighter and consider indoor alternatives, especially for children and sensitive family members.',
      action: 'See practical routines',
      destination: '/planner',
    },
  },
  {
    above: 100,
    alert: {
      id: 'aqi-sensitive',
      level: 'moderate',
      title: 'Extra care for sensitive groups',
      body: 'People who are more sensitive to air pollution may want to reduce prolonged outdoor exertion and check conditions again later.',
      action: 'Review family guidance',
      destination: '/planner',
    },
  },
]

const defaultAqiAlert: AirAlert = {
  id: 'aqi-clear',
  level: 'info',
  title: 'No elevated-AQI alert right now',
  body: 'This reading does not trigger an elevated alert. Conditions can change, so check again before outdoor plans.',
  action: 'Review live air',
  destination: '/live',
}

function getAqiAlert(aqi: number): AirAlert {
  return aqiAlertBands.find(({ above }) => aqi > above)?.alert ?? defaultAqiAlert
}

function getTrendAlert(air: AirData): AirAlert | null {
  const readingsAgo = 6
  const previousReading = air.history[air.history.length - readingsAgo - 1]?.aqi
  const increase = air.current.aqi - (previousReading ?? air.current.aqi)

  if (air.history.length <= readingsAgo || !Number.isFinite(previousReading) || increase < 25) {
    return null
  }

  return {
    id: 'aqi-rising',
    level: 'moderate',
    title: 'The recent trend is rising',
    body: `AQI is about ${Math.round(increase)} points higher than roughly six readings ago. Keep an eye on the next update; hourly values can vary.`,
    action: 'Check the live trend',
    destination: '/live',
  }
}

function getAlertIcon(level: AlertLevel) {
  if (level === 'high') return <AlertTriangle size={18} aria-hidden="true" />
  if (level === 'moderate') return <Bell size={18} aria-hidden="true" />
  return <CircleCheck size={18} aria-hidden="true" />
}

function getAlertLabel(level: AlertLevel): string {
  if (level === 'high') return 'ACTION SUGGESTED'
  if (level === 'moderate') return 'KEEP AN EYE ON IT'
  return 'AIR NOTE'
}

function AlertCard({ alert }: { alert: AirAlert }) {
  const { t } = useLanguage()

  return (
    <Card className={`alert-card alert-${alert.level}`}>
      <div className="alert-icon">{getAlertIcon(alert.level)}</div>
      <div className="alert-content">
        <span className="alert-kind">{t(getAlertLabel(alert.level))}</span>
        <h2>{t(alert.title)}</h2>
        <p>{t(alert.body)}</p>
        <Link to={alert.destination}>
          {t(alert.action)}
          <ChevronRight size={15} aria-hidden="true" />
        </Link>
      </div>
    </Card>
  )
}

function AlertsAside() {
  const { t } = useLanguage()

  return (
    <aside className="alerts-aside">
      <Card className="alert-help">
        <span className="alert-help-icon"><ShieldCheck size={20} aria-hidden="true" /></span>
        <span className="eyebrow">{t('WHAT THESE NOTES ARE')}</span>
        <h2>{t('Helpful nudges, not emergency alerts.')}</h2>
        <p>{t('Readings are estimates and may lag local conditions. Follow official local advisories for decisions, especially during severe pollution episodes.')}</p>
        <a href="https://cpcb.nic.in/" target="_blank" rel="noreferrer">
          {t('Visit CPCB')} <ExternalLink size={13} aria-hidden="true" />
        </a>
      </Card>

      <Card className="alert-help soft-alert">
        <span className="eyebrow">{t('YOUR NEXT SMALL STEP')}</span>
        <h2>{t('Check the trend before you leave.')}</h2>
        <p>{t('Conditions vary by neighbourhood and time. A fresh reading is more useful than yesterday’s plan.')}</p>
        <Link to="/live">
          {t('Open live air quality')} <ChevronRight size={15} aria-hidden="true" />
        </Link>
      </Card>
    </aside>
  )
}

export default function Alerts() {
  const { air, airError, airLoading, refreshAir, place } = useApp()
  const { t } = useLanguage()
  const alertKey = `breathe-dismissed:${place.latitude}:${place.longitude}:${new Date().toISOString().slice(0, 10)}`
  const [dismissed, setDismissed] = useState(() => localStorage.getItem(alertKey) === 'true')

  useEffect(() => {
    setDismissed(localStorage.getItem(alertKey) === 'true')
  }, [alertKey])

  const alerts = useMemo(() => {
    if (!air) return []
    return [getAqiAlert(air.current.aqi), getTrendAlert(air)].filter((alert): alert is AirAlert => alert !== null)
  }, [air])

  function dismissAlerts() {
    localStorage.setItem(alertKey, 'true')
    setDismissed(true)
  }

  function restoreAlerts() {
    localStorage.removeItem(alertKey)
    setDismissed(false)
  }

  return (
    <div className="page-stack">
      <PageHeading
        eyebrow={t('IN-APP NOTES, GROUNDED IN LIVE DATA')}
        title={t('A calmer heads-up.')}
        description={t('Alerts are created from the selected location’s live reading and recent hourly trend. We don’t send push alerts or claim to monitor continuously.')}
        action={air && <span className="alerts-location"><Wind size={14} aria-hidden="true" /> {place.name}</span>}
      />

      {!air ? (
        <Card>
          <AirUnavailable loading={airLoading} error={airError} onRetry={() => void refreshAir()} />
        </Card>
      ) : (
        <>
          <div className="alerts-summary">
            <span className="alerts-summary-icon"><Bell size={20} aria-hidden="true" /></span>
            <div>
              <span className="eyebrow">{t('CURRENT READING')}</span>
              <strong>US AQI {air.current.aqi} · {t(air.category.label)}</strong>
              <p>
                {t('Updated')} {new Date(air.fetchedAt).toLocaleTimeString('en-IN', {
                  hour: 'numeric',
                  minute: '2-digit',
                  timeZone: air.timezone,
                })}. {t('This is a point-in-time estimate, not a forecast.')}
              </p>
            </div>
            <span className="alerts-summary-value">{alerts.length}</span>
          </div>

          <div className="alerts-grid">
            <div className="alert-list">
              {dismissed ? (
                <Card className="dismissed-card">
                  <CircleCheck size={22} aria-hidden="true" />
                  <strong>{t('Today’s alert notes are dismissed')}</strong>
                  <p>{t('You can bring them back if you want to review the latest guidance.')}</p>
                  <button className="button outline small" onClick={restoreAlerts}>
                    {t('Show notes again')}
                  </button>
                </Card>
              ) : (
                <>
                  {alerts.map((alert) => <AlertCard alert={alert} key={alert.id} />)}
                  <button className="dismiss-alerts" onClick={dismissAlerts}>
                    <Check size={15} aria-hidden="true" /> {t('Mark today’s notes as seen')}
                  </button>
                </>
              )}
            </div>

            <AlertsAside />
          </div>

          <div className="health-note">
            <ShieldCheck size={16} aria-hidden="true" />
            {t('These notes are generated only when you open this app. They do not replace local emergency warnings.')}
          </div>
        </>
      )}
    </div>
  )
}

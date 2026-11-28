import { useEffect, useMemo, useState } from 'react'
import { CheckCircle2, Clock3, Dumbbell, School, ShieldCheck, Sun, Wind } from 'lucide-react'
import { useApp } from '../context'
import { useLanguage } from '../language'
import { api } from '../api'
import type { FamilyMember } from '../types'
import { AirUnavailable, Card, PageHeading } from '../components/ui'

export default function Planner() {
  const { air, airError, airLoading, refreshAir, place } = useApp()
  const { t } = useLanguage()
  const [family, setFamily] = useState<FamilyMember[]>([])
  const [familyError, setFamilyError] = useState('')
  useEffect(() => {
    api.family().then(setFamily).catch((error) => setFamilyError(error instanceof Error ? error.message : 'Family preferences are unavailable.'))
  }, [])
  const level = air?.current.aqi ?? null
  const outdoorSafe = level !== null && level <= 100
  const sensitiveProfiles = family.filter((member) => (
    ['under-5', '5-12', '65+'].includes(member.ageBand) || member.sensitivities.length > 0
  ))
  const schedule = useMemo(() => [
    { time: 'Before heading out', title: 'Check the latest local reading', text: 'AQI can change through the day. Check again before school drop-off, errands, or outdoor exercise.', icon: Clock3, status: 'Start here' },
    { time: 'School & commute', title: outdoorSafe ? 'Keep the usual routine, with a quick check' : 'Keep outdoor waits short', text: outdoorSafe ? 'Use the normal route and avoid waiting beside idling traffic.' : 'For children and sensitive family members, reduce time near busy roads and consider indoor waiting where possible.', icon: School, status: outdoorSafe ? 'Routine' : 'Take care' },
    { time: 'Movement', title: outdoorSafe ? 'Choose a comfortable pace' : 'Move vigorous exercise indoors', text: outdoorSafe ? 'Keep activity comfortable and choose parks or quieter streets over traffic corridors.' : 'Try a gentle indoor stretch or mobility break instead of outdoor exertion.', icon: Dumbbell, status: outdoorSafe ? 'Flexible' : 'Indoors' },
    { time: 'At home', title: 'Ventilate when conditions allow', text: 'Open windows briefly when outdoor air is cleaner; keep them closed during nearby smoke, dust, or high pollution.', icon: Wind, status: 'As needed' },
  ], [outdoorSafe])

  return <div className="page-stack">
    <PageHeading eyebrow={t('A PLAN THAT BENDS WITH THE AIR')} title={t('Build a gentler day.')} description={`A simple routine for ${place.name}, based on current conditions—not a fixed promise about a “safe” hour.`} />
    {air && <div className={`planner-air-strip tone-bg-${air.category.tone}`}><div><span className="eyebrow">{t('CURRENT LOCAL READING')}</span><strong>{air.current.aqi} <small>{t('US AQI')}</small></strong></div><div><b>{t(air.category.label)}</b><span>{t(air.category.advice)}</span></div></div>}
    {!air && <Card><AirUnavailable loading={airLoading} error={airError} onRetry={() => void refreshAir()} /></Card>}
    <div className="planner-layout"><Card className="schedule-card"><div className="section-heading"><div><span className="eyebrow">{t('YOUR DAY, IN SMALL STEPS')}</span><h2>{t('Everyday rhythm')}</h2><p>{t('Use this as a flexible guide, not a medical instruction.')}</p></div><Sun className="section-mark" size={21} /></div>
      <div className="schedule-list">{schedule.map(({ time, title, text, icon: Icon, status }, index) => <article className="schedule-item" key={time}><div className="schedule-time"><span>{t(time)}</span><i className={index === schedule.length - 1 ? 'last' : ''} /></div><div className="schedule-icon"><Icon size={18} /></div><div className="schedule-copy"><div><h3>{t(title)}</h3><span className="routine-status">{t(status)}</span></div><p>{t(text)}</p></div></article>)}</div>
    </Card>
    <Card className="planner-side"><span className="planner-shield"><ShieldCheck size={21} /></span><span className="eyebrow">{t('A NOTE ON TIMING')}</span><h2>{t('There isn’t one “safe hour” for every city.')}</h2><p>{t('Pollution changes with weather, traffic, and local sources. Use the live reading for the time you plan to go out, and follow official local advisories.')}</p>    <div className="planner-tip"><CheckCircle2 size={16} /><span>{t('When air quality is poor, indoor movement is a useful alternative—not a missed day.')}</span></div>
    {familyError && <p className="family-plan-error" role="status">{familyError}</p>}
    {!familyError && family.length > 0 && <div className="family-plan-note"><ShieldCheck size={15} /><span>{sensitiveProfiles.length ? `Your saved household notes include ${sensitiveProfiles.length} profile${sensitiveProfiles.length === 1 ? '' : 's'} that may benefit from extra care on poor-air days.` : 'Your saved family profiles are included in this household plan.'} Individual needs vary; follow personal clinical advice.</span></div>}
    <div className="health-note">{t('If anyone has symptoms or a respiratory condition, use their clinician’s advice for personal decisions.')}</div></Card></div>
    <Card className="school-note"><School size={18} /><div><strong>{t('School routine, minus the rush')}</strong><p>{t('Check school and local authority notices on severe-air days. Keep outdoor waits brief and avoid idling at pickup points.')}</p></div></Card>
  </div>
}

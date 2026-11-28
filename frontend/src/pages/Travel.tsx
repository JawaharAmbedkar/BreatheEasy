import { useState } from 'react'
import type { FormEvent } from 'react'
import { CarFront, Check, Clock3, Footprints, Leaf, MapPin, ShieldCheck, TrainFront } from 'lucide-react'
import { useApp } from '../context'
import { Card, PageHeading } from '../components/ui'
import { useLanguage } from '../language'

const travelModes = [
  { id: 'transit', label: 'Public transport', icon: TrainFront, detail: 'Metro, bus, or rail where practical', tip: 'Check the latest service updates, keep a little buffer for transfers, and wait away from idling traffic.' },
  { id: 'carpool', label: 'Share a ride', icon: CarFront, detail: 'Combine trips with someone you trust', tip: 'Agree on pickup points in advance, keep the cabin smoke-free, and avoid unnecessary idling.' },
  { id: 'walk', label: 'Walk or cycle', icon: Footprints, detail: 'For short journeys when conditions suit', tip: 'Choose quieter streets and a comfortable pace. If AQI is poor, consider a different mode.' },
]

export default function Travel() {
  const { air, place } = useApp()
  const { t } = useLanguage()
  const [origin, setOrigin] = useState('')
  const [destination, setDestination] = useState('')
  const [mode, setMode] = useState('transit')
  const [planned, setPlanned] = useState(false)
  const selectedMode = travelModes.find((item) => item.id === mode)!
  const airPoor = (air?.current.aqi ?? 0) > 150

  function submit(event: FormEvent) {
    event.preventDefault()
    setPlanned(true)
  }

  return <div className="page-stack">
    <PageHeading eyebrow={t('LOWER-EMISSION, LOWER-STRESS ROUTINES')} title={t('Make the journey gentler.')} description={t('Plan a practical trip with fewer unnecessary car journeys. When pollution is severe, put personal exposure and safety ahead of the lowest-emission option.')} />
    <div className={`travel-condition ${airPoor ? 'condition-warn' : ''}`}><span className="travel-condition-icon">{airPoor ? <ShieldCheck size={18} /> : <Leaf size={18} />}</span>
      <div><strong>{air ? `${t(air.category.label)} ${t('air in')} ${place.name} · US AQI ${air.current.aqi}` : `${t('Live conditions for')} ${place.name} ${t('are unavailable')}`}</strong><p>{airPoor ? t('For this reading, reduce outdoor exertion and favor a suitable indoor or enclosed option where possible. Do not trade away personal safety to minimize emissions.') : t('For the latest conditions, check the reading again before leaving. Choose the option that fits your route, time, and comfort.')}</p></div>
    </div>
    <div className="travel-layout"><Card className="trip-form-card"><div className="section-heading"><div><span className="eyebrow">{t('YOUR NEXT JOURNEY')}</span><h2>{t('A small plan goes far')}</h2><p>{t('No route tracking or location history is stored.')}</p></div><MapPin size={20} className="section-mark" /></div>
      <form className="form-stack" onSubmit={submit}>
        <label>{t('Starting area')}<input value={origin} onChange={(event) => { setOrigin(event.target.value); setPlanned(false) }} placeholder={t('e.g. Home or neighbourhood')} maxLength={70} /></label>
        <label>{t('Where to?')}<input required value={destination} onChange={(event) => { setDestination(event.target.value); setPlanned(false) }} placeholder={t('e.g. School, office, market')} maxLength={70} /></label>
        <fieldset><legend>{t('What works best for this trip?')}</legend><div className="mode-options">{travelModes.map(({ id, label, icon: Icon, detail }) => <button type="button" aria-pressed={mode === id} className={`mode-option ${mode === id ? 'mode-selected' : ''}`} key={id} onClick={() => { setMode(id); setPlanned(false) }}><Icon size={18} aria-hidden="true" /><span><strong>{t(label)}</strong><small>{t(detail)}</small></span>{mode === id && <Check size={15} aria-hidden="true" />}</button>)}</div></fieldset>
        <button className="button primary wide" type="submit">{t('Build my trip note')} <Check size={16} /></button>
      </form>
    </Card>
    <Card className="travel-advice-card"><span className="eyebrow">{t('A THOUGHTFUL DEFAULT')}</span><div className="mode-feature-icon"><selectedMode.icon size={21} /></div><h2>{t(selectedMode.label)}</h2><p>{t(selectedMode.tip)}</p>
      {planned && <div className="trip-result" role="status"><span className="trip-result-icon"><Check size={16} /></span><div><strong>{t('Your trip note is ready')}</strong><p>{origin.trim() || t('Your starting area')} → {destination.trim()}<br />{t('Mode:')} {t(selectedMode.label)}. {t('Check live conditions and local service notices before you go.')}</p></div></div>}
      <div className="travel-safety"><ShieldCheck size={17} /><span><strong>{t('Keep safety first.')}</strong> {t('Avoid walking or cycling beside heavy traffic during poor-air episodes; consider enclosed transport or delaying a non-essential trip if practical.')}</span></div>
      <div className="travel-note"><Clock3 size={15} />{t('Combine errands when convenient, but don’t rush or take an unfamiliar route just to save a trip.')}</div>
    </Card></div>
    <div className="health-note">{t('This planner does not calculate routes or emissions. It offers general choices; actual conditions and transport availability vary.')}</div>
  </div>
}

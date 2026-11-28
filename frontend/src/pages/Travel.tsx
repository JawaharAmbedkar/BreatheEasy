import { useState } from 'react'
import type { FormEvent } from 'react'
import { CarFront, Check, Clock3, Footprints, Leaf, MapPin, ShieldCheck, TrainFront } from 'lucide-react'
import { useApp } from '../context'
import { Card, PageHeading } from '../components/ui'

const travelModes = [
  { id: 'transit', label: 'Public transport', icon: TrainFront, detail: 'Metro, bus, or rail where practical', tip: 'Check the latest service updates, keep a little buffer for transfers, and wait away from idling traffic.' },
  { id: 'carpool', label: 'Share a ride', icon: CarFront, detail: 'Combine trips with someone you trust', tip: 'Agree on pickup points in advance, keep the cabin smoke-free, and avoid unnecessary idling.' },
  { id: 'walk', label: 'Walk or cycle', icon: Footprints, detail: 'For short journeys when conditions suit', tip: 'Choose quieter streets and a comfortable pace. If AQI is poor, consider a different mode.' },
]

export default function Travel() {
  const { air, place } = useApp()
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
    <PageHeading eyebrow="LOWER-EMISSION, LOWER-STRESS ROUTINES" title="Make the journey gentler." description="Plan a practical trip with fewer unnecessary car journeys. When pollution is severe, put personal exposure and safety ahead of the lowest-emission option." />
    <div className={`travel-condition ${airPoor ? 'condition-warn' : ''}`}><span className="travel-condition-icon">{airPoor ? <ShieldCheck size={18} /> : <Leaf size={18} />}</span>
      <div><strong>{air ? `${air.category.label} air in ${place.name} · US AQI ${air.current.aqi}` : `Live conditions for ${place.name} are unavailable`}</strong><p>{airPoor ? 'For this reading, reduce outdoor exertion and favor a suitable indoor or enclosed option where possible. Do not trade away personal safety to minimize emissions.' : 'For the latest conditions, check the reading again before leaving. Choose the option that fits your route, time, and comfort.'}</p></div>
    </div>
    <div className="travel-layout"><Card className="trip-form-card"><div className="section-heading"><div><span className="eyebrow">YOUR NEXT JOURNEY</span><h2>A small plan goes far</h2><p>No route tracking or location history is stored.</p></div><MapPin size={20} className="section-mark" /></div>
      <form className="form-stack" onSubmit={submit}>
        <label>Starting area<input value={origin} onChange={(event) => { setOrigin(event.target.value); setPlanned(false) }} placeholder="e.g. Home or neighbourhood" maxLength={70} /></label>
        <label>Where to?<input required value={destination} onChange={(event) => { setDestination(event.target.value); setPlanned(false) }} placeholder="e.g. School, office, market" maxLength={70} /></label>
        <fieldset><legend>What works best for this trip?</legend><div className="mode-options">{travelModes.map(({ id, label, icon: Icon, detail }) => <button type="button" aria-pressed={mode === id} className={`mode-option ${mode === id ? 'mode-selected' : ''}`} key={id} onClick={() => { setMode(id); setPlanned(false) }}><Icon size={18} aria-hidden="true" /><span><strong>{label}</strong><small>{detail}</small></span>{mode === id && <Check size={15} aria-hidden="true" />}</button>)}</div></fieldset>
        <button className="button primary wide" type="submit">Build my trip note <Check size={16} /></button>
      </form>
    </Card>
    <Card className="travel-advice-card"><span className="eyebrow">A THOUGHTFUL DEFAULT</span><div className="mode-feature-icon"><selectedMode.icon size={21} /></div><h2>{selectedMode.label}</h2><p>{selectedMode.tip}</p>
      {planned && <div className="trip-result" role="status"><span className="trip-result-icon"><Check size={16} /></span><div><strong>Your trip note is ready</strong><p>{origin.trim() || 'Your starting area'} → {destination.trim()}<br />Mode: {selectedMode.label}. Check live conditions and local service notices before you go.</p></div></div>}
      <div className="travel-safety"><ShieldCheck size={17} /><span><strong>Keep safety first.</strong> Avoid walking or cycling beside heavy traffic during poor-air episodes; consider enclosed transport or delaying a non-essential trip if practical.</span></div>
      <div className="travel-note"><Clock3 size={15} />Combine errands when convenient, but don’t rush or take an unfamiliar route just to save a trip.</div>
    </Card></div>
    <div className="health-note">This planner does not calculate routes or emissions. It offers general choices; actual conditions and transport availability vary.</div>
  </div>
}

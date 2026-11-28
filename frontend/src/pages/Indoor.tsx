import { useEffect, useState } from 'react'
import { Check, CircleHelp, CookingPot, DoorOpen, House, ShieldCheck, Sparkles, ToyBrick, Wind } from 'lucide-react'
import { api } from '../api'
import { Card, PageHeading } from '../components/ui'
import { useLanguage } from '../language'

const rooms = [
  {
    name: 'Bedroom', icon: DoorOpen, color: 'sage',
    tips: ['Keep windows closed when outdoor pollution is high; ventilate briefly when it improves.', 'Wash bedding regularly and damp-dust surfaces instead of dry sweeping.'],
    tasks: [{ key: 'bedroom-windows', label: 'Check window seals and close gaps during smoky hours' }, { key: 'bedroom-wash', label: 'Wash bedding and damp-dust surfaces this week' }],
  },
  {
    name: 'Kitchen', icon: CookingPot, color: 'peach',
    tips: ['Use an exhaust fan that vents outdoors while cooking, if available.', 'Avoid burning incense or candles; never idle a vehicle near open windows.'],
    tasks: [{ key: 'kitchen-exhaust', label: 'Run the exhaust fan while cooking' }, { key: 'kitchen-clean', label: 'Clean the exhaust filter when cool' }],
  },
  {
    name: 'Living room', icon: House, color: 'blue',
    tips: ['Damp-wipe floors and high-touch surfaces to pick up settled dust.', 'Keep shoes near the entrance and reduce indoor smoking and burning.'],
    tasks: [{ key: 'living-dust', label: 'Damp-wipe floors and surfaces' }, { key: 'living-shoes', label: 'Leave outdoor shoes by the entrance' }],
  },
  {
    name: 'Children’s room', icon: ToyBrick, color: 'lilac',
    tips: ['Wash soft toys and bedding regularly; keep plush toys off the bed when not in use.', 'Keep outdoor play flexible and check current readings before leaving.'],
    tasks: [{ key: 'child-bedroom-soft-toys', label: 'Wash soft toys and bed linen' }, { key: 'child-outdoor-mask', label: 'Check local guidance before outdoor play' }],
  },
]

export default function Indoor() {
  const { t } = useLanguage()
  const [checked, setChecked] = useState<Record<string, boolean>>({})
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [savingKey, setSavingKey] = useState('')

  useEffect(() => {
    api.checklist().then(setChecked).catch((problem) => setError(problem instanceof Error ? problem.message : 'Could not load your checklist.')).finally(() => setLoading(false))
  }, [])

  async function toggle(key: string) {
    const next = !checked[key]
    setChecked((previous) => ({ ...previous, [key]: next }))
    setSavingKey(key); setError('')
    try { await api.updateChecklist(key, next) }
    catch (problem) {
      setChecked((previous) => ({ ...previous, [key]: !next }))
      setError(problem instanceof Error ? problem.message : 'Could not save your checklist.')
    } finally { setSavingKey('') }
  }

  const total = rooms.reduce((sum, room) => sum + room.tasks.length, 0)
  const done = Object.values(checked).filter(Boolean).length
  return <div className="page-stack">
    <PageHeading eyebrow={t('PRACTICAL, LOW-COST CHANGES')} title={t('A little fresher, room by room.')} description={t('Start with the changes that cost nothing. These habits can reduce common indoor pollution sources but can’t guarantee clean air.')} action={<div className="progress-pill"><span>{done}/{total}</span> {t('checked')}</div>} />
    {error && <div role="alert" className="error-banner">{error}</div>}
    {loading && <div className="inline-loading" role="status" aria-live="polite">Loading your saved checklist…</div>}
    <div className="room-grid">{rooms.map(({ name, icon: Icon, color, tips, tasks }) => <Card className="room-card" key={name}>
      <div className="room-head"><span className={`room-icon room-${color}`}><Icon size={19} /></span><div><span className="eyebrow">{t('ROOM GUIDE')}</span><h2>{t(name)}</h2></div></div>
      <ul className="room-tips">{tips.map((tip) => <li key={tip}><Sparkles size={14} />{t(tip)}</li>)}</ul>
      <div className="checklist-block"><span className="checklist-label">{t('YOUR CHECKLIST')}</span>{tasks.map((task) => <label className={`check-item ${checked[task.key] ? 'checked' : ''}`} key={task.key}>
        <input type="checkbox" checked={Boolean(checked[task.key])} disabled={loading || savingKey === task.key} onChange={() => void toggle(task.key)} />
        <span className="custom-check"><Check size={13} /></span><span>{t(task.label)}</span>
      </label>)}</div>
    </Card>)}</div>
    <div className="affordable-grid"><Card className="affordable-card"><span className="affordable-icon"><Wind size={19} /></span><span className="eyebrow">{t('LOW OR NO COST')}</span><h3>{t('Try these first')}</h3><p>{t('Use a damp cloth, avoid indoor smoke and burning, and keep cooking fumes moving outdoors where possible.')}</p></Card>
      <Card className="affordable-card"><span className="affordable-icon blue"><ShieldCheck size={19} /></span><span className="eyebrow">{t('IF YOU’RE CONSIDERING A DEVICE')}</span><h3>{t('Choose for your room')}</h3><p>{t('Check clean-air delivery rate, room size, filter replacement cost, and whether the device avoids ozone. Follow manufacturer guidance.')}</p></Card>
      <Card className="affordable-card"><span className="affordable-icon warm"><CircleHelp size={19} /></span><span className="eyebrow">{t('KEEP IT REAL')}</span><h3>{t('Plants aren’t a purifier')}</h3><p>{t('Houseplants can be lovely, but they do not replace ventilation decisions, source control, or a correctly sized air cleaner.')}</p></Card></div>
    <div className="health-note"><ShieldCheck size={16} /> {t('These are general home tips, not a substitute for clinical or local public-health guidance.')}</div>
  </div>
}

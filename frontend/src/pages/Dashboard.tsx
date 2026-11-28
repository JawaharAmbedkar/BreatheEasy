import { Activity, ArrowRight, Clock3, CloudSun, Droplets, HeartPulse, Wind } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { useApp } from '../context'
import { AirUnavailable, AqiBadge, Card, DataFootnote, PageHeading } from '../components/ui'

const healthyRoutine = [
  { icon: Clock3, title: 'Choose your outdoor window', text: 'Check the current AQI again before heading out—conditions can shift through the day.' },
  { icon: HeartPulse, title: 'Keep movement gentle', text: 'When pollution is elevated, move vigorous workouts indoors and take breaks.' },
  { icon: Wind, title: 'Give your home a reset', text: 'Ventilate briefly when outside air improves; avoid smoke, incense, and heavy frying.' },
]

export default function Dashboard() {
  const { air, airError, airLoading, refreshAir, place } = useApp()
  return <div className="page-stack">
    <PageHeading eyebrow="A LITTLE MORE CLARITY, EVERY DAY" title="Good day, breathe easy." description={`Here’s a practical look at the air around ${place.name}—and what your family can do next.`} />
    {!air ? <Card className="air-empty"><AirUnavailable loading={airLoading} error={airError} onRetry={() => void refreshAir()} /></Card> : <>
      <section className={`hero-air tone-bg-${air.category.tone}`}>
        <div className="hero-air-copy"><span className="hero-overline"><span className="live-dot" /> LIVE AIR QUALITY · {place.name.toUpperCase()}</span>
          <div className="hero-value-row"><strong>{air.current.aqi}</strong><span>US AQI</span></div>
          <AqiBadge air={air} />
          <p>{air.category.advice}</p>
          <Link className="button primary" to="/live">Explore live air <ArrowRight size={16} /></Link>
        </div>
        <div className="hero-stats">
          <div><span><Activity size={16} /> PM2.5</span><strong>{air.current.pm25.toFixed(1)} <small>µg/m³</small></strong></div>
          <div><span><Wind size={16} /> PM10</span><strong>{air.current.pm10.toFixed(1)} <small>µg/m³</small></strong></div>
          <div><span><CloudSun size={16} /> Temperature</span><strong>{Math.round(air.weather.temperatureC)}<small>°C</small></strong></div>
          <div><span><Droplets size={16} /> Humidity</span><strong>{Math.round(air.weather.humidity)}<small>%</small></strong></div>
        </div>
      </section>
      <div className="dashboard-grid">
        <Card className="trend-card">
          <div className="section-heading"><div><span className="eyebrow">THE LAST 24 HOURS</span><h2>AQI trend</h2><p>Hourly readings from your selected area</p></div><Link className="quiet-link" to="/live">Details <ArrowRight size={14} /></Link></div>
          <div className="chart-wrap" role="img" aria-label={`Area chart showing hourly US AQI readings for ${place.name} over the last 24 hours. Current reading: ${air.current.aqi}.`}><ResponsiveContainer width="100%" height="100%">
            <AreaChart data={air.history} margin={{ left: -18, right: 4, top: 10, bottom: 0 }}>
              <defs><linearGradient id="aqi-fill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#638b6e" stopOpacity={0.28} /><stop offset="100%" stopColor="#638b6e" stopOpacity={0} /></linearGradient></defs>
              <CartesianGrid stroke="#e8ece5" strokeDasharray="3 5" vertical={false} />
              <XAxis dataKey="time" tickFormatter={(value: string) => new Date(value).toLocaleTimeString('en-IN', { hour: 'numeric', timeZone: air.timezone })} tickLine={false} axisLine={false} tick={{ fill: '#88928a', fontSize: 10 }} minTickGap={35} />
              <YAxis tickLine={false} axisLine={false} tick={{ fill: '#88928a', fontSize: 10 }} />
              <Tooltip labelFormatter={(value) => new Date(value).toLocaleString('en-IN', { weekday: 'short', hour: 'numeric', minute: '2-digit', timeZone: air.timezone })} contentStyle={{ border: '1px solid #e4e9e1', borderRadius: 10, boxShadow: '0 8px 30px #1c332610' }} />
              <Area type="monotone" dataKey="aqi" name="US AQI" stroke="#527b5d" strokeWidth={2.2} fill="url(#aqi-fill)" />
            </AreaChart>
          </ResponsiveContainer></div>
          <DataFootnote time={air.fetchedAt} timezone={air.timezone} />
        </Card>
        <Card className="routine-card"><span className="eyebrow">TODAY, MADE SIMPLE</span><h2>Three gentle moves</h2><div className="routine-list">{healthyRoutine.map(({ icon: Icon, title, text }, index) => <div className="routine-item" key={title}><span className="routine-index">0{index + 1}</span><div className="routine-icon"><Icon size={17} /></div><div><strong>{title}</strong><p>{text}</p></div></div>)}</div><Link className="button outline wide" to="/planner">See the daily planner <ArrowRight size={16} /></Link></Card>
      </div>
      <div className="dashboard-bottom">
        <Card className="soft-card"><div className="soft-icon"><Wind size={20} /></div><div><span className="eyebrow">AT HOME</span><h3>Small indoor changes add up</h3><p>Start with a clean cooking exhaust, a damp dusting cloth, and a smoke-free home.</p></div><Link to="/indoor" aria-label="Explore indoor air tips"><ArrowRight size={18} /></Link></Card>
        <Card className="soft-card"><div className="soft-icon blue"><HeartPulse size={20} /></div><div><span className="eyebrow">FOR YOUR PEOPLE</span><h3>Make it personal</h3><p>Save preferences for children, elders, and anyone more sensitive to pollution.</p></div><Link to="/family" aria-label="Manage family profiles"><ArrowRight size={18} /></Link></Card>
      </div>
    </>}
  </div>
}

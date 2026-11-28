import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { Bot, Send, ShieldCheck, Sparkles, Wind } from 'lucide-react'
import { api } from '../api'
import { useApp } from '../context'
import { Card, PageHeading } from '../components/ui'

type Message = { role: 'assistant' | 'user'; text: string; language?: 'en' | 'hi' | 'pa'; demo?: boolean }
const starters = [
  'What can I do when the AQI is high?',
  'How can I reduce cooking smoke indoors?',
  'What should I consider before outdoor exercise?',
]

export default function Assistant() {
  const { air, place } = useApp()
  const [language, setLanguage] = useState<'en' | 'hi' | 'pa'>('en')
  const [messages, setMessages] = useState<Message[]>([{ role: 'assistant', language: 'en', text: 'Namaste! Ask me about air quality, indoor air, or a family routine. I’ll keep it simple—and I won’t guess live readings or diagnose health conditions.' }])
  const [input, setInput] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const endRef = useRef<HTMLDivElement>(null)

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }) }, [messages, busy])

  async function send(question = input) {
    const text = question.trim()
    if (!text || busy) return
    setInput(''); setError('')
    setMessages((items) => [...items, { role: 'user', text }])
    setBusy(true)
    const context = air
      ? `Current Open-Meteo reading for ${place.name}: US AQI ${air.current.aqi} (${air.category.label}), PM2.5 ${air.current.pm25.toFixed(1)} µg/m³, PM10 ${air.current.pm10.toFixed(1)} µg/m³. Do not extrapolate this reading beyond its observation time ${air.current.observedAt}.`
      : `No current live reading is available for ${place.name}. Do not make up a reading.`
    try {
      const result = await api.chat(text, language, context)
      setMessages((items) => [...items, { role: 'assistant', language, text: result.reply, demo: result.demo }])
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : 'The assistant could not respond.')
    } finally { setBusy(false) }
  }

  return <div className="page-stack">
    <PageHeading eyebrow="PLAIN-LANGUAGE AIR GUIDANCE" title="Ask what’s on your mind." description="Get practical, cautious guidance about smog, indoor air, and routines. For current conditions, use the live reading shown in the app." action={<label className="language-control">Language<select value={language} onChange={(event) => setLanguage(event.target.value as typeof language)}><option value="en">English</option><option value="hi">हिंदी</option><option value="pa">ਪੰਜਾਬੀ</option></select></label>} />
    <div className="assistant-layout"><Card className="chat-card"><div className="chat-header"><span className="chat-avatar"><Bot size={19} /></span><div><strong>Breathe Easy assistant</strong><span><i /> Here to help, not diagnose</span></div><Sparkles size={17} className="chat-spark" /></div>
      <div className="chat-messages" role="log" aria-label="Assistant conversation" aria-relevant="additions" aria-atomic="false">{messages.map((message, index) => <div key={`${index}-${message.role}`} className={`chat-message message-${message.role}`}><span className="message-avatar" aria-hidden="true">{message.role === 'assistant' ? <Wind size={15} /> : 'You'}</span><div className="message-bubble"><p lang={message.role === 'assistant' ? message.language : undefined}>{message.text}</p>{message.demo && <small>General fallback response · no live AQI generated</small>}</div></div>)}{busy && <div className="chat-message" role="status" aria-label="Assistant is responding"><span className="message-avatar" aria-hidden="true"><Wind size={15} /></span><div className="typing-indicator" aria-hidden="true"><i /><i /><i /></div></div>}<div ref={endRef} /></div>
      {error && <div role="alert" className="error-banner chat-error">{error}</div>}
      {messages.length === 1 && <div className="starter-questions"><span>TRY ASKING</span>{starters.map((question) => <button key={question} onClick={() => void send(question)}>{question}</button>)}</div>}
      <form className="chat-input" onSubmit={(event: FormEvent) => { event.preventDefault(); void send() }}><input aria-label="Ask the assistant" value={input} onChange={(event) => setInput(event.target.value)} maxLength={1500} placeholder="Ask a question about air quality…" /><button aria-label="Send question" disabled={!input.trim() || busy}><Send size={17} /></button></form>
      <div className="chat-disclaimer"><ShieldCheck size={14} /> General information only. Not medical advice or a substitute for local alerts.</div>
    </Card>
    <aside className="assistant-aside"><Card className="assistant-note"><span className="note-icon"><ShieldCheck size={20} /></span><span className="eyebrow">A TRUSTWORTHY HELPER</span><h2>Honest about what it knows.</h2><p>The assistant can explain general air-quality concepts. It won’t invent current readings or diagnose symptoms.</p><div className="assistant-live-context">{air ? <><span className="context-live" /> Context shared for this question<strong>{place.name} · US AQI {air.current.aqi}</strong></> : <>No current reading is available. The assistant will be told not to guess.</>}</div></Card>
      <Card className="assistant-note warm-note"><span className="eyebrow">IF YOU FEEL UNWELL</span><h2>Get personal help.</h2><p>For symptoms or a health condition, contact a qualified healthcare professional or local emergency service.</p></Card></aside></div>
  </div>
}

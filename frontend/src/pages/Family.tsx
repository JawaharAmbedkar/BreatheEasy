import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Heart, HeartPulse, Plus, ShieldCheck, Trash2, Users } from 'lucide-react'
import { api } from '../api'
import type { FamilyMember } from '../types'
import { Card, EmptyState, PageHeading } from '../components/ui'

const ageBands = [
  ['under-5', 'Under 5'], ['5-12', '5–12 years'], ['13-17', '13–17 years'],
  ['18-64', '18–64 years'], ['65+', '65+ years'],
]
const sensitivities = [
  ['asthma', 'Asthma'], ['heart', 'Heart condition'], ['pregnancy', 'Pregnancy'],
  ['allergies', 'Allergies'], ['other', 'Other sensitivity'],
]

export default function Family() {
  const [members, setMembers] = useState<FamilyMember[]>([])
  const [name, setName] = useState('')
  const [ageBand, setAgeBand] = useState('18-64')
  const [selected, setSelected] = useState<string[]>([])
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  async function load() {
    try { setMembers(await api.family()) }
    catch (problem) { setError(problem instanceof Error ? problem.message : 'Could not load family profiles.') }
    finally { setLoading(false) }
  }
  useEffect(() => { void load() }, [])

  function toggle(value: string) {
    setSelected((previous) => previous.includes(value) ? previous.filter((item) => item !== value) : [...previous, value])
  }

  async function add(event: FormEvent) {
    event.preventDefault()
    setSaving(true); setError('')
    try {
      const member = await api.addFamilyMember({ name: name.trim(), ageBand, sensitivities: selected })
      setMembers((previous) => [...previous, member])
      setName(''); setSelected([]); setAgeBand('18-64')
    } catch (problem) { setError(problem instanceof Error ? problem.message : 'Could not save this profile.') }
    finally { setSaving(false) }
  }

  async function remove(id: string) {
    setError('')
    try { await api.removeFamilyMember(id); setMembers((previous) => previous.filter((member) => member.id !== id)) }
    catch (problem) { setError(problem instanceof Error ? problem.message : 'Could not remove this profile.') }
  }

  return <div className="page-stack">
    <PageHeading eyebrow="GENTLE, PERSONAL CONTEXT" title="Care looks different for everyone." description="Keep a private note of age groups and sensitivities so your household can remember who may need extra care on poor-air days." />
    <div className="family-layout">
      <Card className="family-form-card"><div className="section-heading"><div><span className="eyebrow">ADD A HOUSEHOLD MEMBER</span><h2>A small profile</h2><p>Only collect what helps your own planning.</p></div><span className="soft-icon"><Users size={19} /></span></div>
        {error && <div role="alert" className="error-banner">{error}</div>}
        <form className="form-stack" onSubmit={add}>
          <label>Name<input required maxLength={60} value={name} onChange={(event) => setName(event.target.value)} placeholder="First name or nickname" /></label>
          <label>Age group<select value={ageBand} onChange={(event) => setAgeBand(event.target.value)}>{ageBands.map(([value, label]) => <option value={value} key={value}>{label}</option>)}</select></label>
          <fieldset><legend>Relevant sensitivities <small>optional</small></legend><div className="sensitivity-options">{sensitivities.map(([value, label]) => <label className={selected.includes(value) ? 'sensitivity-selected' : ''} key={value}><input type="checkbox" checked={selected.includes(value)} onChange={() => toggle(value)} />{label}</label>)}</div></fieldset>
          <button className="button primary wide" disabled={saving || members.length >= 20}><Plus size={16} />{saving ? 'Saving privately…' : 'Save family profile'}</button>
        </form>
        <div className="privacy-callout"><ShieldCheck size={16} /><span>These details are stored with your account and never shown to other users. Avoid adding medical records or unnecessary personal detail.</span></div>
      </Card>
      <Card className="family-members-card"><div className="section-heading"><div><span className="eyebrow">YOUR FAMILY SPACE</span><h2>Saved profiles</h2><p>{members.length} of 20 profiles</p></div><span className="family-heart"><Heart size={20} /></span></div>
        {loading ? <div className="inline-loading" role="status" aria-live="polite">Loading profiles…</div> : !members.length ? <EmptyState title="A space for your people">Add a profile only if it helps your daily routine. This is optional.</EmptyState> :
          <div className="member-list">{members.map((member) => <article className="member-card" key={member.id}>
            <div className="member-avatar"><HeartPulse size={18} /></div><div className="member-main"><strong>{member.name}</strong><span>{ageBands.find(([value]) => value === member.ageBand)?.[1] ?? member.ageBand}</span>
              {member.sensitivities.length > 0 && <div className="member-tags">{member.sensitivities.map((item) => <span key={item}>{sensitivities.find(([value]) => value === item)?.[1] ?? item}</span>)}</div>}
            </div><button className="icon-btn delete-member" aria-label={`Remove ${member.name}`} onClick={() => void remove(member.id)}><Trash2 size={16} /></button>
          </article>)}</div>}
        <div className="family-reminder"><Heart size={16} /><p>Children, older adults, and people with heart or lung conditions may be more sensitive to air pollution. Personal needs vary—ask a clinician about individual concerns.</p></div>
      </Card>
    </div>
  </div>
}

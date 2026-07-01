import { useEffect, useState, useContext } from 'react'
import axios from 'axios'
import { Badge, PageHeader, Loading, ErrorMsg } from '../components/UI'
import { Plus, ChevronDown, ChevronUp } from 'lucide-react'
import { ToastContext } from '../context/ToastContext'

const TYPES     = ['flood','earthquake','cyclone','wildfire','landslide','drought','tsunami']
const SEVERITIES= ['low','moderate','high','critical']
const STATUSES  = ['active','monitoring','resolved']

export default function Disasters() {
  const { addToast } = useContext(ToastContext)
  const [disasters, setDisasters] = useState([])
  const [loading, setLoading]     = useState(true)
  const [error, setError]         = useState(null)
  const [expanded, setExpanded]   = useState(null)
  const [filter, setFilter]       = useState({ severity: '', status: '' })
  const [showForm, setShowForm]   = useState(false)
  const [form, setForm]           = useState({ name:'', type:'flood', severity:'high', location:'', affected_people:'', metadata:'{}' })
  const [submitting, setSubmitting] = useState(false)

  const load = () => {
    setLoading(true)
    const params = {}
    if (filter.severity) params.severity = filter.severity
    if (filter.status)   params.status   = filter.status
    axios.get('/api/disasters', { params })
      .then(r => setDisasters(r.data))
      .catch(e => {
        setError(e.response?.data?.error || e.message)
        addToast('Failed to load disasters', 'error')
      })
      .finally(() => setLoading(false))
  }

  useEffect(() => { load() }, [filter])

  // Auto-refresh every 15 seconds
  useEffect(() => {
    const interval = setInterval(load, 15000)
    return () => clearInterval(interval)
  }, [filter])

  const submit = async e => {
    e.preventDefault()
    setSubmitting(true)
    try {
      let meta = {}
      try { meta = JSON.parse(form.metadata) } catch {}
      await axios.post('/api/disasters', { ...form, metadata: meta, affected_people: Number(form.affected_people) || 0 })
      addToast(`✓ Disaster "${form.name}" created successfully!`, 'success')
      setShowForm(false)
      setForm({ name:'', type:'flood', severity:'high', location:'', affected_people:'', metadata:'{}' })
      load()
    } catch (err) {
      const msg = err.response?.data?.error || err.message
      addToast(`✗ Failed to create disaster: ${msg}`, 'error')
    } finally { setSubmitting(false) }
  }

  return (
    <div className="p-8 animate-fade-in">
      <PageHeader title="Disasters" subtitle="Active and historical disaster records with JSONB metadata">
        <button onClick={() => setShowForm(!showForm)} className="btn-primary flex items-center gap-2">
          <Plus size={15} /> Add Disaster
        </button>
      </PageHeader>

      {/* Add form */}
      {showForm && (
        <div className="glass rounded-2xl p-6 mb-6 border border-orange-500/20 animate-slide-up">
          <h3 className="text-white font-semibold mb-4">Register New Disaster</h3>
          <form onSubmit={submit} className="grid grid-cols-2 gap-4">
            <div className="col-span-2">
              <label className="text-slate-400 text-xs mb-1 block">Name</label>
              <input className="form-input" required value={form.name} onChange={e => setForm({...form, name: e.target.value})} placeholder="e.g. Indus River Flood 2025" />
            </div>
            <div>
              <label className="text-slate-400 text-xs mb-1 block">Type</label>
              <select className="form-select" value={form.type} onChange={e => setForm({...form, type: e.target.value})}>
                {TYPES.map(t => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
            <div>
              <label className="text-slate-400 text-xs mb-1 block">Severity</label>
              <select className="form-select" value={form.severity} onChange={e => setForm({...form, severity: e.target.value})}>
                {SEVERITIES.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div className="col-span-2">
              <label className="text-slate-400 text-xs mb-1 block">Location</label>
              <input className="form-input" required value={form.location} onChange={e => setForm({...form, location: e.target.value})} placeholder="e.g. Sindh, Pakistan" />
            </div>
            <div>
              <label className="text-slate-400 text-xs mb-1 block">Affected People</label>
              <input className="form-input" type="number" value={form.affected_people} onChange={e => setForm({...form, affected_people: e.target.value})} placeholder="0" />
            </div>
            <div className="col-span-2">
              <label className="text-slate-400 text-xs mb-1 block">Metadata (JSONB) <span className="text-orange-400">← ADBMS Feature</span></label>
              <textarea className="form-input font-mono text-xs h-24 resize-none" value={form.metadata} onChange={e => setForm({...form, metadata: e.target.value})} placeholder='{"affected_area_km2": 500, "coordinates": {"lat": 27.5, "lon": 68.7}}' />
            </div>
            <div className="col-span-2 flex gap-3">
              <button type="submit" disabled={submitting} className="btn-primary">{submitting ? 'Saving...' : 'Save Disaster'}</button>
              <button type="button" onClick={() => setShowForm(false)} className="btn-secondary">Cancel</button>
            </div>
          </form>
        </div>
      )}

      {/* Filters */}
      <div className="flex gap-3 mb-5">
        <select className="form-select w-44" value={filter.severity} onChange={e => setFilter({...filter, severity: e.target.value})}>
          <option value="">All Severities</option>
          {SEVERITIES.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        <select className="form-select w-44" value={filter.status} onChange={e => setFilter({...filter, status: e.target.value})}>
          <option value="">All Statuses</option>
          {STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>

      {loading ? <Loading /> : error ? <ErrorMsg message={error} /> : (
        <div className="space-y-3">
          {disasters.length === 0 ? (
            <div className="text-center py-12 text-slate-500">
              <p className="text-sm">No disasters found</p>
            </div>
          ) : (
            disasters.map(d => (
              <div key={d.id} className="glass rounded-2xl border border-white/5 hover:border-orange-500/20 transition-all duration-200">
                <div
                  className="flex items-center justify-between p-5 cursor-pointer"
                  onClick={() => setExpanded(expanded === d.id ? null : d.id)}
                >
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 rounded-xl bg-orange-500/10 border border-orange-500/20 flex items-center justify-center text-lg">
                      {{ flood:'🌊', earthquake:'🌍', cyclone:'🌪️', wildfire:'🔥', landslide:'⛰️', drought:'☀️', tsunami:'🌊' }[d.type] || '🆘'}
                    </div>
                    <div>
                      <p className="text-white font-semibold">{d.name}</p>
                      <p className="text-slate-500 text-sm">{d.location}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="text-right text-xs text-slate-500 hidden md:block">
                      <p>{d.camp_count} camps · {d.team_count} teams</p>
                      <p>{Number(d.total_displaced || 0).toLocaleString()} displaced</p>
                    </div>
                    <Badge value={d.severity} />
                    <Badge value={d.status} />
                    {expanded === d.id ? <ChevronUp size={16} className="text-slate-500" /> : <ChevronDown size={16} className="text-slate-500" />}
                  </div>
                </div>
                {expanded === d.id && (
                  <div className="border-t border-white/5 p-5 animate-slide-up">
                    <div className="grid grid-cols-3 gap-4 mb-4">
                      <div><p className="text-slate-500 text-xs">Type</p><p className="text-white capitalize">{d.type}</p></div>
                      <div><p className="text-slate-500 text-xs">Affected People</p><p className="text-white">{Number(d.affected_people || 0).toLocaleString()}</p></div>
                      <div><p className="text-slate-500 text-xs">Started</p><p className="text-white">{new Date(d.started_at).toLocaleDateString()}</p></div>
                    </div>
                    <div>
                      <p className="text-slate-400 text-xs font-semibold uppercase tracking-wider mb-2">
                        JSONB Metadata <span className="text-orange-400 normal-case font-normal">← NoSQL data stored in PostgreSQL</span>
                      </p>
                      <pre className="terminal text-xs overflow-x-auto">
                        {JSON.stringify(d.metadata, null, 2)}
                      </pre>
                    </div>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}
    </div>
  )
}



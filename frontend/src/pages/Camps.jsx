import { useEffect, useState, useContext } from 'react'
import axios from 'axios'
import { Badge, PageHeader, Loading, ErrorMsg } from '../components/UI'
import { MapPin, Users, Package, Plus, X } from 'lucide-react'
import { ToastContext } from '../context/ToastContext'

export default function Camps() {
  const { addToast } = useContext(ToastContext)
  const [camps, setCamps]       = useState([])
  const [disasters, setDisasters] = useState([])
  const [loading, setLoading]   = useState(true)
  const [error, setError]       = useState(null)
  const [selected, setSelected] = useState(null)
  const [detail, setDetail]     = useState(null)
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ disaster_id: '', name: '', location: '', capacity: '', contact_number: '' })
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    const load = async () => {
      try {
        const [campsRes, disastersRes] = await Promise.all([
          axios.get('/api/camps'),
          axios.get('/api/disasters?status=active')
        ])
        setCamps(campsRes.data)
        setDisasters(disastersRes.data)
        setError(null)
      } catch (e) {
        const msg = e.response?.data?.error || e.message
        setError(msg)
        addToast(`Failed to load camps: ${msg}`, 'error')
      } finally {
        setLoading(false)
      }
    }
    load()
    // Auto-refresh every 20 seconds
    const interval = setInterval(load, 20000)
    return () => clearInterval(interval)
  }, [addToast])

  const loadDetail = async (id) => {
    if (selected === id) { setSelected(null); setDetail(null); return }
    setSelected(id)
    try {
      const r = await axios.get(`/api/camps/${id}`)
      setDetail(r.data)
    } catch (e) {
      addToast(`Failed to load camp details: ${e.response?.data?.error}`, 'error')
    }
  }



  // Delete a camp
  const deleteCamp = async id => {
    if (!window.confirm('Are you sure you want to delete this camp?')) return;
    try {
      await axios.delete(`/api/camps/${id}`);
      addToast('Camp deleted successfully', 'success');
      // Reload camps
      const res = await axios.get('/api/camps');
      setCamps(res.data);
    } catch (err) {
      const msg = err.response?.data?.error || err.message;
      addToast(`Failed to delete camp: ${msg}`, 'error');
    }
  };

  const submitForm = async e => {
    e.preventDefault()
    setSubmitting(true)
    try {
      if (!form.disaster_id) {
        addToast('Please select a disaster', 'warning')
        setSubmitting(false)
        return
      }
      await axios.post('/api/camps', {
        disaster_id: Number(form.disaster_id),
        name: form.name,
        location: form.location,
        capacity: Number(form.capacity),
        contact_number: form.contact_number
      })
      addToast(`✓ Camp "${form.name}" created successfully!`, 'success')
      setShowForm(false)
      setForm({ disaster_id: '', name: '', location: '', capacity: '', contact_number: '' })
      // Reload camps
      const res = await axios.get('/api/camps')
      setCamps(res.data)
    } catch (err) {
      const msg = err.response?.data?.error || err.message
      addToast(`✗ Failed to create camp: ${msg}`, 'error')
    } finally { setSubmitting(false) }
  }

  const pct = (occ, cap) => Math.min(100, Math.round((occ / cap) * 100))
  const barColor = p => p >= 90 ? 'bg-red-500' : p >= 70 ? 'bg-yellow-500' : 'bg-green-500'

  return (
    <div className="p-8 animate-fade-in">
      <PageHeader title="Relief Camps" subtitle="Camp capacity, occupancy, and resource inventory">
        <button onClick={() => setShowForm(!showForm)} className="btn-primary flex items-center gap-2">
          <Plus size={15} /> Add Camp
        </button>
      </PageHeader>

      {/* Add camp form */}
      {showForm && (
        <div className="glass rounded-2xl p-6 mb-6 border border-orange-500/20 animate-slide-up">
          <h3 className="text-white font-semibold mb-4">Create New Camp</h3>
          <form onSubmit={submitForm} className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-slate-400 text-xs mb-1 block">Select Disaster *</label>
              <select 
                className="form-select" 
                required 
                value={form.disaster_id} 
                onChange={e => setForm({...form, disaster_id: e.target.value})}
              >
                <option value="">-- Choose a disaster --</option>
                {disasters.map(d => (
                  <option key={d.id} value={d.id}>
                    {d.name} ({d.severity})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-slate-400 text-xs mb-1 block">Camp Name *</label>
              <input 
                className="form-input" 
                required 
                value={form.name} 
                onChange={e => setForm({...form, name: e.target.value})} 
                placeholder="e.g. Relief Camp A" 
              />
            </div>
            <div>
              <label className="text-slate-400 text-xs mb-1 block">Location *</label>
              <input 
                className="form-input" 
                required 
                value={form.location} 
                onChange={e => setForm({...form, location: e.target.value})} 
                placeholder="e.g. Lahore, Pakistan" 
              />
            </div>
            <div>
              <label className="text-slate-400 text-xs mb-1 block">Capacity (people) *</label>
              <input 
                className="form-input" 
                type="number" 
                required 
                value={form.capacity} 
                onChange={e => setForm({...form, capacity: e.target.value})} 
                placeholder="5000"
              />
            </div>
            <div className="col-span-2">
              <label className="text-slate-400 text-xs mb-1 block">Contact Number</label>
              <input 
                className="form-input" 
                value={form.contact_number} 
                onChange={e => setForm({...form, contact_number: e.target.value})} 
                placeholder="+92-XXX-XXXXXXX"
              />
            </div>
            <div className="col-span-2 flex gap-3">
              <button type="submit" disabled={submitting} className="btn-primary">{submitting ? 'Creating...' : 'Create Camp'}</button>
              <button type="button" onClick={() => setShowForm(false)} className="btn-secondary">Cancel</button>
            </div>
          </form>
        </div>
      )}

      {loading ? <Loading /> : error ? <ErrorMsg message={error} /> : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {camps.length === 0 ? (
            <p className="col-span-full text-center text-slate-500 py-12">No camps found. Create one to get started!</p>
          ) : (
            camps.map(c => {
              const p = pct(c.current_occupancy, c.capacity)
              return (
                <div
                  key={c.id}
                  onClick={() => loadDetail(c.id)}
                  className={`glass rounded-2xl p-5 cursor-pointer transition-all duration-200 border
                    ${selected === c.id ? 'border-orange-500/40' : 'border-white/5 hover:border-white/15'}`}
                >
                  <div className="flex items-start justify-between mb-3">
                    <div>
                      <p className="text-white font-semibold">{c.name}</p>
                      <p className="text-slate-500 text-xs flex items-center gap-1 mt-0.5">
                        <MapPin size={10} /> {c.location}
                      </p>
                      <p className="text-slate-600 text-xs mt-0.5">{c.disaster_name}</p>
                    </div>
                    <div className="flex">
                      <Badge value={c.disaster_severity} />
                      <button onClick={(e) => { e.stopPropagation(); deleteCamp(c.id); }} className="ml-2 text-red-400 hover:opacity-80 transition-opacity">
                        <X size={14} />
                      </button>
                    </div>
                  </div>

                  {/* Capacity bar */}
                  <div className="mb-3">
                    <div className="flex justify-between text-xs text-slate-500 mb-1">
                      <span>Occupancy</span>
                      <span className={p >= 100 ? 'text-red-400 font-semibold' : ''}>{p}% · {c.current_occupancy.toLocaleString()} / {c.capacity.toLocaleString()}</span>
                    </div>
                    <div className="capacity-bar">
                      <div className={`capacity-fill ${barColor(p)}`} style={{ width: `${p}%` }} />
                    </div>
                  </div>

                  <div className="flex items-center gap-4 text-xs text-slate-500">
                    <span className="flex items-center gap-1"><Users size={11} /> {c.team_count} teams</span>
                    <span className="flex items-center gap-1"><Package size={11} /> Click for inventory</span>
                  </div>

                  {/* Inventory panel */}
                  {selected === c.id && detail && (
                    <div className="mt-4 border-t border-white/5 pt-4 animate-slide-up">
                      <p className="text-slate-400 text-xs font-semibold uppercase tracking-wider mb-3">
                        Inventory <span className="text-orange-400 normal-case font-normal">← Composite PK: (camp_id, resource_id)</span>
                      </p>
                      <div className="space-y-2">
                        {(detail.inventory || []).map(item => (
                          <div key={item.id} className="flex items-center justify-between bg-white/[0.03] rounded-lg px-3 py-2">
                            <div>
                              <p className="text-white text-xs font-medium">{item.name}</p>
                              <p className="text-slate-600 text-[10px]">{item.category}</p>
                            </div>
                            <span className="text-orange-400 font-mono text-sm font-bold">{item.quantity.toLocaleString()}</span>
                          </div>
                        ))}
                        {!detail.inventory?.length && <p className="text-slate-600 text-xs">No inventory records</p>}
                      </div>
                    </div>
                  )}
                </div>
              )
            })
          )}
        </div>
      )}
    </div>
  )
}

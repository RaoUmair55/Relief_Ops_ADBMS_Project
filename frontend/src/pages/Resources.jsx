import { useEffect, useState, useContext } from 'react'
import axios from 'axios'
import { PageHeader, Loading, ErrorMsg } from '../components/UI'
import { ChevronDown, ChevronUp, Plus } from 'lucide-react'
import { ToastContext } from '../context/ToastContext'

const CATEGORIES = ['food','water','medicine','shelter','clothing','equipment','fuel']
const categoryEmoji = { food:'🍱', water:'💧', medicine:'💊', shelter:'⛺', clothing:'👕', equipment:'🔧', fuel:'⛽' }

export default function Resources() {
  const { addToast } = useContext(ToastContext)
  const [resources, setResources] = useState([])
  const [loading, setLoading]     = useState(true)
  const [error, setError]         = useState(null)
  const [category, setCategory]   = useState('')
  const [expanded, setExpanded]   = useState(null)
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ name: '', category: 'food', total_quantity: '', specs: '{}' })
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    const load = async () => {
      setLoading(true)
      try {
        const res = await axios.get('/api/resources', { params: category ? { category } : {} })
        setResources(res.data)
        setError(null)
      } catch (e) {
        const msg = e.response?.data?.error || e.message
        setError(msg)
        addToast(`Failed to load resources: ${msg}`, 'error')
      } finally {
        setLoading(false)
      }
    }
    load()
    // Auto-refresh every 20 seconds
    const interval = setInterval(load, 20000)
    return () => clearInterval(interval)
  }, [category, addToast])

  const submitForm = async e => {
    e.preventDefault()
    setSubmitting(true)
    try {
      let specs = {}
      try { specs = JSON.parse(form.specs) } catch {}
      
      await axios.post('/api/resources', {
        name: form.name,
        category: form.category,
        total_quantity: Number(form.total_quantity) || 0,
        specs: specs
      })
      addToast(`✓ Resource "${form.name}" created successfully!`, 'success')
      setShowForm(false)
      setForm({ name: '', category: 'food', total_quantity: '', specs: '{}' })
      // Reload resources
      const res = await axios.get('/api/resources', { params: category ? { category } : {} })
      setResources(res.data)
    } catch (err) {
      const msg = err.response?.data?.error || err.message
      addToast(`✗ Failed to create resource: ${msg}`, 'error')
    } finally { setSubmitting(false) }
  }

  return (
    <div className="p-8 animate-fade-in">
      <PageHeader title="Resources" subtitle="Relief supplies with JSONB specifications">
        <div className="flex gap-2">
          {['', ...CATEGORIES].map(c => (
            <button
              key={c}
              onClick={() => setCategory(c)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all
                ${category === c ? 'bg-orange-500 text-white' : 'bg-white/5 text-slate-400 hover:bg-white/10 hover:text-white'}`}
            >
              {c ? `${categoryEmoji[c]} ${c}` : 'All'}
            </button>
          ))}
        </div>
        <button onClick={() => setShowForm(!showForm)} className="btn-primary flex items-center gap-2">
          <Plus size={15} /> Add Resource
        </button>
      </PageHeader>

      {/* Add resource form */}
      {showForm && (
        <div className="glass rounded-2xl p-6 mb-6 border border-orange-500/20 animate-slide-up">
          <h3 className="text-white font-semibold mb-4">Create New Resource</h3>
          <form onSubmit={submitForm} className="grid grid-cols-2 gap-4">
            <div className="col-span-2">
              <label className="text-slate-400 text-xs mb-1 block">Resource Name *</label>
              <input 
                className="form-input" 
                required 
                value={form.name} 
                onChange={e => setForm({...form, name: e.target.value})} 
                placeholder="e.g. Bottled Water" 
              />
            </div>
            <div>
              <label className="text-slate-400 text-xs mb-1 block">Category *</label>
              <select className="form-select" value={form.category} onChange={e => setForm({...form, category: e.target.value})}>
                {CATEGORIES.map(c => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-slate-400 text-xs mb-1 block">Total Quantity *</label>
              <input 
                className="form-input" 
                type="number" 
                required 
                value={form.total_quantity} 
                onChange={e => setForm({...form, total_quantity: e.target.value})} 
                placeholder="1000"
              />
            </div>
            <div className="col-span-2">
              <label className="text-slate-400 text-xs mb-1 block">JSONB Specs <span className="text-orange-400">← ADBMS Feature</span></label>
              <textarea 
                className="form-input font-mono text-xs h-24 resize-none" 
                value={form.specs} 
                onChange={e => setForm({...form, specs: e.target.value})} 
                placeholder='{"unit": "liter", "weight_kg": 0.5, "manufacturer": "Brand XYZ"}'
              />
            </div>
            <div className="col-span-2 flex gap-3">
              <button type="submit" disabled={submitting} className="btn-primary">{submitting ? 'Creating...' : 'Create Resource'}</button>
              <button type="button" onClick={() => setShowForm(false)} className="btn-secondary">Cancel</button>
            </div>
          </form>
        </div>
      )}

      {loading ? <Loading /> : error ? <ErrorMsg message={error} /> : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {resources.length === 0 ? (
            <p className="col-span-full text-center text-slate-500 py-12">No resources found. Create one to get started!</p>
          ) : (
            resources.map(r => (
              <div key={r.id} className="glass rounded-2xl border border-white/5 hover:border-orange-500/20 transition-all">
                <div
                  className="flex items-center justify-between p-5 cursor-pointer"
                  onClick={() => setExpanded(expanded === r.id ? null : r.id)}
                >
                  <div className="flex items-center gap-3">
                    <span className="text-2xl">{categoryEmoji[r.category] || '📦'}</span>
                    <div>
                      <p className="text-white font-semibold">{r.name}</p>
                      <p className="text-slate-500 text-xs capitalize">{r.category}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="text-right">
                      <p className="text-orange-400 font-bold font-mono">{Number(r.total_quantity).toLocaleString()}</p>
                      <p className="text-slate-600 text-[10px]">total stock</p>
                    </div>
                    <div className="text-right">
                      <p className="text-green-400 font-mono text-sm">{Number(r.stock_in_camps).toLocaleString()}</p>
                      <p className="text-slate-600 text-[10px]">in camps</p>
                    </div>
                    {expanded === r.id ? <ChevronUp size={15} className="text-slate-500" /> : <ChevronDown size={15} className="text-slate-500" />}
                  </div>
                </div>
                {expanded === r.id && (
                  <div className="border-t border-white/5 p-5 animate-slide-up">
                    <p className="text-slate-400 text-xs font-semibold uppercase tracking-wider mb-2">
                      JSONB Specs <span className="text-orange-400 normal-case font-normal">← resource.specs (GIN indexed)</span>
                    </p>
                    <pre className="terminal text-xs overflow-x-auto">
                      {JSON.stringify(r.specs, null, 2)}
                    </pre>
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

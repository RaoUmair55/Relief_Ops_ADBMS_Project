import { useEffect, useState, useContext } from 'react'
import axios from 'axios'
import { PageHeader, Loading, ErrorMsg } from '../components/UI'
import { HandHeart, AlertCircle, CheckCircle } from 'lucide-react'
import { ToastContext } from '../context/ToastContext'

export default function Distributions() {
  const { addToast } = useContext(ToastContext)
  const [distributions, setDistributions] = useState([])
  const [camps, setCamps]         = useState([])
  const [resources, setResources] = useState([])
  const [loading, setLoading]     = useState(true)
  const [error, setError]         = useState(null)
  const [form, setForm]           = useState({
    camp_id: '', resource_id: '', quantity: '', distributed_by: '', notes: ''
  })
  const [result, setResult]       = useState(null)
  const [submitting, setSubmitting] = useState(false)

  const load = () => {
    Promise.all([
      axios.get('/api/distributions'),
      axios.get('/api/camps'),
      axios.get('/api/resources'),
    ]).then(([d, c, r]) => {
      setDistributions(d.data)
      setCamps(c.data)
      setResources(r.data)
      setError(null)
    }).catch(e => {
      const msg = e.response?.data?.error || e.message
      setError(msg)
      addToast(`Failed to load distributions: ${msg}`, 'error')
    })
      .finally(() => setLoading(false))
  }

  useEffect(() => { load() }, [addToast])

  // Auto-refresh every 15 seconds
  useEffect(() => {
    const interval = setInterval(load, 15000)
    return () => clearInterval(interval)
  }, [addToast])

  const submit = async e => {
    e.preventDefault()
    setSubmitting(true)
    setResult(null)
    try {
      const r = await axios.post('/api/distributions', {
        ...form,
        camp_id:     parseInt(form.camp_id),
        resource_id: parseInt(form.resource_id),
        quantity:    parseInt(form.quantity),
      })
      setResult({ ok: true, data: r.data })
      addToast(`✓ Distribution committed successfully! (${form.quantity} units distributed)`, 'success')
      setForm({ camp_id:'', resource_id:'', quantity:'', distributed_by:'', notes:'' })
      load()
    } catch (err) {
      const errData = err.response?.data || err.message
      setResult({ ok: false, data: errData })
      addToast(`✗ Transaction rolled back: ${errData.error || 'Unknown error'}`, 'error')
    } finally { setSubmitting(false) }
  }

  return (
    <div className="p-8 animate-fade-in">
      <PageHeader title="Aid Distribution" subtitle="ACID-compliant distribution via distribute_aid() stored procedure" />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        {/* Distribution form */}
        <div className="glass rounded-2xl p-6 border border-green-500/20">
          <div className="flex items-center gap-2 mb-4">
            <HandHeart size={16} className="text-green-400" />
            <h3 className="text-white font-semibold">Distribute Aid</h3>
            <span className="text-green-400 text-[11px] bg-green-500/10 border border-green-500/20 rounded-full px-2 py-0.5">
              CALL distribute_aid() → ACID Transaction
            </span>
          </div>
          <form onSubmit={submit} className="space-y-4">
            <div>
              <label className="text-slate-400 text-xs mb-1 block">Camp</label>
              <select className="form-select" required value={form.camp_id}
                onChange={e => setForm({...form, camp_id: e.target.value})}>
                <option value="">Select camp</option>
                {camps.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div>
              <label className="text-slate-400 text-xs mb-1 block">Resource</label>
              <select className="form-select" required value={form.resource_id}
                onChange={e => setForm({...form, resource_id: e.target.value})}>
                <option value="">Select resource</option>
                {resources.map(r => <option key={r.id} value={r.id}>{r.name} ({r.category})</option>)}
              </select>
            </div>
            <div>
              <label className="text-slate-400 text-xs mb-1 block">Quantity</label>
              <input type="number" min="1" required className="form-input" value={form.quantity}
                onChange={e => setForm({...form, quantity: e.target.value})} placeholder="Units to distribute" />
            </div>
            <div>
              <label className="text-slate-400 text-xs mb-1 block">Distributed By</label>
              <input required className="form-input" value={form.distributed_by}
                onChange={e => setForm({...form, distributed_by: e.target.value})} placeholder="Officer name" />
            </div>
            <div>
              <label className="text-slate-400 text-xs mb-1 block">Notes (optional)</label>
              <input className="form-input" value={form.notes}
                onChange={e => setForm({...form, notes: e.target.value})} placeholder="e.g. Morning ration run" />
            </div>
            <button type="submit" disabled={submitting} className="btn-primary w-full">
              {submitting ? 'Processing transaction...' : 'Distribute Aid'}
            </button>
          </form>
        </div>

        {/* Result panel */}
        <div className="flex flex-col gap-4">
          {/* ADBMS explanation */}
          <div className="glass rounded-2xl p-5 border border-white/5">
            <p className="text-slate-400 text-xs font-semibold uppercase tracking-wider mb-3">What happens under the hood</p>
            <div className="space-y-2 text-xs text-slate-400">
              {[
                ['1.', 'BEGIN', 'Transaction starts'],
                ['2.', 'SELECT ... FOR UPDATE', 'Locks inventory row (prevents concurrent over-distribution)'],
                ['3.', 'CHECK qty ≥ requested', 'Raises exception if insufficient → triggers ROLLBACK'],
                ['4.', 'INSERT aid_distribution', 'Records the distribution'],
                ['5.', 'TRIGGER fires', 'Auto-deducts inventory + writes to audit_log'],
                ['6.', 'COMMIT / ROLLBACK', 'Atomically commits or rolls back all changes'],
              ].map(([num, code, desc]) => (
                <div key={num} className="flex items-start gap-2">
                  <span className="text-orange-500 shrink-0">{num}</span>
                  <code className="text-orange-300 bg-orange-500/10 rounded px-1.5 py-0.5 shrink-0">{code}</code>
                  <span>{desc}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Result */}
          {result && (
            <div className={`glass rounded-2xl p-5 border animate-slide-up ${result.ok ? 'border-green-500/30' : 'border-red-500/30'}`}>
              <div className="flex items-center gap-2 mb-3">
                {result.ok
                  ? <CheckCircle size={16} className="text-green-400" />
                  : <AlertCircle size={16} className="text-red-400" />}
                <p className={`font-semibold text-sm ${result.ok ? 'text-green-400' : 'text-red-400'}`}>
                  {result.ok ? 'Transaction COMMITTED ✓' : 'Transaction ROLLED BACK ✗'}
                </p>
              </div>
              <pre className="text-xs text-slate-400 whitespace-pre-wrap">
                {JSON.stringify(result.data, null, 2)}
              </pre>
            </div>
          )}
        </div>
      </div>

      {/* Distribution history */}
      <h3 className="text-white font-semibold mb-3 flex items-center gap-2">
        Distribution History
        <span className="text-slate-500 text-xs font-normal">— window function: running total per resource</span>
      </h3>
      {loading ? <Loading /> : error ? <ErrorMsg message={error} /> : (
        <div className="glass rounded-2xl border border-white/5 overflow-hidden">
          <table className="data-table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Camp</th>
                <th>Resource</th>
                <th>Quantity</th>
                <th>Running Total</th>
                <th>Distributed By</th>
              </tr>
            </thead>
            <tbody>
              {distributions.map((d, i) => (
                <tr key={i}>
                  <td className="text-slate-500 text-xs">{new Date(d.distributed_at).toLocaleString()}</td>
                  <td className="text-slate-300">{d.camp_name}</td>
                  <td><span className="text-white">{d.resource_name}</span> <span className="text-slate-600 text-xs capitalize">({d.category})</span></td>
                  <td className="text-orange-400 font-mono font-bold">{d.quantity}</td>
                  <td className="text-blue-400 font-mono">{d.running_total_distributed}</td>
                  <td className="text-slate-500 text-xs">{d.distributed_by}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

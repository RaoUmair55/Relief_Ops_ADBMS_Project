import { useEffect, useState } from 'react'
import axios from 'axios'
import { PageHeader, Loading, ErrorMsg } from '../components/UI'
import { Send } from 'lucide-react'

const typeEmoji = { truck:'🚛', helicopter:'🚁', boat:'⛵', ambulance:'🚑', jeep:'🚙' }

export default function Vehicles() {
  const [vehicles, setVehicles]   = useState([])
  const [camps, setCamps]         = useState([])
  const [loading, setLoading]     = useState(true)
  const [error, setError]         = useState(null)
  const [dispatchForm, setDispatch] = useState({ vehicle_id:'', camp_id:'', driver_name:'' })
  const [result, setResult]       = useState(null)
  const [dispatching, setDispatching] = useState(false)

  const load = () => {
    setLoading(true)
    Promise.all([
      axios.get('/api/vehicles'),
      axios.get('/api/camps'),
    ]).then(([v, c]) => { setVehicles(v.data); setCamps(c.data) })
      .catch(e => setError(e.response?.data?.error || e.message))
      .finally(() => setLoading(false))
  }

  useEffect(() => { load() }, [])

  const dispatch = async e => {
    e.preventDefault()
    setDispatching(true)
    setResult(null)
    try {
      const r = await axios.post('/api/vehicles/dispatch', dispatchForm)
      setResult({ ok: true, msg: r.data.message })
      load()
    } catch (err) {
      setResult({ ok: false, msg: err.response?.data?.error || err.message })
    } finally { setDispatching(false) }
  }

  const returnVehicle = async id => {
    await axios.patch(`/api/vehicles/${id}/return`)
    load()
  }

  const statusBadge = s => {
    const cls = { available: 'badge-available', dispatched: 'badge-dispatched', maintenance: 'badge-standby' }
    return <span className={`${cls[s] || ''} px-2.5 py-0.5 rounded-full text-xs font-semibold`}>{s}</span>
  }

  const available = vehicles.filter(v => v.status === 'available')
  const dispatched = vehicles.filter(v => v.status === 'dispatched')

  return (
    <div className="p-8 animate-fade-in">
      <PageHeader title="Vehicle Fleet" subtitle="Dispatch management via dispatch_vehicle() stored procedure" />

      {/* Dispatch form — calls stored procedure */}
      <div className="glass rounded-2xl p-6 mb-6 border border-purple-500/20">
        <div className="flex items-center gap-2 mb-4">
          <Send size={16} className="text-purple-400" />
          <h3 className="text-white font-semibold">Dispatch Vehicle</h3>
          <span className="text-purple-400 text-xs bg-purple-500/10 border border-purple-500/20 rounded-full px-3 py-0.5">
            Calls stored procedure: CALL dispatch_vehicle()
          </span>
        </div>
        <form onSubmit={dispatch} className="flex flex-wrap gap-3 items-end">
          <div>
            <label className="text-slate-400 text-xs mb-1 block">Vehicle</label>
            <select className="form-select w-52" required value={dispatchForm.vehicle_id}
              onChange={e => setDispatch({...dispatchForm, vehicle_id: e.target.value})}>
              <option value="">Select vehicle</option>
              {available.map(v => (
                <option key={v.id} value={v.id}>{typeEmoji[v.type]} {v.registration} ({v.type})</option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-slate-400 text-xs mb-1 block">Destination Camp</label>
            <select className="form-select w-52" required value={dispatchForm.camp_id}
              onChange={e => setDispatch({...dispatchForm, camp_id: e.target.value})}>
              <option value="">Select camp</option>
              {camps.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div>
            <label className="text-slate-400 text-xs mb-1 block">Driver (optional)</label>
            <input className="form-input w-44" placeholder="Driver name" value={dispatchForm.driver_name}
              onChange={e => setDispatch({...dispatchForm, driver_name: e.target.value})} />
          </div>
          <button type="submit" disabled={dispatching} className="btn-primary flex items-center gap-2">
            <Send size={14} /> {dispatching ? 'Dispatching...' : 'Dispatch'}
          </button>
        </form>
        {result && (
          <div className={`mt-3 px-4 py-2.5 rounded-xl text-sm font-medium ${result.ok
            ? 'bg-green-500/10 border border-green-500/20 text-green-400'
            : 'bg-red-500/10 border border-red-500/20 text-red-400'}`}>
            {result.ok ? '✓' : '✗'} {result.msg}
          </div>
        )}
      </div>

      {loading ? <Loading /> : error ? <ErrorMsg message={error} /> : (
        <div className="glass rounded-2xl border border-white/5 overflow-hidden">
          <table className="data-table">
            <thead>
              <tr>
                <th>Vehicle</th>
                <th>Type</th>
                <th>Capacity</th>
                <th>Status</th>
                <th>Assigned Camp</th>
                <th>Driver</th>
                <th>Last Dispatch</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {vehicles.map(v => (
                <tr key={v.id}>
                  <td className="text-white font-mono text-xs">{v.registration}</td>
                  <td>{typeEmoji[v.type]} <span className="text-slate-400 capitalize">{v.type}</span></td>
                  <td className="text-slate-400 font-mono">{v.capacity_kg.toLocaleString()} kg</td>
                  <td>{statusBadge(v.status)}</td>
                  <td className="text-slate-400 text-xs">{v.camp_name || '—'}</td>
                  <td className="text-slate-400 text-xs">{v.driver_name || '—'}</td>
                  <td className="text-slate-500 text-xs">{v.last_dispatched ? new Date(v.last_dispatched).toLocaleDateString() : '—'}</td>
                  <td>
                    {v.status === 'dispatched' && (
                      <button onClick={() => returnVehicle(v.id)}
                        className="px-3 py-1 rounded-lg text-xs font-semibold bg-green-500/15 text-green-400 border border-green-500/20 hover:bg-green-500/25 transition-all">
                        Return
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

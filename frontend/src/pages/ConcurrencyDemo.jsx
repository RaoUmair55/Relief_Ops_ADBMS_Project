import { useState } from 'react'
import axios from 'axios'
import { PageHeader } from '../components/UI'
import { Cpu, Play, Zap, Database } from 'lucide-react'

export default function ConcurrencyDemo() {
  const [deadlockResult, setDeadlockResult] = useState(null)
  const [windowResult,   setWindowResult]   = useState(null)
  const [jsonbResult,    setJsonbResult]    = useState(null)
  const [loading, setLoading] = useState({})

  const run = async (key, fn) => {
    setLoading(l => ({ ...l, [key]: true }))
    try { await fn() }
    finally { setLoading(l => ({ ...l, [key]: false })) }
  }

  const runDeadlock = () => run('deadlock', async () => {
    const r = await axios.post('/api/demo/deadlock')
    setDeadlockResult(r.data)
  })

  const runWindow = () => run('window', async () => {
    const r = await axios.get('/api/demo/window-functions')
    setWindowResult(r.data)
  })

  const runJsonb = () => run('jsonb', async () => {
    const r = await axios.get('/api/demo/jsonb')
    setJsonbResult(r.data)
  })

  return (
    <div className="p-8 animate-fade-in">
      <PageHeader title="ADBMS Feature Demos" subtitle="Live demonstrations of concurrency, window functions, and JSONB queries" />

      {/* ── Deadlock Demo ─────────────────────────────── */}
      <div className="glass rounded-2xl p-6 mb-6 border border-red-500/20">
        <div className="flex items-start justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-red-500/15 border border-red-500/20 flex items-center justify-center">
              <Zap size={18} className="text-red-400" />
            </div>
            <div>
              <h3 className="text-white font-semibold">Deadlock Detection Demo</h3>
              <p className="text-slate-500 text-xs">Two transactions fight over the same rows — PostgreSQL detects the cycle</p>
            </div>
          </div>
          <button
            onClick={runDeadlock}
            disabled={loading.deadlock}
            className="btn-danger flex items-center gap-2"
          >
            <Play size={14} />
            {loading.deadlock ? 'Running...' : 'Trigger Deadlock'}
          </button>
        </div>

        {/* Scenario diagram */}
        <div className="bg-black/30 rounded-xl p-4 mb-4 font-mono text-xs">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <p className="text-blue-400 font-bold mb-2">Transaction A</p>
              <p className="text-green-400">BEGIN;</p>
              <p className="text-slate-400">SELECT ... WHERE camp_id=1, resource_id=<span className="text-yellow-300">1</span> FOR UPDATE; ✓</p>
              <p className="text-slate-600">-- waiting for row 2...</p>
              <p className="text-red-400">SELECT ... WHERE camp_id=1, resource_id=<span className="text-yellow-300">2</span> FOR UPDATE; ⏳</p>
            </div>
            <div>
              <p className="text-purple-400 font-bold mb-2">Transaction B</p>
              <p className="text-green-400">BEGIN;</p>
              <p className="text-slate-400">SELECT ... WHERE camp_id=1, resource_id=<span className="text-yellow-300">2</span> FOR UPDATE; ✓</p>
              <p className="text-slate-600">-- waiting for row 1...</p>
              <p className="text-red-400">SELECT ... WHERE camp_id=1, resource_id=<span className="text-yellow-300">1</span> FOR UPDATE; ⏳</p>
            </div>
          </div>
          <div className="mt-3 border-t border-white/10 pt-3 text-center text-red-400 font-bold">
            ↕ Circular wait detected → PostgreSQL kills one TX → ERROR 40P01 deadlock detected
          </div>
        </div>

        {/* Live result */}
        {deadlockResult && (
          <div className="animate-slide-up">
            <div className={`flex items-center gap-2 mb-3 px-3 py-2 rounded-lg ${deadlockResult.deadlock_detected ? 'bg-red-500/10 border border-red-500/30' : 'bg-yellow-500/10 border border-yellow-500/30'}`}>
              <span className="text-2xl">{deadlockResult.deadlock_detected ? '🔴' : '⚠️'}</span>
              <div>
                <p className="text-white font-semibold">
                  {deadlockResult.deadlock_detected ? 'DEADLOCK DETECTED!' : 'No deadlock (try again)'}
                </p>
                {deadlockResult.deadlock_detected && (
                  <p className="text-red-400 text-xs font-mono">SQLSTATE: {deadlockResult.sqlstate} — ERROR 40P01 deadlock detected</p>
                )}
              </div>
            </div>
            <div className="terminal max-h-72 overflow-y-auto">
              {deadlockResult.steps?.map((s, i) => (
                <div key={i} className={s.error ? 'err' : s.msg?.includes('DEADLOCK') ? 'err' : ''}>
                  <span className="text-slate-600">[step {s.step}] </span>
                  {s.msg}
                  {s.error && <div className="err ml-8">ERROR: {s.error}</div>}
                  {s.sqlstate && <div className="warn ml-8">SQLSTATE: {s.sqlstate}</div>}
                </div>
              ))}
              {deadlockResult.explanation && (
                <div className="mt-2 pt-2 border-t border-white/10 text-slate-400">{deadlockResult.explanation}</div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* ── Window Functions Demo ──────────────────────── */}
      <div className="glass rounded-2xl p-6 mb-6 border border-blue-500/20">
        <div className="flex items-start justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-500/15 border border-blue-500/20 flex items-center justify-center">
              <Database size={18} className="text-blue-400" />
            </div>
            <div>
              <h3 className="text-white font-semibold">Window Functions: RANK() + SUM() OVER (PARTITION BY)</h3>
              <p className="text-slate-500 text-xs">Ranks resources within each camp and computes per-camp totals</p>
            </div>
          </div>
          <button onClick={runWindow} disabled={loading.window} className="btn-secondary flex items-center gap-2">
            <Play size={14} /> {loading.window ? 'Querying...' : 'Run Query'}
          </button>
        </div>

        <div className="bg-black/30 rounded-xl p-4 mb-4 font-mono text-xs text-green-400">
          <span className="text-blue-400">SELECT</span> camp_name, resource_name, quantity,{'\n'}
          {'       '}<span className="text-yellow-300">RANK() OVER (PARTITION BY camp_id ORDER BY quantity DESC)</span> AS resource_rank,{'\n'}
          {'       '}<span className="text-yellow-300">SUM(quantity) OVER (PARTITION BY camp_id)</span> AS camp_total_stock{'\n'}
          <span className="text-blue-400">FROM</span> camp_resource_summary;
        </div>

        {windowResult && (
          <div className="glass rounded-xl border border-white/5 overflow-hidden animate-slide-up">
            <table className="data-table text-xs">
              <thead>
                <tr>
                  <th>Camp</th>
                  <th>Resource</th>
                  <th className="text-right">Quantity</th>
                  <th className="text-center text-yellow-400">RANK()</th>
                  <th className="text-right text-yellow-400">Camp Total</th>
                  <th>Occupancy %</th>
                </tr>
              </thead>
              <tbody>
                {windowResult.rows?.map((r, i) => (
                  <tr key={i}>
                    <td className="text-slate-300">{r.camp_name}</td>
                    <td className="text-white">{r.resource_name}</td>
                    <td className="text-right font-mono text-orange-400">{Number(r.quantity).toLocaleString()}</td>
                    <td className="text-center font-mono text-yellow-300 font-bold">{r.resource_rank}</td>
                    <td className="text-right font-mono text-blue-400">{Number(r.camp_total_stock).toLocaleString()}</td>
                    <td>
                      <div className="flex items-center gap-2">
                        <div className="flex-1 h-1.5 rounded-full bg-surface-600">
                          <div className="h-full rounded-full bg-green-500" style={{ width: `${Math.min(100, r.occupancy_pct)}%` }} />
                        </div>
                        <span className="text-xs text-slate-500 w-10 text-right">{r.occupancy_pct}%</span>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ── JSONB Operators Demo ───────────────────────── */}
      <div className="glass rounded-2xl p-6 border border-orange-500/20">
        <div className="flex items-start justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-orange-500/15 border border-orange-500/20 flex items-center justify-center">
              <Cpu size={18} className="text-orange-400" />
            </div>
            <div>
              <h3 className="text-white font-semibold">JSONB Operators: <code className="text-orange-300">-&gt;</code>, <code className="text-orange-300">?</code>, <code className="text-orange-300">jsonb_array_length()</code></h3>
              <p className="text-slate-500 text-xs">Querying the disaster.metadata JSONB column with native PostgreSQL operators</p>
            </div>
          </div>
          <button onClick={runJsonb} disabled={loading.jsonb} className="btn-secondary flex items-center gap-2">
            <Play size={14} /> {loading.jsonb ? 'Querying...' : 'Run Query'}
          </button>
        </div>

        <div className="bg-black/30 rounded-xl p-4 mb-4 font-mono text-xs text-green-400">
          <span className="text-blue-400">SELECT</span> name,{'\n'}
          {'  '}metadata <span className="text-yellow-300">-&gt;</span> <span className="text-orange-300">'coordinates'</span> AS coordinates,{'\n'}
          {'  '}metadata <span className="text-yellow-300">-&gt;</span> <span className="text-orange-300">'agencies'</span>    AS agencies,{'\n'}
          {'  '}<span className="text-yellow-300">jsonb_array_length</span>(metadata-&gt;<span className="text-orange-300">'agencies'</span>) AS agency_count{'\n'}
          <span className="text-blue-400">FROM</span> disaster{'\n'}
          <span className="text-blue-400">WHERE</span> metadata <span className="text-yellow-300">?</span> <span className="text-orange-300">'agencies'</span>;{'  '}<span className="text-slate-600">-- key existence check</span>
        </div>

        {jsonbResult && (
          <div className="space-y-3 animate-slide-up">
            {jsonbResult.rows?.map((r, i) => (
              <div key={i} className="bg-white/[0.03] rounded-xl p-4 border border-white/5">
                <p className="text-white font-medium mb-2">{r.name}</p>
                <div className="grid grid-cols-3 gap-4 text-xs">
                  <div>
                    <p className="text-slate-500 mb-1">coordinates <span className="text-yellow-300">(-&gt;)</span></p>
                    <code className="text-orange-400">{JSON.stringify(r.coordinates)}</code>
                  </div>
                  <div>
                    <p className="text-slate-500 mb-1">agencies <span className="text-yellow-300">(-&gt;)</span></p>
                    <code className="text-orange-400">{JSON.stringify(r.agencies)}</code>
                  </div>
                  <div>
                    <p className="text-slate-500 mb-1">agency_count <span className="text-yellow-300">(jsonb_array_length)</span></p>
                    <code className="text-blue-400 text-xl font-bold">{r.agency_count}</code>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

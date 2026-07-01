import { useEffect, useState } from 'react'
import axios from 'axios'
import { PageHeader, Loading, ErrorMsg } from '../components/UI'
import { ClipboardList, RefreshCw } from 'lucide-react'

export default function AuditLog() {
  const [logs, setLogs]       = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError]     = useState(null)
  const [table, setTable]     = useState('')

  const load = () => {
    setLoading(true)
    axios.get('/api/audit-log', { params: table ? { table, limit: 50 } : { limit: 50 } })
      .then(r => setLogs(r.data))
      .catch(e => setError(e.response?.data?.error || e.message))
      .finally(() => setLoading(false))
  }

  useEffect(() => { load() }, [table])

  const opColor = op => ({ INSERT: 'text-green-400', UPDATE: 'text-yellow-400', DELETE: 'text-red-400' }[op] || 'text-slate-400')

  return (
    <div className="p-8 animate-fade-in">
      <PageHeader title="Audit Log" subtitle="Auto-written by PostgreSQL triggers on DML operations">
        <select className="form-select w-52" value={table} onChange={e => setTable(e.target.value)}>
          <option value="">All Tables</option>
          <option value="aid_distribution">aid_distribution</option>
          <option value="rescue_team">rescue_team</option>
        </select>
        <button onClick={load} className="btn-secondary flex items-center gap-2">
          <RefreshCw size={14} /> Refresh
        </button>
      </PageHeader>

      <div className="bg-blue-500/10 border border-blue-500/20 rounded-xl px-4 py-3 text-blue-400 text-xs mb-5">
        💡 <strong>How triggers write this:</strong> Every INSERT on <code className="bg-black/30 px-1 rounded">aid_distribution</code> fires
        <code className="bg-black/30 px-1 rounded mx-1">trg_distribution_after_insert</code> which auto-inserts a row here with
        <code className="bg-black/30 px-1 rounded mx-1">old_values</code> / <code className="bg-black/30 px-1 rounded">new_values</code> as JSONB.
        Every UPDATE/DELETE on <code className="bg-black/30 px-1 rounded mx-1">rescue_team</code> fires
        <code className="bg-black/30 px-1 rounded">trg_rescue_team_audit</code>.
      </div>

      {loading ? <Loading /> : error ? <ErrorMsg message={error} /> : (
        <div className="glass rounded-2xl border border-white/5 overflow-hidden">
          <table className="data-table">
            <thead>
              <tr>
                <th>#</th>
                <th>Table</th>
                <th>Operation</th>
                <th>Record ID</th>
                <th>New Values (JSONB)</th>
                <th>Old Values (JSONB)</th>
                <th>Changed By</th>
                <th>Timestamp</th>
              </tr>
            </thead>
            <tbody>
              {logs.map(l => (
                <tr key={l.id}>
                  <td className="text-slate-600 font-mono text-xs">{l.id}</td>
                  <td><code className="text-orange-300 bg-orange-500/10 rounded px-1.5 py-0.5 text-xs">{l.table_name}</code></td>
                  <td><span className={`font-bold font-mono text-xs ${opColor(l.operation)}`}>{l.operation}</span></td>
                  <td className="text-slate-400 font-mono text-xs text-center">{l.record_id}</td>
                  <td>
                    {l.new_values
                      ? <pre className="text-xs text-green-400 font-mono max-w-xs overflow-x-auto">{JSON.stringify(l.new_values, null, 1)}</pre>
                      : <span className="text-slate-700">—</span>}
                  </td>
                  <td>
                    {l.old_values
                      ? <pre className="text-xs text-red-400 font-mono max-w-xs overflow-x-auto">{JSON.stringify(l.old_values, null, 1)}</pre>
                      : <span className="text-slate-700">—</span>}
                  </td>
                  <td className="text-slate-500 text-xs">{l.changed_by}</td>
                  <td className="text-slate-500 text-xs">{new Date(l.changed_at).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {logs.length === 0 && (
            <div className="text-center py-12 text-slate-600">
              <ClipboardList size={32} className="mx-auto mb-2 opacity-30" />
              <p className="text-sm">No audit entries yet — distribute some aid or recall a team to generate logs</p>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

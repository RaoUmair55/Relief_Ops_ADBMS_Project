import { useEffect, useState } from 'react'
import axios from 'axios'
import { Badge, PageHeader, Loading, ErrorMsg } from '../components/UI'
import { UserCheck, UserX, Phone } from 'lucide-react'

const STATUS_ORDER = { deployed: 0, standby: 1, returning: 2, off_duty: 3 }

export default function RescueTeams() {
  const [teams, setTeams]       = useState([])
  const [loading, setLoading]   = useState(true)
  const [error, setError]       = useState(null)
  const [filter, setFilter]     = useState('')
  const [actionLoading, setActionLoading] = useState(null)

  const load = () => {
    setLoading(true)
    axios.get('/api/rescue-teams', { params: filter ? { status: filter } : {} })
      .then(r => setTeams([...r.data].sort((a, b) => (STATUS_ORDER[a.status] ?? 9) - (STATUS_ORDER[b.status] ?? 9))))
      .catch(e => setError(e.response?.data?.error || e.message))
      .finally(() => setLoading(false))
  }

  useEffect(() => { load() }, [filter])

  const recall = async (id) => {
    setActionLoading(id)
    try {
      await axios.patch(`/api/rescue-teams/${id}/recall`)
      load()
    } catch (e) { alert(e.response?.data?.error || e.message) }
    finally { setActionLoading(null) }
  }

  const statusIcon = s => s === 'deployed' ? '🔵' : s === 'standby' ? '🟡' : s === 'returning' ? '🟠' : '⚫'

  return (
    <div className="p-8 animate-fade-in">
      <PageHeader title="Rescue Teams" subtitle="Team status and deployment — updates trigger audit log">
        <div className="flex gap-2">
          {['','deployed','standby','returning'].map(s => (
            <button key={s} onClick={() => setFilter(s)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all
                ${filter === s ? 'bg-orange-500 text-white' : 'bg-white/5 text-slate-400 hover:bg-white/10'}`}>
              {s || 'All'}
            </button>
          ))}
        </div>
      </PageHeader>

      {loading ? <Loading /> : error ? <ErrorMsg message={error} /> : (
        <div className="glass rounded-2xl border border-white/5 overflow-hidden">
          <table className="data-table">
            <thead>
              <tr>
                <th>Team</th>
                <th>Leader</th>
                <th>Members</th>
                <th>Specialization</th>
                <th>Status</th>
                <th>Camp</th>
                <th>Deployed</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {teams.map(t => (
                <tr key={t.id}>
                  <td>
                    <p className="text-white font-medium">{t.team_name}</p>
                  </td>
                  <td className="text-slate-400">{t.leader_name}</td>
                  <td className="text-center text-white font-mono">{t.member_count}</td>
                  <td className="text-slate-400 text-xs">{t.specialization || '—'}</td>
                  <td>
                    <span className={`badge-${t.status} px-2.5 py-0.5 rounded-full text-xs font-semibold`}>
                      {statusIcon(t.status)} {t.status}
                    </span>
                  </td>
                  <td>
                    {t.camp_name
                      ? <span className="text-slate-400 text-xs">{t.camp_name}</span>
                      : <span className="text-slate-600 text-xs">Unassigned</span>}
                  </td>
                  <td className="text-slate-500 text-xs">
                    {t.deployed_at ? new Date(t.deployed_at).toLocaleDateString() : '—'}
                  </td>
                  <td>
                    {t.status === 'deployed' && (
                      <button
                        onClick={() => recall(t.id)}
                        disabled={actionLoading === t.id}
                        className="px-3 py-1 rounded-lg text-xs font-semibold bg-yellow-500/15 text-yellow-400 border border-yellow-500/20
                          hover:bg-yellow-500/25 transition-all disabled:opacity-50"
                      >
                        {actionLoading === t.id ? '...' : 'Recall'}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {teams.length === 0 && (
            <div className="text-center py-10 text-slate-600">No teams found</div>
          )}
        </div>
      )}

      <div className="mt-4 bg-blue-500/10 border border-blue-500/20 rounded-xl px-4 py-3 text-blue-400 text-xs">
        💡 <strong>ADBMS Trigger:</strong> Every status change (Deploy/Recall) fires <code className="bg-black/30 px-1 rounded">trg_rescue_team_audit</code> which writes the old vs new status to <code className="bg-black/30 px-1 rounded">audit_log</code>.
        Check the Audit Log page to see the entries.
      </div>
    </div>
  )
}

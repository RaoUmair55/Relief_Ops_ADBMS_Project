import { useEffect, useState, useContext } from 'react'
import axios from 'axios'
import StatCard from '../components/StatCard'
import { Badge, Loading, ErrorMsg } from '../components/UI'
import { ToastContext } from '../context/ToastContext'
import {
  AlertTriangle, Tent, Users, Truck,
  HandHeart, Activity, TrendingUp, Clock
} from 'lucide-react'

export default function Dashboard() {
  const { addToast } = useContext(ToastContext)
  const [data, setData]   = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    const fetchData = async () => {
      try {
        const res = await axios.get('/api/dashboard')
        setData(res.data)
        setError(null)
      } catch (e) {
        const msg = e.response?.data?.error || e.message
        setError(msg)
        addToast(`⚠ Dashboard error: ${msg}`, 'error')
      } finally {
        setLoading(false)
      }
    }

    fetchData()
    // Auto-refresh every 10 seconds
    const interval = setInterval(fetchData, 10000)
    return () => clearInterval(interval)
  }, [addToast])

  if (loading) return <div className="p-8"><Loading /></div>
  if (error)   return <div className="p-8"><ErrorMsg message={error} /></div>

  const { stats, recentActivity, activeDisasters } = data

  return (
    <div className="p-8 animate-fade-in">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center gap-2 mb-1">
          <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
          <span className="text-red-400 text-xs font-semibold uppercase tracking-widest">Live Operations</span>
        </div>
        <h1 className="text-3xl font-bold text-white">Operations Dashboard</h1>
        <p className="text-slate-500 text-sm mt-1">Real-time disaster relief coordination overview (auto-refreshing)</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <StatCard label="Active Disasters"   value={stats.active_disasters}  icon={AlertTriangle} color="red"    sub="Currently responding" />
        <StatCard label="Active Camps"       value={stats.active_camps}      icon={Tent}          color="orange" sub="Operational relief camps" />
        <StatCard label="Deployed Teams"     value={stats.deployed_teams}    icon={Users}         color="blue"   sub={`of ${stats.total_teams} total`} />
        <StatCard label="Available Vehicles" value={stats.available_vehicles}icon={Truck}         color="green"  sub={`of ${stats.total_vehicles} total`} />
        <StatCard label="Total Displaced"    value={Number(stats.total_displaced).toLocaleString()} icon={Activity} color="yellow" sub="Across all camps" />
        <StatCard label="Distributions (24h)"value={stats.distributions_24h} icon={HandHeart}     color="purple" sub="Aid shipments today" />
        <StatCard label="Total Teams"        value={stats.total_teams}       icon={Users}         color="blue"   sub="All rescue teams" />
        <StatCard label="Total Vehicles"     value={stats.total_vehicles}    icon={Truck}         color="green"  sub="Fleet size" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Active Disasters */}
        <div className="glass rounded-2xl p-5">
          <div className="flex items-center gap-2 mb-4">
            <AlertTriangle size={16} className="text-orange-400" />
            <h3 className="text-white font-semibold">Active Disasters</h3>
          </div>
          <div className="space-y-3">
            {activeDisasters.map(d => (
              <div key={d.id} className="bg-white/[0.03] rounded-xl p-4 border border-white/5 hover:border-orange-500/20 transition-colors">
                <div className="flex items-start justify-between gap-2 mb-2">
                  <div>
                    <p className="text-white font-medium text-sm">{d.name}</p>
                    <p className="text-slate-500 text-xs mt-0.5">{d.location}</p>
                  </div>
                  <Badge value={d.severity} />
                </div>
                <div className="flex items-center gap-4 text-xs text-slate-500">
                  <span className="flex items-center gap-1"><Tent size={11} /> {d.camp_count} camps</span>
                  <span className="flex items-center gap-1"><Users size={11} /> {d.team_count} teams</span>
                  <span className="flex items-center gap-1"><TrendingUp size={11} /> {Number(d.total_displaced).toLocaleString()} displaced</span>
                </div>
              </div>
            ))}
            {activeDisasters.length === 0 && (
              <p className="text-slate-600 text-sm text-center py-6">No active disasters</p>
            )}
          </div>
        </div>

        {/* Recent Activity */}
        <div className="glass rounded-2xl p-5">
          <div className="flex items-center gap-2 mb-4">
            <Clock size={16} className="text-orange-400" />
            <h3 className="text-white font-semibold">Recent Aid Distributions</h3>
          </div>
          <div className="space-y-2">
            {recentActivity.map((a, i) => (
              <div key={i} className="flex items-center gap-3 p-3 rounded-xl hover:bg-white/[0.03] transition-colors">
                <div className="w-8 h-8 rounded-lg bg-orange-500/15 border border-orange-500/20 flex items-center justify-center shrink-0">
                  <HandHeart size={14} className="text-orange-400" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-white text-sm font-medium truncate">
                    {a.quantity} × {a.resource_name}
                  </p>
                  <p className="text-slate-500 text-xs">{a.camp_name} · {a.distributed_by}</p>
                </div>
                <p className="text-slate-600 text-xs shrink-0">
                  {new Date(a.distributed_at).toLocaleDateString()}
                </p>
              </div>
            ))}
            {recentActivity.length === 0 && (
              <p className="text-slate-600 text-sm text-center py-6">No recent activity</p>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}


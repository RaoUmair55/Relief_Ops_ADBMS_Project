import { useEffect, useState } from 'react'
import { NavLink } from 'react-router-dom'
import axios from 'axios'
import {
  LayoutDashboard, AlertTriangle, Tent, Package,
  Users, Truck, HandHeart, Cpu, ClipboardList, ShieldAlert
} from 'lucide-react'

const nav = [
  { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/disasters', icon: AlertTriangle, label: 'Disasters' },
  { to: '/camps', icon: Tent, label: 'Relief Camps' },
  { to: '/resources', icon: Package, label: 'Resources' },
  { to: '/rescue-teams', icon: Users, label: 'Rescue Teams' },
  { to: '/vehicles', icon: Truck, label: 'Vehicles' },
  { to: '/distributions', icon: HandHeart, label: 'Aid Distribution' },
  { to: '/concurrency', icon: Cpu, label: 'Concurrency Demo' },
  { to: '/audit-log', icon: ClipboardList, label: 'Audit Log' },
]

export default function Sidebar() {
  const [activeDisasters, setActiveDisasters] = useState(0)

  useEffect(() => {
    const fetchDisasters = async () => {
      try {
        const res = await axios.get('/api/dashboard')
        setActiveDisasters(res.data.stats.active_disasters || 0)
      } catch (err) {
        console.error('Failed to fetch active disasters:', err)
      }
    }

    fetchDisasters()
    // Refresh every 10 seconds
    const interval = setInterval(fetchDisasters, 10000)
    return () => clearInterval(interval)
  }, [])

  return (
    <aside className="w-64 shrink-0 h-screen flex flex-col glass border-r border-white/5 overflow-y-auto">
      {/* Logo */}
      <div className="px-5 py-6 border-b border-white/5">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-orange-500 to-red-600 flex items-center justify-center shadow-lg shadow-orange-500/30">
            <ShieldAlert size={18} className="text-white" />
          </div>
          <div>
            <h1 className="text-white font-bold text-base leading-tight">ReliefOps</h1>
            <p className="text-slate-500 text-[11px] font-medium">Disaster Coordination</p>
          </div>
        </div>
      </div>

      {/* Status pill */}
      <div className="px-4 py-3">
        <div className="flex items-center gap-2 bg-red-500/10 border border-red-500/20 rounded-xl px-3 py-2">
          <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse-slow" />
          <span className="text-red-400 text-xs font-semibold">{activeDisasters} Active Disaster{activeDisasters !== 1 ? 's' : ''}</span>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 py-2 space-y-0.5">
        <p className="text-slate-600 text-[10px] font-bold uppercase tracking-widest px-3 py-2">
          Operations
        </p>
        {nav.slice(0, 7).map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
          >
            <Icon size={16} />
            <span>{label}</span>
          </NavLink>
        ))}

        <p className="text-slate-600 text-[10px] font-bold uppercase tracking-widest px-3 py-2 mt-4">
          ADBMS Features
        </p>
        {nav.slice(7).map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
          >
            <Icon size={16} />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>

      {/* Footer */}
      <div className="px-5 py-4 border-t border-white/5">
        <p className="text-slate-600 text-[10px]">PostgreSQL 18 · Node.js · React</p>
        <p className="text-slate-700 text-[10px]">ADBMS Project 2026</p>
      </div>
    </aside>
  )
}

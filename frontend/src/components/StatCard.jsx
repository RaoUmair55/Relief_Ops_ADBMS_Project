export default function StatCard({ label, value, icon: Icon, color = 'orange', sub }) {
  const colors = {
    orange: 'from-orange-500/20 to-orange-600/5 border-orange-500/20 text-orange-400',
    red:    'from-red-500/20 to-red-600/5 border-red-500/20 text-red-400',
    blue:   'from-blue-500/20 to-blue-600/5 border-blue-500/20 text-blue-400',
    green:  'from-green-500/20 to-green-600/5 border-green-500/20 text-green-400',
    purple: 'from-purple-500/20 to-purple-600/5 border-purple-500/20 text-purple-400',
    yellow: 'from-yellow-500/20 to-yellow-600/5 border-yellow-500/20 text-yellow-400',
  }
  const cls = colors[color] || colors.orange

  return (
    <div className="stat-card">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-slate-500 text-xs font-semibold uppercase tracking-wider mb-1">{label}</p>
          <p className="text-white text-3xl font-bold tracking-tight">{value ?? '—'}</p>
          {sub && <p className="text-slate-500 text-xs mt-1">{sub}</p>}
        </div>
        <div className={`w-11 h-11 rounded-xl bg-gradient-to-br ${cls} border flex items-center justify-center`}>
          {Icon && <Icon size={20} className={cls.split(' ').find(c => c.startsWith('text-'))} />}
        </div>
      </div>
    </div>
  )
}

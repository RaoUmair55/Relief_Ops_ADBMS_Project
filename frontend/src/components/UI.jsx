export function Badge({ value, type = 'severity' }) {
  const v = (value || '').toLowerCase()
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold badge-${v}`}>
      {value}
    </span>
  )
}

export function PageHeader({ title, subtitle, children }) {
  return (
    <div className="flex items-start justify-between mb-6">
      <div>
        <h2 className="text-2xl font-bold text-white">{title}</h2>
        {subtitle && <p className="text-slate-500 text-sm mt-0.5">{subtitle}</p>}
      </div>
      {children && <div className="flex items-center gap-2">{children}</div>}
    </div>
  )
}

export function Loading() {
  return (
    <div className="flex items-center justify-center h-48">
      <div className="w-8 h-8 border-2 border-orange-500/30 border-t-orange-500 rounded-full animate-spin" />
    </div>
  )
}

export function ErrorMsg({ message }) {
  return (
    <div className="bg-red-500/10 border border-red-500/20 rounded-xl p-4 text-red-400 text-sm">
      ⚠ {message}
    </div>
  )
}

export function EmptyState({ message = 'No data found' }) {
  return (
    <div className="flex flex-col items-center justify-center h-48 text-slate-600">
      <div className="text-4xl mb-2">📭</div>
      <p className="text-sm">{message}</p>
    </div>
  )
}

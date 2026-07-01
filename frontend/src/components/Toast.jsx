import { useContext } from 'react'
import { X, AlertCircle, CheckCircle, AlertTriangle, Info } from 'lucide-react'
import { ToastContext } from '../context/ToastContext'

const iconMap = {
  success: { icon: CheckCircle, color: 'text-green-400', bg: 'bg-green-500/10', border: 'border-green-500/20' },
  error: { icon: AlertCircle, color: 'text-red-400', bg: 'bg-red-500/10', border: 'border-red-500/20' },
  warning: { icon: AlertTriangle, color: 'text-yellow-400', bg: 'bg-yellow-500/10', border: 'border-yellow-500/20' },
  info: { icon: Info, color: 'text-blue-400', bg: 'bg-blue-500/10', border: 'border-blue-500/20' },
}

function Toast({ toast }) {
  const { removeToast } = useContext(ToastContext)
  const config = iconMap[toast.type] || iconMap.info
  const Icon = config.icon

  return (
    <div className={`flex items-center gap-3 px-4 py-3 rounded-lg ${config.bg} border ${config.border} backdrop-blur-sm animate-slide-up max-w-md`}>
      <Icon size={18} className={config.color} />
      <p className="text-white text-sm flex-1">{toast.message}</p>
      <button onClick={() => removeToast(toast.id)} className="hover:opacity-70 transition-opacity">
        <X size={16} className="text-slate-500" />
      </button>
    </div>
  )
}

export function ToastContainer() {
  const { toasts } = useContext(ToastContext)

  return (
    <div className="fixed bottom-6 right-6 space-y-2 pointer-events-none z-50">
      {toasts.map(toast => (
        <div key={toast.id} className="pointer-events-auto">
          <Toast toast={toast} />
        </div>
      ))}
    </div>
  )
}

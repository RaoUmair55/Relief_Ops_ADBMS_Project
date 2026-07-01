import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { ToastProvider } from './context/ToastContext'
import { ToastContainer } from './components/Toast'
import Sidebar from './components/Sidebar'
import Dashboard from './pages/Dashboard'
import Disasters from './pages/Disasters'
import Camps from './pages/Camps'
import Resources from './pages/Resources'
import RescueTeams from './pages/RescueTeams'
import Vehicles from './pages/Vehicles'
import Distributions from './pages/Distributions'
import ConcurrencyDemo from './pages/ConcurrencyDemo'
import AuditLog from './pages/AuditLog'

export default function App() {
  return (
    <ToastProvider>
      <BrowserRouter>
        <div className="flex h-screen overflow-hidden bg-surface-900">
          <Sidebar />
          <main className="flex-1 overflow-y-auto">
            <Routes>
              <Route path="/"               element={<Navigate to="/dashboard" replace />} />
              <Route path="/dashboard"      element={<Dashboard />} />
              <Route path="/disasters"      element={<Disasters />} />
              <Route path="/camps"          element={<Camps />} />
              <Route path="/resources"      element={<Resources />} />
              <Route path="/rescue-teams"   element={<RescueTeams />} />
              <Route path="/vehicles"       element={<Vehicles />} />
              <Route path="/distributions"  element={<Distributions />} />
              <Route path="/concurrency"    element={<ConcurrencyDemo />} />
              <Route path="/audit-log"      element={<AuditLog />} />
            </Routes>
          </main>
        </div>
        <ToastContainer />
      </BrowserRouter>
    </ToastProvider>
  )
}

import { Navigate, Outlet } from 'react-router'
import { MissionNavbar } from '../components/MissionNavbar'
import { useMissionStore } from '../store/useMissionStore'

export function OpsLayout() {
  const playerName = useMissionStore((state) => state.playerName)
  const role = useMissionStore((state) => state.role)
  const status = useMissionStore((state) => state.status)

  if (!playerName || !role) {
    return <Navigate to="/" replace />
  }

  return (
    <div
      className="mission-shell flex min-h-screen flex-col text-slate-100"
      data-critical={status === 'critical'}
    >
      <MissionNavbar />
      <main className="panel-grid mx-auto flex w-full max-w-[1280px] flex-1 flex-col gap-4 px-4 py-4 md:px-6 md:py-6">
        <Outlet />
      </main>
    </div>
  )
}


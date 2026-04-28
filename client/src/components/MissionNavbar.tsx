import { NavLink, useNavigate } from 'react-router'
import { useMissionStore } from '../store/useMissionStore'

const roleLabels = {
  monitor: 'Monitor',
  technician: 'Tecnico',
}

const statusLabels = {
  stable: 'Estable',
  warning: 'Alerta',
  critical: 'Critico',
}

export function MissionNavbar() {
  const navigate = useNavigate()
  const playerName = useMissionStore((state) => state.playerName)
  const role = useMissionStore((state) => state.role)
  const status = useMissionStore((state) => state.status)
  const connected = useMissionStore((state) => state.connected)
  const abortMission = useMissionStore((state) => state.abortMission)

  if (!role) {
    return null
  }

  const navItems =
    role === 'monitor'
      ? [{ to: '/ops/monitor', label: 'Panel Monitor' }]
      : [{ to: '/ops/bridge', label: 'Panel Tecnico' }]

  const handleAbort = () => {
    abortMission()
    navigate('/', { replace: true })
  }

  const statusTone =
    status === 'critical'
      ? 'bg-red-500/20 text-red-200 border-red-300/40'
      : status === 'warning'
        ? 'bg-amber-500/20 text-amber-200 border-amber-300/40'
        : 'bg-emerald-500/20 text-emerald-100 border-emerald-300/40'

  return (
    <header className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-700/80 bg-slate-950/80 px-5 py-4 backdrop-blur-sm">
      <div className="flex min-w-52 flex-col">
        <span className="text-xs uppercase tracking-[0.22em] text-cyan-300/80">
          Operador
        </span>
        <strong className="text-lg font-semibold text-slate-100">{playerName}</strong>
      </div>

      <nav className="flex items-center gap-2">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) =>
              `rounded-md border px-3 py-2 text-sm font-semibold transition ${
                isActive
                  ? 'border-cyan-300/70 bg-cyan-400/20 text-cyan-100'
                  : 'border-slate-600 bg-slate-900/70 text-slate-300 hover:border-cyan-400/60 hover:text-cyan-100'
              }`
            }
          >
            {item.label}
          </NavLink>
        ))}
      </nav>

      <div className="ml-auto flex flex-wrap items-center gap-2">
        <span className="rounded-md border border-slate-600 bg-slate-900/60 px-3 py-1 text-xs uppercase tracking-[0.16em] text-slate-300">
          Rol: {roleLabels[role]}
        </span>
        <span className={`rounded-md border px-3 py-1 text-xs font-semibold ${statusTone}`}>
          {statusLabels[status]}
        </span>
        <span
          className={`rounded-md border px-3 py-1 text-xs ${
            connected
              ? 'border-emerald-300/50 bg-emerald-500/15 text-emerald-200'
              : 'border-slate-500 bg-slate-700/60 text-slate-300'
          }`}
        >
          {connected ? 'Socket online' : 'Socket offline'}
        </span>
        <button
          type="button"
          onClick={handleAbort}
          className="rounded-md border border-red-300/40 bg-red-500/15 px-3 py-2 text-sm font-semibold text-red-100 transition hover:bg-red-500/30"
        >
          Abortar Mision
        </button>
      </div>
    </header>
  )
}


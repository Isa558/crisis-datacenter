import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router'
import { type OperatorRole, useMissionStore } from '../store/useMissionStore'

export function LobbyPage() {
  const navigate = useNavigate()
  const connectSocket = useMissionStore((state) => state.connectSocket)
  const setSession = useMissionStore((state) => state.setSession)
  const isConnecting = useMissionStore((state) => state.isConnecting)
  const connected = useMissionStore((state) => state.connected)
  const connectionError = useMissionStore((state) => state.connectionError)
  const defaultUrl = useMissionStore((state) => state.serverUrl)

  const [playerName, setPlayerName] = useState('')
  const [role, setRole] = useState<OperatorRole>('monitor')
  const [serverUrl, setServerUrl] = useState(defaultUrl)
  const [localError, setLocalError] = useState<string | null>(null)

  const startMission = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    if (!playerName.trim()) {
      setLocalError('Ingresa un nombre de operador para continuar.')
      return
    }

    setLocalError(null)
    setSession({
      playerName: playerName.trim(),
      role,
      serverUrl: serverUrl.trim(),
    })
    connectSocket()

    navigate(role === 'monitor' ? '/ops/monitor' : '/ops/bridge')
  }

  return (
    <div className="flex min-h-screen items-center justify-center px-4 py-6">
      <div className="w-full max-w-[980px] rounded-xl border border-slate-700/80 bg-slate-950/70 p-6 shadow-[0_20px_70px_rgba(0,0,0,0.45)] backdrop-blur-sm md:p-8">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-[0.28em] text-cyan-300/80">
              Crisis Datacenter
            </p>
            <h1 className="mt-2 text-3xl font-semibold text-slate-100 md:text-4xl">
              Centro de Mando Operacional
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-slate-300">
              Registra al jugador, selecciona su rol y conecta el socket para
              empezar la misión en tiempo real.
            </p>
          </div>
          <span
            className={`rounded-md border px-3 py-2 text-xs font-semibold uppercase tracking-[0.16em] ${
              connected
                ? 'border-emerald-300/50 bg-emerald-500/15 text-emerald-200'
                : 'border-slate-500 bg-slate-800/80 text-slate-300'
            }`}
          >
            {connected ? 'Socket conectado' : 'Sin conexion activa'}
          </span>
        </div>

        <form onSubmit={startMission} className="grid gap-6 md:grid-cols-[1.2fr_1fr]">
          <section className="space-y-4 rounded-lg border border-slate-700/80 bg-slate-900/60 p-4">
            <label className="block space-y-2">
              <span className="text-xs uppercase tracking-[0.2em] text-slate-300">
                Nombre del jugador
              </span>
              <input
                value={playerName}
                onChange={(event) => setPlayerName(event.target.value)}
                placeholder="Ej. Camila Ops"
                className="w-full rounded-md border border-slate-600 bg-slate-950/80 px-3 py-2 text-slate-100 outline-none transition focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/25"
              />
            </label>

            <div className="space-y-2">
              <span className="text-xs uppercase tracking-[0.2em] text-slate-300">
                URL del servidor de crisis
              </span>
              <input
                value={serverUrl}
                onChange={(event) => setServerUrl(event.target.value)}
                placeholder="http://localhost:4000"
                className="w-full rounded-md border border-slate-600 bg-slate-950/80 px-3 py-2 text-slate-100 outline-none transition focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/25"
              />
            </div>

            <button
              type="submit"
              className="w-full rounded-md border border-cyan-300/60 bg-cyan-400/20 px-4 py-3 text-sm font-semibold uppercase tracking-[0.14em] text-cyan-100 transition hover:bg-cyan-300/30 disabled:cursor-not-allowed disabled:opacity-60"
              disabled={isConnecting}
            >
              {isConnecting ? 'Conectando...' : 'Iniciar Mision'}
            </button>

            {(localError || connectionError) && (
              <p className="rounded-md border border-red-400/40 bg-red-500/10 px-3 py-2 text-sm text-red-200">
                {localError ?? connectionError}
              </p>
            )}
          </section>

          <section className="space-y-4 rounded-lg border border-slate-700/80 bg-slate-900/60 p-4">
            <p className="text-xs uppercase tracking-[0.2em] text-slate-300">
              Selecciona rol
            </p>
            <div className="grid gap-3">
              <button
                type="button"
                onClick={() => setRole('monitor')}
                className={`rounded-md border p-4 text-left transition ${
                  role === 'monitor'
                    ? 'border-cyan-300/80 bg-cyan-400/20'
                    : 'border-slate-600 bg-slate-950/60 hover:border-cyan-500/50'
                }`}
              >
                <p className="text-lg font-semibold text-slate-100">Monitor</p>
                <p className="mt-1 text-sm text-slate-300">
                  Solo lectura: temperatura de racks, ancho de banda y eventos de
                  intrusion.
                </p>
              </button>

              <button
                type="button"
                onClick={() => setRole('technician')}
                className={`rounded-md border p-4 text-left transition ${
                  role === 'technician'
                    ? 'border-cyan-300/80 bg-cyan-400/20'
                    : 'border-slate-600 bg-slate-950/60 hover:border-cyan-500/50'
                }`}
              >
                <p className="text-lg font-semibold text-slate-100">Tecnico</p>
                <p className="mt-1 text-sm text-slate-300">
                  Solo accion: controla enfriamiento, reinicia nodos y activa
                  firewall de emergencia.
                </p>
              </button>
            </div>
          </section>
        </form>
      </div>
    </div>
  )
}

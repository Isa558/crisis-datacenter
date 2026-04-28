import { useState, type FormEvent } from 'react'
import { Navigate } from 'react-router'
import { MetricBar } from '../components/MetricBar'
import {
  type TechAction,
  useMissionStore,
} from '../store/useMissionStore'

const quickActions: Array<{
  action: TechAction
  label: string
  description: string
}> = [
  {
    action: 'ventilate',
    label: 'Ventilar +10%',
    description: 'Incrementa flujo de aire para bajar temperatura general.',
  },
  {
    action: 'refrigerate',
    label: 'Refrigerar',
    description: 'Activa potencia extra en aires acondicionados.',
  },
  {
    action: 'restart_server',
    label: 'Reiniciar Nodos',
    description: 'Recupera servicios degradados y estabiliza carga.',
  },
  {
    action: 'emergency_firewall',
    label: 'Firewall Emergencia',
    description: 'Bloqueo agresivo para mitigar intrusion DDoS.',
  },
]

export function BridgePage() {
  const role = useMissionStore((state) => state.role)
  const connected = useMissionStore((state) => state.connected)
  const securityCode = useMissionStore((state) => state.securityCode)
  const metrics = useMissionStore((state) => state.metrics)
  const commandHistory = useMissionStore((state) => state.commandHistory)
  const lastResponse = useMissionStore((state) => state.lastResponse)
  const performAction = useMissionStore((state) => state.performAction)
  const submitTerminalCommand = useMissionStore((state) => state.submitTerminalCommand)

  const [command, setCommand] = useState('')

  if (role !== 'technician') {
    return <Navigate to="/ops/monitor" replace />
  }

  const onSubmitCommand = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!command.trim()) {
      return
    }

    submitTerminalCommand(command)
    setCommand('')
  }

  return (
    <section className="grid gap-4 xl:grid-cols-[1.2fr_1fr]">
      <div className="space-y-4">
        <div className="rounded-lg border border-slate-700/80 bg-slate-950/70 p-4">
          <h2 className="text-xl font-semibold text-slate-100">
            Puente Tecnico de Respuesta
          </h2>
          <p className="mt-1 text-sm text-slate-300">
            Ejecuta acciones sobre enfriamiento, servidores y firewall. Todos los
            cambios se sincronizan por socket en tiempo real.
          </p>
          <p
            className={`mt-2 text-xs uppercase tracking-[0.14em] ${
              connected ? 'text-emerald-300' : 'text-amber-300'
            }`}
          >
            {connected
              ? 'Conexion activa con servidor de crisis'
              : 'Sin conexion: operando en modo local'}
          </p>

          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {quickActions.map((item) => (
              <button
                key={item.action}
                type="button"
                onClick={() => performAction(item.action)}
                className="rounded-md border border-slate-600 bg-slate-900/90 p-3 text-left transition hover:border-cyan-400/60 hover:bg-slate-800/90 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <p className="text-sm font-semibold uppercase tracking-[0.12em] text-cyan-100">
                  {item.label}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-slate-300">
                  {item.description}
                </p>
              </button>
            ))}
          </div>
        </div>

        <div className="rounded-lg border border-slate-700/80 bg-slate-950/70 p-4">
          <h3 className="text-lg font-semibold text-slate-100">Terminal de comandos</h3>
          <p className="mt-1 text-sm text-slate-300">
            Sugerencia: usa <code className="rounded bg-slate-800 px-1 py-0.5">code {securityCode}</code>{' '}
            para validar protocolo de seguridad.
          </p>

          <form onSubmit={onSubmitCommand} className="mt-3 flex gap-2">
            <input
              value={command}
              onChange={(event) => setCommand(event.target.value)}
              placeholder="Escribe comando..."
              className="min-w-0 flex-1 rounded-md border border-slate-600 bg-slate-950/90 px-3 py-2 text-slate-100 outline-none transition focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/20"
            />
            <button
              type="submit"
              disabled={!command.trim()}
              className="rounded-md border border-cyan-300/60 bg-cyan-400/20 px-4 py-2 text-sm font-semibold text-cyan-100 transition hover:bg-cyan-300/30 disabled:cursor-not-allowed disabled:opacity-60"
            >
              Enviar
            </button>
          </form>

          <div className="mt-3 rounded-md border border-slate-700 bg-slate-900/80 p-3">
            <p className="text-xs uppercase tracking-[0.16em] text-slate-400">
              Ultima respuesta
            </p>
            <p className="mt-2 min-h-6 text-sm text-slate-200">
              {lastResponse ?? 'Sin respuesta aun.'}
            </p>
          </div>

          <div className="mt-3 rounded-md border border-slate-700 bg-slate-900/80 p-3">
            <p className="text-xs uppercase tracking-[0.16em] text-slate-400">
              Historial de terminal
            </p>
            <div className="mt-2 max-h-44 space-y-1 overflow-y-auto font-mono text-sm text-cyan-100">
              {commandHistory.length === 0 && (
                <p className="text-slate-400">Sin comandos enviados.</p>
              )}
              {commandHistory.map((entry, index) => (
                <p key={`${entry}-${index}`}>&gt; {entry}</p>
              ))}
            </div>
          </div>
        </div>
      </div>

      <aside className="space-y-4">
        <div className="rounded-lg border border-slate-700/80 bg-slate-950/70 p-4">
          <h3 className="text-lg font-semibold text-slate-100">Indicadores vivos</h3>
          <div className="mt-4 space-y-3">
            <MetricBar
              label="Potencia AC"
              value={metrics.coolingPower}
              max={100}
              unit="%"
              warningAt={75}
              criticalAt={92}
            />
            <MetricBar
              label="Ancho de banda"
              value={metrics.bandwidthUsage}
              max={100}
              unit="%"
              warningAt={70}
              criticalAt={90}
            />
            <MetricBar
              label="Intentos DDoS"
              value={metrics.ddosAttempts}
              max={35}
              warningAt={12}
              criticalAt={22}
            />
          </div>
        </div>

        <div className="rounded-lg border border-slate-700/80 bg-slate-950/70 p-4">
          <p className="text-xs uppercase tracking-[0.16em] text-slate-400">
            Estado de Firewall
          </p>
          <p
            className={`mt-2 rounded-md border px-3 py-2 text-sm font-semibold ${
              metrics.firewallEmergency
                ? 'border-red-300/40 bg-red-500/15 text-red-200'
                : 'border-emerald-300/40 bg-emerald-500/15 text-emerald-200'
            }`}
          >
            {metrics.firewallEmergency
              ? 'Firewall de emergencia activo'
              : 'Firewall en modo nominal'}
          </p>
        </div>
      </aside>
    </section>
  )
}

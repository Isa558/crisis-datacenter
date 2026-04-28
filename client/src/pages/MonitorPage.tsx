import { Navigate } from 'react-router'
import { MetricBar } from '../components/MetricBar'
import { useMissionStore } from '../store/useMissionStore'

const logTone: Record<string, string> = {
  info: 'border-cyan-400/40 bg-cyan-500/10 text-cyan-100',
  warning: 'border-amber-300/40 bg-amber-500/10 text-amber-100',
  critical: 'border-red-300/40 bg-red-500/10 text-red-100',
}

export function MonitorPage() {
  const role = useMissionStore((state) => state.role)
  const status = useMissionStore((state) => state.status)
  const securityCode = useMissionStore((state) => state.securityCode)
  const metrics = useMissionStore((state) => state.metrics)
  const logs = useMissionStore((state) => state.logs)

  if (role !== 'monitor') {
    return <Navigate to="/ops/bridge" replace />
  }

  return (
    <section className="grid gap-4 xl:grid-cols-[1.45fr_1fr]">
      <div className="space-y-4">
        <div className="rounded-lg border border-slate-700/80 bg-slate-950/70 p-4">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-xl font-semibold text-slate-100">
              Estado General de Infraestructura
            </h2>
            <span
              className={`rounded-md border px-3 py-1 text-xs font-semibold uppercase tracking-[0.16em] ${
                status === 'critical'
                  ? 'border-red-300/50 bg-red-500/20 text-red-200'
                  : status === 'warning'
                    ? 'border-amber-300/50 bg-amber-500/20 text-amber-200'
                    : 'border-emerald-300/50 bg-emerald-500/20 text-emerald-100'
              }`}
            >
              Nivel {status}
            </span>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            {metrics.racks.map((rack) => (
              <article
                key={rack.id}
                className="space-y-3 rounded-md border border-slate-700/70 bg-slate-900/80 p-3"
              >
                <h3 className="text-sm font-semibold tracking-[0.12em] text-slate-200">
                  Rack {rack.id}
                </h3>
                <MetricBar
                  label="Temperatura"
                  value={rack.temperature}
                  max={60}
                  unit="°C"
                  warningAt={34}
                  criticalAt={40}
                />
                <MetricBar
                  label="Ancho de banda"
                  value={rack.bandwidth}
                  max={100}
                  unit="%"
                  warningAt={70}
                  criticalAt={88}
                />
              </article>
            ))}
          </div>
        </div>

        <div className="rounded-lg border border-slate-700/80 bg-slate-950/70 p-4">
          <h3 className="mb-3 text-lg font-semibold text-slate-100">
            Telemetria consolidada
          </h3>
          <div className="grid gap-3 md:grid-cols-3">
            <div className="rounded-md border border-slate-700 bg-slate-900/80 p-3">
              <p className="text-xs uppercase tracking-[0.16em] text-slate-400">
                Bandwidth total
              </p>
              <p className="mt-2 text-2xl font-semibold text-cyan-200">
                {metrics.bandwidthUsage.toFixed(1)}%
              </p>
            </div>
            <div className="rounded-md border border-slate-700 bg-slate-900/80 p-3">
              <p className="text-xs uppercase tracking-[0.16em] text-slate-400">
                Intentos DDoS
              </p>
              <p className="mt-2 text-2xl font-semibold text-amber-200">
                {metrics.ddosAttempts}
              </p>
            </div>
            <div className="rounded-md border border-slate-700 bg-slate-900/80 p-3">
              <p className="text-xs uppercase tracking-[0.16em] text-slate-400">
                Potencia de enfriamiento
              </p>
              <p className="mt-2 text-2xl font-semibold text-emerald-200">
                {metrics.coolingPower.toFixed(0)}%
              </p>
            </div>
          </div>
        </div>
      </div>

      <aside className="space-y-4">
        <div className="rounded-lg border border-slate-700/80 bg-slate-950/70 p-4">
          <p className="text-xs uppercase tracking-[0.2em] text-slate-400">
            Codigo de Seguridad
          </p>
          <p className="mt-3 rounded-md border border-cyan-300/35 bg-cyan-400/10 px-4 py-3 text-center font-mono text-3xl tracking-[0.25em] text-cyan-100">
            {securityCode}
          </p>
        </div>

        <div className="rounded-lg border border-slate-700/80 bg-slate-950/70 p-4">
          <h3 className="mb-3 text-lg font-semibold text-slate-100">Logs en vivo</h3>
          <div className="log-scroll max-h-[460px] space-y-2 overflow-y-auto pr-1">
            {logs.length === 0 && (
              <p className="text-sm text-slate-400">Sin eventos registrados.</p>
            )}
            {logs.map((log) => (
              <article
                key={log.id}
                className={`rounded-md border px-3 py-2 text-sm ${logTone[log.level]}`}
              >
                <div className="flex items-center justify-between gap-2 text-[11px] uppercase tracking-[0.14em] opacity-80">
                  <span>{log.level}</span>
                  <span>{new Date(log.timestamp).toLocaleTimeString()}</span>
                </div>
                <p className="mt-1 leading-relaxed">{log.message}</p>
              </article>
            ))}
          </div>
        </div>
      </aside>
    </section>
  )
}


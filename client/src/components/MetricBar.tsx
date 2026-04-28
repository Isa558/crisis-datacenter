interface MetricBarProps {
  label: string
  value: number
  max: number
  unit?: string
  warningAt?: number
  criticalAt?: number
}

export function MetricBar({
  label,
  value,
  max,
  unit = '',
  warningAt = max * 0.65,
  criticalAt = max * 0.85,
}: MetricBarProps) {
  const safeMax = max <= 0 ? 1 : max
  const percentage = Math.min((value / safeMax) * 100, 100)

  const colorClass =
    value >= criticalAt
      ? 'from-red-500 to-red-300'
      : value >= warningAt
        ? 'from-amber-500 to-amber-300'
        : 'from-cyan-400 to-sky-300'

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-xs uppercase tracking-[0.14em] text-slate-300">
        <span>{label}</span>
        <span className="font-semibold text-slate-100">
          {value.toFixed(1)}
          {unit}
        </span>
      </div>
      <div className="h-3 rounded-md border border-slate-700 bg-slate-900">
        <div
          className={`h-full rounded-md bg-gradient-to-r transition-all duration-400 ${colorClass}`}
          style={{ width: `${percentage}%` }}
        />
      </div>
    </div>
  )
}


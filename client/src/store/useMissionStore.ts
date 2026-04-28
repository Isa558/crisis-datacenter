import { create } from 'zustand'
import { io, type Socket } from 'socket.io-client'

export type OperatorRole = 'monitor' | 'technician'
export type CrisisStatus = 'stable' | 'warning' | 'critical'
export type LogLevel = 'info' | 'warning' | 'critical'
export type TechAction =
  | 'ventilate'
  | 'refrigerate'
  | 'restart_server'
  | 'emergency_firewall'

export interface RackMetric {
  id: string
  temperature: number
  bandwidth: number
}

export interface MissionMetrics {
  racks: RackMetric[]
  bandwidthUsage: number
  ddosAttempts: number
  coolingPower: number
  firewallEmergency: boolean
}

export interface EventLog {
  id: string
  level: LogLevel
  message: string
  timestamp: string
}

interface CrisisUpdate {
  status?: CrisisStatus
  securityCode?: string
  metrics?: Partial<MissionMetrics> & { racks?: RackMetric[] }
  logs?: EventLog[]
  log?: EventLog
  message?: string
}

interface SessionInput {
  playerName: string
  role: OperatorRole
  serverUrl?: string
}

interface MissionStore {
  playerName: string
  role: OperatorRole | null
  serverUrl: string
  socket: Socket | null
  connected: boolean
  isConnecting: boolean
  connectionError: string | null
  status: CrisisStatus
  securityCode: string
  metrics: MissionMetrics
  logs: EventLog[]
  commandHistory: string[]
  lastResponse: string | null
  setSession: (session: SessionInput) => void
  connectSocket: () => void
  abortMission: () => void
  performAction: (action: TechAction) => void
  submitTerminalCommand: (command: string) => void
  applyIncomingUpdate: (update: CrisisUpdate) => void
}

const defaultSocketUrl =
  import.meta.env.VITE_CRISIS_SOCKET_URL ?? 'http://localhost:4000'

const defaultMetrics = (): MissionMetrics => ({
  racks: [
    { id: 'R-01', temperature: 29, bandwidth: 42 },
    { id: 'R-02', temperature: 31, bandwidth: 56 },
    { id: 'R-03', temperature: 34, bandwidth: 68 },
    { id: 'R-04', temperature: 33, bandwidth: 60 },
  ],
  bandwidthUsage: 58,
  ddosAttempts: 12,
  coolingPower: 55,
  firewallEmergency: false,
})

const normalizeStatus = (status: unknown): CrisisStatus | undefined => {
  if (status === 'stable' || status === 'warning' || status === 'critical') {
    return status
  }

  return undefined
}

const clamp = (value: number, min: number, max: number) =>
  Math.min(Math.max(value, min), max)

const makeId = () => {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return crypto.randomUUID()
  }

  return `${Date.now()}-${Math.random().toString(16).slice(2)}`
}

const createLog = (message: string, level: LogLevel = 'info'): EventLog => ({
  id: makeId(),
  level,
  message,
  timestamp: new Date().toISOString(),
})

const safeLogArray = (logs: EventLog[]) => logs.slice(0, 40)

const initialRuntimeState = () => ({
  playerName: '',
  role: null as OperatorRole | null,
  serverUrl: defaultSocketUrl,
  socket: null as Socket | null,
  connected: false,
  isConnecting: false,
  connectionError: null as string | null,
  status: 'stable' as CrisisStatus,
  securityCode: 'DC-7402',
  metrics: defaultMetrics(),
  logs: [
    createLog(
      'Sala de operaciones lista. Registra un operador para iniciar la misión.',
    ),
  ],
  commandHistory: [] as string[],
  lastResponse: null as string | null,
})

const logFromSocket = (raw: unknown): EventLog | null => {
  if (!raw || typeof raw !== 'object') {
    return null
  }

  const candidate = raw as Partial<EventLog>

  if (typeof candidate.message !== 'string') {
    return null
  }

  return {
    id: typeof candidate.id === 'string' ? candidate.id : makeId(),
    level:
      candidate.level === 'warning' || candidate.level === 'critical'
        ? candidate.level
        : 'info',
    message: candidate.message,
    timestamp:
      typeof candidate.timestamp === 'string'
        ? candidate.timestamp
        : new Date().toISOString(),
  }
}

const pushLog = (
  logs: EventLog[],
  message: string,
  level: LogLevel = 'info',
): EventLog[] => safeLogArray([createLog(message, level), ...logs])

const snapshotEvents = new Set([
  'crisis:snapshot',
  'crisis:update',
  'monitor:update',
  'mission:update',
  'state:update',
])

export const useMissionStore = create<MissionStore>((set, get) => ({
  ...initialRuntimeState(),

  setSession: ({ playerName, role, serverUrl }) => {
    const activeSocket = get().socket
    if (activeSocket) {
      activeSocket.removeAllListeners()
      activeSocket.disconnect()
    }

    set({
      ...initialRuntimeState(),
      playerName: playerName.trim(),
      role,
      serverUrl: serverUrl?.trim() || defaultSocketUrl,
      logs: pushLog(
        [
          createLog(
            'Esperando sincronización inicial del servidor de crisis...',
            'warning',
          ),
        ],
        `Operador ${playerName.trim()} registrado como ${
          role === 'monitor' ? 'Monitor' : 'Técnico'
        }.`,
      ),
    })
  },

  connectSocket: () => {
    const state = get()

    if (!state.playerName || !state.role) {
      set((current) => ({
        connectionError:
          'Debes definir nombre y rol antes de conectarte al servidor.',
        logs: pushLog(
          current.logs,
          'Intento de conexión bloqueado por falta de sesión.',
          'warning',
        ),
      }))
      return
    }

    if (state.socket || state.isConnecting) {
      return
    }

    const missionSocket = io(state.serverUrl, {
      autoConnect: true,
      transports: ['websocket'],
      reconnection: true,
    })

    set({ socket: missionSocket, isConnecting: true, connectionError: null })

    missionSocket.on('connect', () => {
      const { playerName, role } = get()

      set((current) => ({
        connected: true,
        isConnecting: false,
        connectionError: null,
        logs: pushLog(
          current.logs,
          `Conexión establecida con ${current.serverUrl}.`,
        ),
      }))

      missionSocket.emit('player:join', { playerName, role })
      missionSocket.emit('mission:sync-request', { playerName, role })
    })

    missionSocket.on('disconnect', (reason) => {
      set((current) => ({
        connected: false,
        isConnecting: false,
        logs: pushLog(
          current.logs,
          `Conexión cerrada (${reason}).`,
          reason === 'io client disconnect' ? 'info' : 'warning',
        ),
      }))
    })

    missionSocket.on('connect_error', (error) => {
      set((current) => ({
        connected: false,
        isConnecting: false,
        connectionError: error.message,
        logs: pushLog(
          current.logs,
          `Error de conexión: ${error.message}`,
          'critical',
        ),
      }))
    })

    missionSocket.onAny((eventName, payload) => {
      if (snapshotEvents.has(eventName) && payload && typeof payload === 'object') {
        get().applyIncomingUpdate(payload as CrisisUpdate)
        return
      }

      if (
        (eventName === 'security:code' || eventName === 'code:update') &&
        typeof payload === 'string'
      ) {
        set({ securityCode: payload })
        return
      }

      if (eventName === 'log:event' || eventName === 'mission:log') {
        const incomingLog = logFromSocket(payload)
        if (incomingLog) {
          set((current) => ({
            logs: safeLogArray([incomingLog, ...current.logs]),
          }))
        }
        return
      }

      if (
        (eventName === 'tech:ack' || eventName === 'command:result') &&
        payload &&
        typeof payload === 'object'
      ) {
        const response = payload as { message?: string }
        if (typeof response.message === 'string') {
          set({ lastResponse: response.message })
        }
      }
    })
  },

  abortMission: () => {
    const activeSocket = get().socket

    if (activeSocket) {
      activeSocket.removeAllListeners()
      activeSocket.disconnect()
    }

    set(initialRuntimeState())
  },

  performAction: (action) => {
    const actionLabels: Record<TechAction, string> = {
      ventilate: 'Ventilación táctica',
      refrigerate: 'Refrigeración intensiva',
      restart_server: 'Reinicio de servidores',
      emergency_firewall: 'Firewall de emergencia',
    }

    set((state) => {
      let nextMetrics = state.metrics
      if (action === 'ventilate') {
        nextMetrics = {
          ...nextMetrics,
          coolingPower: clamp(nextMetrics.coolingPower + 10, 0, 100),
          racks: nextMetrics.racks.map((rack) => ({
            ...rack,
            temperature: clamp(rack.temperature - 1, 16, 60),
          })),
        }
      }

      if (action === 'refrigerate') {
        nextMetrics = {
          ...nextMetrics,
          coolingPower: clamp(nextMetrics.coolingPower + 18, 0, 100),
          racks: nextMetrics.racks.map((rack) => ({
            ...rack,
            temperature: clamp(rack.temperature - 2.5, 16, 60),
          })),
        }
      }

      if (action === 'restart_server') {
        nextMetrics = {
          ...nextMetrics,
          ddosAttempts: clamp(nextMetrics.ddosAttempts - 2, 0, 9999),
          bandwidthUsage: clamp(nextMetrics.bandwidthUsage - 8, 0, 100),
        }
      }

      if (action === 'emergency_firewall') {
        nextMetrics = {
          ...nextMetrics,
          ddosAttempts: clamp(Math.round(nextMetrics.ddosAttempts * 0.6), 0, 9999),
          firewallEmergency: true,
        }
      }

      const maxRackTemp = Math.max(...nextMetrics.racks.map((rack) => rack.temperature))
      let nextStatus: CrisisStatus
      if (maxRackTemp >= 40 || nextMetrics.ddosAttempts >= 25) {
        nextStatus = 'critical'
      } else if (maxRackTemp >= 35 || nextMetrics.ddosAttempts >= 15) {
        nextStatus = 'warning'
      } else {
        nextStatus = 'stable'
      }

      return {
        metrics: nextMetrics,
        status: nextStatus,
        lastResponse: `${actionLabels[action]} ejecutada.`,
        logs: pushLog(state.logs, `${actionLabels[action]} activada desde puente técnico.`),
      }
    })

    const missionSocket = get().socket
    missionSocket?.emit('tech:action', {
      action,
      actor: get().playerName,
      timestamp: new Date().toISOString(),
    })
  },

  submitTerminalCommand: (rawCommand) => {
    const command = rawCommand.trim()
    if (!command) {
      return
    }

    set((state) => ({
      commandHistory: [command, ...state.commandHistory].slice(0, 15),
      logs: pushLog(state.logs, `Terminal > ${command}`),
      lastResponse: 'Comando enviado al servidor de crisis.',
    }))

    const missionSocket = get().socket
    missionSocket?.emit('tech:command', {
      command,
      actor: get().playerName,
      timestamp: new Date().toISOString(),
    })

    const normalized = command.toLowerCase()
    const currentCode = get().securityCode.toLowerCase()

    if (normalized.startsWith('code ')) {
      const enteredCode = normalized.replace('code', '').trim()
      const isValidCode = enteredCode === currentCode.toLowerCase()
      set((state) => ({
        status: isValidCode ? 'stable' : state.status,
        lastResponse: isValidCode
          ? 'Codigo de seguridad validado. Nivel de amenaza estabilizado.'
          : 'Codigo invalido. Mantener protocolo activo.',
        logs: pushLog(
          state.logs,
          isValidCode
            ? 'Codigo de seguridad aceptado por consola.'
            : 'Intento de codigo de seguridad incorrecto.',
          isValidCode ? 'info' : 'warning',
        ),
      }))
      return
    }

    if (normalized === 'firewall emergency') {
      get().performAction('emergency_firewall')
    }
  },

  applyIncomingUpdate: (update) => {
    set((state) => {
      const mergedMetrics: MissionMetrics = {
        ...state.metrics,
        ...(update.metrics ?? {}),
        racks: update.metrics?.racks ?? state.metrics.racks,
      }

      const updatedLogs = update.logs
        ? safeLogArray(update.logs)
        : state.logs

      const normalized = normalizeStatus(update.status)

      let nextLogs = updatedLogs
      if (update.log) {
        const candidate = logFromSocket(update.log)
        if (candidate) {
          nextLogs = safeLogArray([candidate, ...nextLogs])
        }
      }

      if (typeof update.message === 'string') {
        nextLogs = pushLog(nextLogs, update.message)
      }

      return {
        status: normalized ?? state.status,
        securityCode:
          typeof update.securityCode === 'string'
            ? update.securityCode
            : state.securityCode,
        metrics: mergedMetrics,
        logs: nextLogs,
      }
    })
  },
}))

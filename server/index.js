import { createServer } from 'node:http'
import { Server } from 'socket.io'

const PORT = Number.parseInt(process.env.PORT ?? '4000', 10)
const UPDATE_INTERVAL_MS = Number.parseInt(
  process.env.UPDATE_INTERVAL_MS ?? '7000',
  10,
)

const createId = () => `${Date.now()}-${Math.random().toString(16).slice(2, 10)}`

const clamp = (value, min, max) => Math.min(Math.max(value, min), max)

const createLog = (message, level = 'info') => ({
  id: createId(),
  level,
  message,
  timestamp: new Date().toISOString(),
})

const state = {
  status: 'stable',
  securityCode: 'DC-7402',
  metrics: {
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
  },
  logs: [
    createLog('Crisis backend online. Waiting for operators...'),
    createLog('Telemetry stream initialized.'),
  ],
}

const players = new Map()

const addLog = (message, level = 'info') => {
  state.logs = [createLog(message, level), ...state.logs].slice(0, 80)
}

const evaluateStatus = () => {
  const maxRackTemperature = Math.max(
    ...state.metrics.racks.map((rack) => rack.temperature),
  )

  if (maxRackTemperature >= 40 || state.metrics.ddosAttempts >= 25) {
    return 'critical'
  }

  if (maxRackTemperature >= 35 || state.metrics.ddosAttempts >= 15) {
    return 'warning'
  }

  return 'stable'
}

const snapshot = () => ({
  status: state.status,
  securityCode: state.securityCode,
  metrics: state.metrics,
  logs: state.logs.slice(0, 40),
})

const applyTechAction = (action, actor = 'Technician') => {
  const labels = {
    ventilate: 'Ventilation +10%',
    refrigerate: 'Cooling boost',
    restart_server: 'Server restart',
    emergency_firewall: 'Emergency firewall',
  }

  if (action === 'ventilate') {
    state.metrics.coolingPower = clamp(state.metrics.coolingPower + 10, 0, 100)
    state.metrics.racks = state.metrics.racks.map((rack) => ({
      ...rack,
      temperature: clamp(rack.temperature - 1, 16, 60),
    }))
  } else if (action === 'refrigerate') {
    state.metrics.coolingPower = clamp(state.metrics.coolingPower + 18, 0, 100)
    state.metrics.racks = state.metrics.racks.map((rack) => ({
      ...rack,
      temperature: clamp(rack.temperature - 2.5, 16, 60),
    }))
  } else if (action === 'restart_server') {
    state.metrics.ddosAttempts = clamp(state.metrics.ddosAttempts - 2, 0, 9999)
    state.metrics.bandwidthUsage = clamp(state.metrics.bandwidthUsage - 8, 0, 100)
  } else if (action === 'emergency_firewall') {
    state.metrics.firewallEmergency = true
    state.metrics.ddosAttempts = clamp(
      Math.round(state.metrics.ddosAttempts * 0.6),
      0,
      9999,
    )
  } else {
    return 'Action not recognized by backend.'
  }

  state.status = evaluateStatus()
  addLog(`${actor} executed action: ${labels[action] ?? action}`)
  return `${labels[action] ?? action} completed.`
}

const processCommand = (command, actor = 'Technician') => {
  const normalized = command.trim().toLowerCase()

  if (!normalized) {
    return 'Empty command ignored.'
  }

  if (normalized.startsWith('code ')) {
    const enteredCode = normalized.replace('code', '').trim().toUpperCase()
    const valid = enteredCode === state.securityCode.toUpperCase()
    if (valid) {
      state.status = 'stable'
      addLog(`${actor} validated security code successfully.`)
      return 'Security code validated. Threat level stabilized.'
    }
    addLog(`${actor} tried an invalid security code.`, 'warning')
    return 'Invalid security code. Keep emergency protocol active.'
  }

  if (normalized === 'firewall emergency') {
    return applyTechAction('emergency_firewall', actor)
  }

  if (normalized === 'restart now') {
    return applyTechAction('restart_server', actor)
  }

  addLog(`${actor} executed terminal command: ${command}`)
  return `Command received: ${command}`
}

const tickSimulation = (io) => {
  const instability = state.metrics.firewallEmergency ? 0.4 : 1

  state.metrics.racks = state.metrics.racks.map((rack) => {
    const tempDrift = (Math.random() * 1.8 - 0.4) * instability
    const bandwidthDrift = Math.random() * 7 - 2
    return {
      ...rack,
      temperature: clamp(rack.temperature + tempDrift, 20, 55),
      bandwidth: clamp(rack.bandwidth + bandwidthDrift, 10, 100),
    }
  })

  const averageBandwidth =
    state.metrics.racks.reduce((total, rack) => total + rack.bandwidth, 0) /
    state.metrics.racks.length

  state.metrics.bandwidthUsage = clamp(averageBandwidth, 0, 100)

  const ddosDelta = state.metrics.firewallEmergency
    ? Math.random() * 1.2 - 1.4
    : Math.random() * 1.8 - 0.25
  state.metrics.ddosAttempts = clamp(
    state.metrics.ddosAttempts + ddosDelta,
    0,
    9999,
  )

  if (state.metrics.firewallEmergency && state.metrics.ddosAttempts < 4) {
    state.metrics.firewallEmergency = false
    addLog('Emergency firewall lowered after threat reduction.')
  }

  const previousStatus = state.status
  state.status = evaluateStatus()
  if (state.status !== previousStatus) {
    addLog(`Mission status changed to ${state.status.toUpperCase()}.`, 'warning')
  }

  if (Math.random() < 0.15) {
    state.securityCode = `DC-${Math.floor(1000 + Math.random() * 9000)}`
    addLog('Security code rotated automatically.', 'warning')
    io.emit('security:code', state.securityCode)
  }

  io.emit('crisis:update', snapshot())
}

const server = createServer((req, res) => {
  if (req.url === '/health') {
    res.writeHead(200, { 'Content-Type': 'application/json' })
    res.end(
      JSON.stringify({
        ok: true,
        service: 'crisis-datacenter-backend',
        port: PORT,
        status: state.status,
        connectedClients: players.size,
      }),
    )
    return
  }

  res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' })
  res.end(
    `Crisis Datacenter backend running on port ${PORT}. Use /health for status.`,
  )
})

const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST'],
  },
})

io.on('connection', (socket) => {
  socket.emit('crisis:snapshot', snapshot())
  addLog(`Socket connected: ${socket.id}`)
  io.emit('crisis:update', snapshot())

  socket.on('player:join', (payload) => {
    const playerName =
      payload && typeof payload.playerName === 'string'
        ? payload.playerName.trim()
        : 'Operator'
    const role =
      payload && typeof payload.role === 'string'
        ? payload.role.trim()
        : 'monitor'

    players.set(socket.id, { playerName, role })
    addLog(`${playerName} joined as ${role}.`)
    io.emit('crisis:update', snapshot())
  })

  socket.on('mission:sync-request', () => {
    socket.emit('crisis:snapshot', snapshot())
  })

  socket.on('tech:action', (payload) => {
    const action =
      payload && typeof payload.action === 'string' ? payload.action : ''
    const actor =
      payload && typeof payload.actor === 'string' ? payload.actor : 'Technician'

    const message = applyTechAction(action, actor)
    io.emit('crisis:update', snapshot())
    socket.emit('tech:ack', { message })
  })

  socket.on('tech:command', (payload) => {
    const command =
      payload && typeof payload.command === 'string' ? payload.command : ''
    const actor =
      payload && typeof payload.actor === 'string' ? payload.actor : 'Technician'

    const message = processCommand(command, actor)
    io.emit('crisis:update', snapshot())
    socket.emit('command:result', { message })
  })

  socket.on('disconnect', (reason) => {
    const player = players.get(socket.id)
    if (player) {
      addLog(`${player.playerName} disconnected (${reason}).`, 'warning')
    } else {
      addLog(`Socket disconnected: ${socket.id} (${reason}).`)
    }
    players.delete(socket.id)
    io.emit('crisis:update', snapshot())
  })
})

setInterval(() => {
  tickSimulation(io)
}, UPDATE_INTERVAL_MS)

server.listen(PORT, () => {
  // eslint-disable-next-line no-console
  console.log(`Crisis Datacenter backend listening on http://localhost:${PORT}`)
})


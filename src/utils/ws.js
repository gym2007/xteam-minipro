import { WS_BASE, TOKEN_KEY } from './config'

let socket = null
let heartbeatTimer = null
let reconnectTimer = null
const listeners = new Map()

export function onWsEvent(event, handler) {
  if (!listeners.has(event)) listeners.set(event, new Set())
  listeners.get(event).add(handler)
  return () => listeners.get(event)?.delete(handler)
}

function emit(event, data) {
  const set = listeners.get(event)
  if (set) set.forEach((fn) => fn(data))
}

function startHeartbeat() {
  stopHeartbeat()
  heartbeatTimer = setInterval(() => {
    sendRaw({ event: 'ping' })
  }, 30000)
}

function stopHeartbeat() {
  if (heartbeatTimer) {
    clearInterval(heartbeatTimer)
    heartbeatTimer = null
  }
}

function sendRaw(payload) {
  if (!socket) return
  socket.send({ data: JSON.stringify(payload) })
}

export function connectWebSocket(teamId) {
  const token = uni.getStorageSync(TOKEN_KEY)
  if (!token) return

  disconnectWebSocket()

  let url = `${WS_BASE}?token=${encodeURIComponent(token)}`
  if (teamId) url += `&teamId=${encodeURIComponent(teamId)}`

  socket = uni.connectSocket({ url, complete: () => {} })

  uni.onSocketOpen(() => {
    startHeartbeat()
    emit('open')
  })

  uni.onSocketMessage((res) => {
    try {
      const msg = JSON.parse(res.data)
      if (msg.event === 'pong') return
      emit(msg.event, msg.data)
      emit('*', msg)
    } catch {
      /* ignore */
    }
  })

  uni.onSocketClose(() => {
    stopHeartbeat()
    emit('close')
    scheduleReconnect(teamId)
  })

  uni.onSocketError(() => {
    emit('error')
  })
}

function scheduleReconnect(teamId) {
  if (reconnectTimer) return
  reconnectTimer = setTimeout(() => {
    reconnectTimer = null
    const token = uni.getStorageSync(TOKEN_KEY)
    if (token) connectWebSocket(teamId)
  }, 5000)
}

export function disconnectWebSocket() {
  stopHeartbeat()
  if (reconnectTimer) {
    clearTimeout(reconnectTimer)
    reconnectTimer = null
  }
  if (socket) {
    try {
      uni.closeSocket()
    } catch {
      /* ignore */
    }
    socket = null
  }
}

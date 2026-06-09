/**
 * API 地址
 * - 开发：.env.development → localhost（或 Vite proxy /v1）
 * - 生产：默认同源相对路径 /v1，由 Nginx 反代到后端（勿写 localhost）
 */
const API_PREFIX = import.meta.env.VITE_API_PREFIX || '/v1'

function trimSlash(s) {
  return String(s || '').replace(/\/$/, '')
}

/** 生产 H5：根据当前页面协议与域名拼 WebSocket 地址 */
function resolveWsFromLocation() {
  if (typeof window === 'undefined' || !window.location?.host) return ''
  const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:'
  const prefix = trimSlash(API_PREFIX)
  return `${proto}//${window.location.host}${prefix}/ws`
}

function resolveApiBase() {
  const fromEnv = import.meta.env.VITE_API_BASE_URL
  if (fromEnv !== undefined && fromEnv !== '') return fromEnv
  if (import.meta.env.PROD) return API_PREFIX
  const host = import.meta.env.VITE_API_HOST || 'http://localhost:8081'
  return `${trimSlash(host)}${API_PREFIX}`
}

/** 生产且 API 为绝对地址时，推导 wss（小程序构建时需配置完整 VITE_*） */
function wsFromApiBase(apiBase) {
  if (!apiBase || !/^https?:\/\//i.test(apiBase)) return ''
  const base = trimSlash(apiBase)
  const wsOrigin = base.replace(/^https:\/\//i, 'wss://').replace(/^http:\/\//i, 'ws://')
  return `${wsOrigin}/ws`
}

function resolveWsBase() {
  const fromEnv = import.meta.env.VITE_WS_BASE_URL
  if (fromEnv !== undefined && fromEnv !== '') return fromEnv
  const fromPage = resolveWsFromLocation()
  if (fromPage) return fromPage
  if (import.meta.env.PROD) {
    return wsFromApiBase(resolveApiBase()) || ''
  }
  const host = trimSlash(import.meta.env.VITE_API_HOST || 'http://localhost:8081')
  const wsHost = host.replace(/^https:\/\//, 'wss://').replace(/^http:\/\//, 'ws://')
  return `${wsHost}${API_PREFIX}/ws`
}

export const API_BASE = resolveApiBase()
export const WS_BASE = resolveWsBase()

export const TOKEN_KEY = 'xteam_token'
export const REQUEST_TIMEOUT = 15000
export const MAX_DAILY_HOURS = 24
export const MAX_TEAM_SLOTS = 8

export const DEMO_ACCOUNT = {
  email: 'demo@xteam.io',
  password: '12345678',
}

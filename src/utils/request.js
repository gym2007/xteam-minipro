import { API_BASE, TOKEN_KEY, REQUEST_TIMEOUT } from './config'

function getToken() {
  return uni.getStorageSync(TOKEN_KEY) || ''
}

export function clearToken() {
  uni.removeStorageSync(TOKEN_KEY)
}

export function setToken(token) {
  uni.setStorageSync(TOKEN_KEY, token)
}

export function request(options) {
  const { url, method = 'GET', data, header = {}, silent = false } = options
  const token = getToken()

  return new Promise((resolve, reject) => {
    uni.request({
      url: url.startsWith('http') ? url : `${API_BASE}${url}`,
      method,
      data,
      timeout: REQUEST_TIMEOUT,
      header: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...header,
      },
      success(res) {
        const body = res.data
        if (res.statusCode >= 400) {
          if (!silent) {
            uni.showToast({ title: `请求失败(${res.statusCode})`, icon: 'none' })
          }
          reject(new Error(`HTTP ${res.statusCode}`))
          return
        }
        if (body && typeof body.code === 'number') {
          if (body.code === 0) {
            resolve(body.data)
            return
          }
          if (body.code === 1001) {
            clearToken()
            uni.reLaunch({ url: '/pages/login/index' })
            reject(new Error(body.message || '未登录'))
            return
          }
          if (!silent) {
            uni.showToast({ title: body.message || '操作失败', icon: 'none' })
          }
          const err = new Error(body.message || '业务错误')
          err.code = body.code
          err.data = body.data
          reject(err)
          return
        }
        resolve(body)
      },
      fail(err) {
        if (!silent) {
          uni.showToast({ title: '网络异常', icon: 'none' })
        }
        reject(err)
      },
    })
  })
}

export const http = {
  get: (url, data, opts) => request({ url, method: 'GET', data, ...opts }),
  post: (url, data, opts) => request({ url, method: 'POST', data, ...opts }),
  put: (url, data, opts) => request({ url, method: 'PUT', data, ...opts }),
  delete: (url, data, opts) => request({ url, method: 'DELETE', data, ...opts }),
}

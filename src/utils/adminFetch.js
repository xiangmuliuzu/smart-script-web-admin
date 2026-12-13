import { getToken } from '@/utils/auth'

const DEFAULT_TIMEOUT_MS = 15000

function mergeTimeoutSignal(callerSignal, timeoutMs = DEFAULT_TIMEOUT_MS) {
  if (!timeoutMs || timeoutMs <= 0 || typeof AbortSignal === 'undefined' || typeof AbortSignal.timeout !== 'function') {
    return callerSignal
  }
  const timeoutSignal = AbortSignal.timeout(timeoutMs)
  if (!callerSignal) return timeoutSignal
  if (typeof AbortSignal.any === 'function') {
    return AbortSignal.any([callerSignal, timeoutSignal])
  }
  return callerSignal
}

/**
 * 管理端带认证的 fetch：自动附加 Admin-Token（若依 Bearer 认证）与默认超时。
 * 原生 fetch 不带 token 会被后端认证拒绝，导致页面无数据。
 */
export default function adminFetch(url, options = {}) {
  const { timeout, signal: callerSignal, ...rest } = options
  const headers = { ...(options.headers || {}) }
  const hasBody = options.body != null
  const isForm = typeof FormData !== 'undefined' && options.body instanceof FormData
  if (hasBody && !isForm && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json'
  }
  const token = getToken()
  if (token) {
    headers['Authorization'] = `Bearer ${token}`
  }
  const signal = mergeTimeoutSignal(callerSignal, timeout)
  return fetch(url, { ...rest, headers, ...(signal ? { signal } : {}) })
}

export async function adminFetchJson(url, options, fetcher = adminFetch) {
  let response
  let result
  try {
    response = await fetcher(url, options)
    result = await response.json()
  } catch (error) {
    error.outcomeUnknown = true
    throw error
  }
  if (!response.ok || result.code !== 200) {
    const error = new Error(result.msg || '请求失败')
    error.outcomeUnknown = response.status >= 500 || Number(result.code) >= 500
    throw error
  }
  return result
}

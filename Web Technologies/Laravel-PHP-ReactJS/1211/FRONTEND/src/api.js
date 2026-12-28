const BASE_URL = (import.meta.env.VITE_API_URL || '/api').replace(/\/$/, '')
const TOKEN_KEY = 'welbuilder_token'

export const tokenStore = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (t) => localStorage.setItem(TOKEN_KEY, t),
  clear: () => localStorage.removeItem(TOKEN_KEY),
}

export class ApiError extends Error {
  constructor(status, body) {
    super(body?.message || `Request failed (${status})`)
    this.status = status
    this.body = body
    this.errors = body?.errors || {}
  }
}

let onUnauthorized = () => {}
export const setUnauthorizedHandler = (fn) => { onUnauthorized = fn }

export async function api(path, { method = 'GET', body, auth = true } = {}) {
  const headers = { Accept: 'application/json' }
  if (body !== undefined) headers['Content-Type'] = 'application/json'
  const token = tokenStore.get()
  if (auth && token) headers.Authorization = `Bearer ${token}`

  let res
  try {
    res = await fetch(`${BASE_URL}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    })
  } catch {
    throw new ApiError(0, { message: 'Cannot reach the server. Please try again.' })
  }

  let data = null
  try { data = await res.json() } catch { data = null }

  const unauthenticated =
    res.status === 401 && auth ||
    (data?.status === 'error' && /^unauth/i.test(data?.message || ''))

  if (unauthenticated && auth && token) {
    onUnauthorized()
    throw new ApiError(401, data)
  }
  if (!res.ok || data?.status === 'error') throw new ApiError(res.status, data)
  return data
}

/* Normalisers keep the UI tolerant to small differences in response shape. */
export const pickList = (data, ...keys) => {
  for (const k of keys) if (Array.isArray(data?.[k])) return data[k]
  return Array.isArray(data) ? data : []
}

export const normalizeFields = (fields) => {
  if (Array.isArray(fields)) return fields
  if (fields && Array.isArray(fields.id)) return fields.id
  return []
}

export const fieldKey = (f) => f.slug || f.name

export const humanize = (s = '') =>
  s.replace(/[-_]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())

export const slugify = (s = '') =>
  s.toLowerCase().trim().replace(/[^a-z0-9\s-]/g, '').replace(/\s+/g, '-').replace(/-+/g, '-')

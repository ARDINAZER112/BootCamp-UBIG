const KEY = 'job_seekers_auth'

export function loadAuth() {
  try {
    return JSON.parse(localStorage.getItem(KEY)) || null
  } catch {
    return null
  }
}

export function saveAuth(auth) {
  if (auth) localStorage.setItem(KEY, JSON.stringify(auth))
  else localStorage.removeItem(KEY)
}

export function getToken() {
  return loadAuth()?.token || null
}

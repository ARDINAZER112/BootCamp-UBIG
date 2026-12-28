import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { api, setUnauthorizedHandler, tokenStore } from './api'

const USER_KEY = 'welbuilder_user'
const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => tokenStore.get())
  const [user, setUser] = useState(() => {
    try { return JSON.parse(localStorage.getItem(USER_KEY)) } catch { return null }
  })

  const saveSession = useCallback((data) => {
    const { token: t, ...u } = data
    tokenStore.set(t)
    localStorage.setItem(USER_KEY, JSON.stringify(u))
    setToken(t)
    setUser(u)
  }, [])

  const clearSession = useCallback(() => {
    tokenStore.clear()
    localStorage.removeItem(USER_KEY)
    setToken(null)
    setUser(null)
  }, [])

  useEffect(() => { setUnauthorizedHandler(clearSession) }, [clearSession])

  const login = useCallback(async (email, password) => {
    const res = await api('/login', { method: 'POST', body: { email, password }, auth: false })
    saveSession(res.data)
    return res.data
  }, [saveSession])

  const register = useCallback(async (name, email, password) => {
    const res = await api('/register', { method: 'POST', body: { name, email, password }, auth: false })
    if (res.data?.token) {
      saveSession(res.data)
      return res.data
    }
    return login(email, password)
  }, [login, saveSession])

  const logout = useCallback(async () => {
    try { await api('/logout', { method: 'POST' }) } catch { /* token may already be invalid */ }
    clearSession()
  }, [clearSession])

  return (
    <AuthContext.Provider value={{ token, user, isLoggedIn: !!token, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)

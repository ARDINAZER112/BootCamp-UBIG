import { createContext, useContext, useEffect, useState } from 'react'
import api from '../api'

const AuthContext = createContext(null)
export const useAuth = () => useContext(AuthContext)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)   // true selama cek token awal

  // saat aplikasi dibuka: kalau ada token, minta data user (/me)
  useEffect(() => {
    if (!localStorage.getItem('token')) { setLoading(false); return }
    api.get('/me')
      .then((r) => setUser(r.data.data))
      .catch(() => localStorage.removeItem('token'))
      .finally(() => setLoading(false))
  }, [])

  const login = async (email, password) => {
    const { data } = await api.post('/login', { email, password })
    localStorage.setItem('token', data.token)
    setUser(data.user)
    return data.user
  }

  const register = async (form) => {
    const { data } = await api.post('/register', form)
    localStorage.setItem('token', data.token)
    setUser(data.user)
  }

  const logout = async () => {
    try { await api.post('/logout') } catch { /* abaikan */ }
    localStorage.removeItem('token')
    setUser(null)
  }

  // refresh data user (misal saldo simpanan berubah)
  const refresh = () => api.get('/me').then((r) => setUser(r.data.data))

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, refresh }}>
      {children}
    </AuthContext.Provider>
  )
}

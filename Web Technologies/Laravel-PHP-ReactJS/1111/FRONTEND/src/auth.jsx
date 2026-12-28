import { createContext, useCallback, useContext, useMemo, useState } from 'react'
import api from './api'
import { loadAuth, saveAuth } from './auth-storage'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(loadAuth)

  const login = useCallback(async (idCardNumber, password) => {
    const { data } = await api.post('/auth/login', {
      id_card_number: idCardNumber,
      password,
    })
    saveAuth(data)
    setUser(data)
    return data
  }, [])

  const logout = useCallback(async () => {
    try {
      await api.post('/auth/logout')
    } finally {
      saveAuth(null)
      setUser(null)
    }
  }, [])

  const value = useMemo(() => ({ user, login, logout }), [user, login, logout])
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  return useContext(AuthContext)
}

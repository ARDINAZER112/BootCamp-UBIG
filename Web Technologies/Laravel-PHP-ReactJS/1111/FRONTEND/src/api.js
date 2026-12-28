import axios from 'axios'
import { getToken } from './auth-storage'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:8000/api/v1',
  headers: { Accept: 'application/json' },
})

// The backend reads the token from the `token` query parameter.
api.interceptors.request.use((config) => {
  const token = getToken()
  if (token) config.params = { ...(config.params || {}), token }
  return config
})

export function errorMessage(error) {
  return error?.response?.data?.message || error?.message || 'Request failed'
}

export function fieldErrors(error) {
  return error?.response?.data?.errors || {}
}

export default api

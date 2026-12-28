import axios from 'axios'

// 1 instance axios untuk semua request
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:8000/api',
  headers: { Accept: 'application/json' },
})

// otomatis pasang Bearer token (token-based auth)
api.interceptors.request.use((cfg) => {
  const token = localStorage.getItem('token')
  if (token) cfg.headers.Authorization = `Bearer ${token}`
  return cfg
})

// 401 pada request ber-token = token tidak valid -> paksa login ulang
api.interceptors.response.use(
  (res) => res,
  (err) => {
    const hadToken = !!localStorage.getItem('token')
    if (err.response?.status === 401 && hadToken) {
      localStorage.removeItem('token')
      window.location.href = '/login'
    }
    return Promise.reject(err)
  }
)

// ubah error Laravel (401/403/409/422) jadi teks yang mudah ditampilkan
export function errMsg(err) {
  const d = err.response?.data
  if (d?.errors) return Object.values(d.errors).flat().join(' ')   // 422 validasi
  return d?.message || err.message || 'Terjadi kesalahan'
}

export default api

import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import { errMsg } from '../api'

export default function Login() {
  const { login } = useAuth()
  const nav = useNavigate()
  const [form, setForm] = useState({ email: 'budi@kopdes.test', password: 'password' })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    setError(''); setBusy(true)
    try {
      await login(form.email, form.password)
      nav('/products')
    } catch (err) {
      setError(errMsg(err))        // 401: "Email atau password salah"
    } finally { setBusy(false) }
  }

  return (
    <div className="card narrow">
      <h2>Masuk Anggota</h2>
      {error && <div className="alert alert-err">{error}</div>}
      <form onSubmit={submit}>
        <label>Email</label>
        <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required />
        <label>Password</label>
        <input type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required />
        <button className="btn btn-primary block" disabled={busy}>{busy ? 'Memproses...' : 'Masuk'}</button>
      </form>
      <p className="muted">Belum jadi anggota? <Link to="/register">Daftar di sini</Link></p>
    </div>
  )
}

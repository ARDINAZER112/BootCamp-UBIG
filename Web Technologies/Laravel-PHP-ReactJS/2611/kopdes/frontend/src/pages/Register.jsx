import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import { errMsg } from '../api'

export default function Register() {
  const { register } = useAuth()
  const nav = useNavigate()
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '' })
  const [error, setError] = useState('')

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    try { await register(form); nav('/savings') }
    catch (err) { setError(errMsg(err)) }     // 422: pesan validasi per field digabung
  }

  return (
    <div className="card narrow">
      <h2>Daftar Anggota Baru</h2>
      {error && <div className="alert alert-err">{error}</div>}
      <form onSubmit={submit}>
        <label>Nama lengkap</label><input value={form.name} onChange={set('name')} required />
        <label>Email</label><input type="email" value={form.email} onChange={set('email')} required />
        <label>No. HP</label><input value={form.phone} onChange={set('phone')} />
        <label>Password (min 6)</label><input type="password" value={form.password} onChange={set('password')} required minLength={6} />
        <button className="btn btn-primary block">Daftar</button>
      </form>
      <p className="muted">Sudah punya akun? <Link to="/login">Masuk</Link></p>
    </div>
  )
}

import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth'
import { useTitle } from '../hooks'
import { Field } from '../components/ui'

export default function Login() {
  useTitle('Login')
  const { login } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({ email: '', password: '' })
  const [errors, setErrors] = useState({})
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })

  const submit = async (e) => {
    e.preventDefault()
    setErrors({})
    setMessage('')
    setBusy(true)
    try {
      await login(form.email, form.password)
      navigate('/pages', { replace: true })
    } catch (err) {
      if (err.status === 422) setErrors(err.errors)
      else if (err.status === 401) setErrors({ password: err.message || 'Username or password incorrect' })
      else setMessage(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="auth-panel">
      <form className="auth-card" onSubmit={submit} noValidate>
        <div className="auth-card__header">
          <h1 className="auth-card__title">Sign In</h1>
          <p className="auth-card__subtitle">Enter your credentials to continue</p>
        </div>
        <div className="auth-card__body">
          {message && <div className="alert">{message}</div>}
          <Field label="Email Address" id="email" type="email" placeholder="you@example.com"
            autoComplete="email" value={form.email} onChange={set('email')} error={errors.email} autoFocus />
          <Field label="Password" id="password" type="password" placeholder="••••••••"
            autoComplete="current-password" value={form.password} onChange={set('password')} error={errors.password} />
          <button className="btn btn--primary btn--full" type="submit" disabled={busy}>
            {busy ? 'Signing in…' : 'Sign In'}
          </button>
        </div>
        <div className="auth-card__footer">
          <span>Don&apos;t have an account?</span>
          <Link to="/register">Create one</Link>
        </div>
      </form>
    </div>
  )
}

import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth'
import { useTitle } from '../hooks'
import { Field } from '../components/ui'

export default function Register() {
  useTitle('Register')
  const { register } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({ name: '', email: '', password: '' })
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
      await register(form.name, form.email, form.password)
      navigate('/pages', { replace: true })
    } catch (err) {
      if (err.status === 422) setErrors(err.errors)
      else setMessage(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="auth-panel auth-panel--right">
      <form className="auth-card" onSubmit={submit} noValidate>
        <div className="auth-card__header">
          <h1 className="auth-card__title">Create Account</h1>
          <p className="auth-card__subtitle">Start building your pages today</p>
        </div>
        <div className="auth-card__body">
          {message && <div className="alert">{message}</div>}
          <Field label="Full Name" id="name" placeholder="John Doe" autoComplete="name"
            value={form.name} onChange={set('name')} error={errors.name} autoFocus />
          <Field label="Email Address" id="email" type="email" placeholder="you@example.com" autoComplete="email"
            value={form.email} onChange={set('email')} error={errors.email} />
          <Field label="Password" id="password" type="password" placeholder="••••••••" autoComplete="new-password"
            value={form.password} onChange={set('password')} error={errors.password} hint="Minimum 6 characters" />
          <button className="btn btn--primary btn--full" type="submit" disabled={busy}>
            {busy ? 'Creating account…' : 'Create Account'}
          </button>
        </div>
        <div className="auth-card__footer">
          <span>Already have an account?</span>
          <Link to="/login">Sign in</Link>
        </div>
      </form>
    </div>
  )
}

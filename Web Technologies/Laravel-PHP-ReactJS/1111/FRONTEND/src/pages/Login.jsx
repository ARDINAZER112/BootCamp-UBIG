import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth.jsx'
import { errorMessage } from '../api'
import Alert from '../components/Alert.jsx'
import PageHeader from '../components/PageHeader.jsx'

export default function Login() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const successMessage = location.state?.message
  const [idCardNumber, setIdCardNumber] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')
    setLoading(true)
    try {
      await login(idCardNumber, password)
      navigate('/dashboard', { replace: true })
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setLoading(false)
    }
  }

  return (
    <main>
      <PageHeader title="Job Seekers Platform" />
      <div className="container">
        <div className="row justify-content-center">
          <div className="col-md-6">
            <form className="card card-default" onSubmit={handleSubmit}>
              <div className="card-header">
                <h4 className="mb-0">Login</h4>
              </div>
              <div className="card-body">
                {successMessage && <Alert type="success">{successMessage}</Alert>}
                <Alert>{error}</Alert>
                <div className="form-group row align-items-center">
                  <div className="col-4 text-right">ID Card Number</div>
                  <div className="col-8">
                    <input
                      type="text"
                      className="form-control"
                      value={idCardNumber}
                      onChange={(e) => setIdCardNumber(e.target.value)}
                      required
                    />
                  </div>
                </div>
                <div className="form-group row align-items-center">
                  <div className="col-4 text-right">Password</div>
                  <div className="col-8">
                    <input
                      type="password"
                      className="form-control"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                    />
                  </div>
                </div>
                <div className="form-group row align-items-center mt-4">
                  <div className="col-4"></div>
                  <div className="col-8">
                    <button className="btn btn-primary" disabled={loading}>
                      {loading ? 'Loading...' : 'Login'}
                    </button>
                  </div>
                </div>
              </div>
            </form>
          </div>
        </div>
      </div>
    </main>
  )
}

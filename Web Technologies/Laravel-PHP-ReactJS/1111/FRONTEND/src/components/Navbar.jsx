import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth.jsx'

export default function Navbar() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const handleLogout = async (event) => {
    event.preventDefault()
    await logout().catch(() => {})
    navigate('/login', { replace: true, state: { message: 'Logout success' } })
  }

  return (
    <nav className="navbar navbar-expand-lg sticky-top navbar-dark bg-primary">
      <div className="container">
        <Link className="navbar-brand" to={user ? '/dashboard' : '/login'}>
          Job Seekers Platform
        </Link>
        <div className="collapse navbar-collapse show" id="navbarsExampleDefault">
          <ul className="navbar-nav ml-auto">
            {user ? (
              <>
                <li className="nav-item">
                  <span className="nav-link">{user.name}</span>
                </li>
                <li className="nav-item">
                  <a className="nav-link" href="/login" onClick={handleLogout}>
                    Logout
                  </a>
                </li>
              </>
            ) : (
              <li className="nav-item">
                <Link className="nav-link" to="/login">
                  Login
                </Link>
              </li>
            )}
          </ul>
        </div>
      </div>
    </nav>
  )
}

import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import { rupiah } from '../utils/format.js'

// ===== TEMPLATE INTEGRATION =====
// Struktur navbar / main / footer di bawah ini adalah hasil memecah template HTML
// menjadi komponen. class -> className, tag dibuat self-closing.
export default function Layout() {
  const { user, logout } = useAuth()
  const nav = useNavigate()

  const doLogout = async () => { await logout(); nav('/login') }

  return (
    <>
      <header className="topbar">
        <div className="container topbar-inner">
          <NavLink to="/products" className="brand">
            <span className="brand-mark">K</span> Kopdes <small>Merah Putih</small>
          </NavLink>

          <nav className="menu">
            <NavLink to="/products">Toko</NavLink>
            {/* menu dinamis berdasarkan status login */}
            {user && <NavLink to="/orders">Pesanan</NavLink>}
            {user && <NavLink to="/savings">Simpanan</NavLink>}
            {user && <NavLink to="/loans">Pinjaman</NavLink>}
          </nav>

          <div className="auth">
            {user ? (
              <>
                <span className="who">
                  {user.name}<br /><small>Simpanan {rupiah(user.savings_balance)}</small>
                </span>
                <button className="btn btn-light" onClick={doLogout}>Keluar</button>
              </>
            ) : (
              <>
                <NavLink to="/login" className="btn btn-light">Masuk</NavLink>
                <NavLink to="/register" className="btn btn-gold">Daftar</NavLink>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="container page"><Outlet /></main>

      <footer className="footer">
        <div className="container">© 2026 Koperasi Desa Merah Putih - Simulasi LKS Web Technologies</div>
      </footer>
    </>
  )
}

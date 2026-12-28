import { Navigate, Route, Routes } from 'react-router-dom'
import { useAuth } from './context/AuthContext.jsx'
import Layout from './components/Layout.jsx'
import Login from './pages/Login.jsx'
import Register from './pages/Register.jsx'
import Products from './pages/Products.jsx'
import Orders from './pages/Orders.jsx'
import Savings from './pages/Savings.jsx'
import Loans from './pages/Loans.jsx'

// Route guard: hanya anggota (role user) yang sudah login
function Private({ children }) {
  const { user, loading } = useAuth()
  if (loading) return <p className="center">Memuat...</p>
  if (!user) return <Navigate to="/login" replace />
  if (user.role !== 'user') return <p className="center">Akun admin memakai Admin Dashboard (/admin) di backend.</p>
  return children
}

// Halaman login/register tidak perlu dibuka jika sudah login
function GuestOnly({ children }) {
  const { user, loading } = useAuth()
  if (loading) return <p className="center">Memuat...</p>
  return user ? <Navigate to="/products" replace /> : children
}

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<Navigate to="/products" replace />} />
        <Route path="/products" element={<Products />} />
        <Route path="/login" element={<GuestOnly><Login /></GuestOnly>} />
        <Route path="/register" element={<GuestOnly><Register /></GuestOnly>} />
        <Route path="/orders" element={<Private><Orders /></Private>} />
        <Route path="/savings" element={<Private><Savings /></Private>} />
        <Route path="/loans" element={<Private><Loans /></Private>} />
        <Route path="*" element={<p className="center">Halaman tidak ditemukan</p>} />
      </Route>
    </Routes>
  )
}

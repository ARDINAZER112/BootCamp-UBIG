import { Navigate, Route, Routes } from 'react-router-dom'
import { useAuth } from './auth'
import Login from './pages/Login'
import Register from './pages/Register'
import Pages from './pages/Pages'
import Builder from './pages/Builder'
import Preview from './pages/Preview'

function PrivateRoute({ children }) {
  const { isLoggedIn } = useAuth()
  return isLoggedIn ? children : <Navigate to="/login" replace />
}

function GuestRoute({ children }) {
  const { isLoggedIn } = useAuth()
  return isLoggedIn ? <Navigate to="/pages" replace /> : children
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<GuestRoute><Login /></GuestRoute>} />
      <Route path="/register" element={<GuestRoute><Register /></GuestRoute>} />
      <Route path="/pages" element={<PrivateRoute><Pages /></PrivateRoute>} />
      <Route path="/pages/:slug/builder" element={<PrivateRoute><Builder /></PrivateRoute>} />
      <Route path="/pages/:slug/preview" element={<PrivateRoute><Preview /></PrivateRoute>} />
      <Route path="*" element={<Navigate to="/pages" replace />} />
    </Routes>
  )
}

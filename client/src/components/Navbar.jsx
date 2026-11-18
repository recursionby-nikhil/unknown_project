import { Link, useNavigate } from 'react-router-dom'
import { Shield } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { challengesPath } from '../lib/event'

export default function Navbar() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  async function handleLogout() {
    await logout()
    navigate('/')
  }

  return (
    <nav className="nav">
      <Link to="/" className="brand">
        <Shield size={19} />
        <span>UNKNOWN<span className="muted">.PROJECT</span></span>
      </Link>

      <div className="nav-links">
        {user ? (
          <>
            <Link to="/dashboard">DASHBOARD</Link>
            <Link to={challengesPath}>MISSIONS</Link>
            <button onClick={handleLogout}>LOG OUT</button>
          </>
        ) : (
          <>
            <Link to="/login">LOGIN</Link>
            <Link to="/register">REGISTER</Link>
          </>
        )}
      </div>
    </nav>
  )
}

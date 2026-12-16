import { useEffect, useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { challengesPath } from '../lib/event'
import crest from '../../unknown-crest.webp'

function utcClock() {
  return new Date().toISOString().slice(11, 16)
}

export default function Navbar() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [clock, setClock] = useState(utcClock)

  useEffect(() => {
    const timer = setInterval(() => setClock(utcClock()), 30000)
    return () => clearInterval(timer)
  }, [])

  async function handleLogout() {
    await logout()
    navigate('/')
  }

  return (
    <header className="masthead">
      {/* <div className="system-rail" aria-hidden="true">
       
        <span className="rail-center">
          <span className="signal-dot" /> Secure channel
        </span>
        <span>{clock} UTC</span>
      </div> */}

      <nav className="nav" aria-label="Primary">
        <Link to="/" className="brand">
          <img className="crest" src={crest} alt="" aria-hidden="true" />
          <span className="brand-word">
            Unknown<span className="muted">.project</span>
          </span>
        </Link>

        {/* <span className="nav-badge">
          {user ? 'Field agent' : 'Unverified'}
        </span> */}

        <div className="nav-links">
          {user ? (
            <>
              <NavLink to="/dashboard">Dashboard</NavLink>
              <NavLink to={challengesPath}>Missions</NavLink>
              <button type="button" onClick={handleLogout}>
                Log out
              </button>
            </>
          ) : (
            <>
              <NavLink to="/login">Log in</NavLink>
              <NavLink to="/register">Register</NavLink>
            </>
          )}
        </div>
      </nav>
    </header>
  )
}

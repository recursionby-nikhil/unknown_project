import { useEffect, useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { challengesPath } from '../lib/event'

function Sigil() {
  return (
    <svg
      className="sigil"
      viewBox="0 0 32 32"
      aria-hidden="true"
      fill="none"
    >
      <path
        d="M16 2.6 27.8 7.4v8.2c0 7.1-5.1 11.9-11.8 13.8C9.3 27.5 4.2 22.7 4.2 15.6V7.4Z"
        stroke="currentColor"
        strokeWidth="1.3"
      />
      <circle
        cx="16"
        cy="15.2"
        r="5.1"
        stroke="var(--blood-bright)"
        strokeWidth="1"
      />
      <circle cx="16" cy="15.2" r="1.5" fill="var(--blood-bright)" />
      <path d="M5.6 15.2h4.3M22.1 15.2h4.3M16 4.1v4" stroke="currentColor" strokeWidth="1" />
    </svg>
  )
}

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
          <Sigil />
          <span className="brand-word">
            Unknown<span className="muted">.project</span>
          </span>
        </Link>

        <span className="nav-badge">
          {user ? 'Field agent' : 'Unverified'}
        </span>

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

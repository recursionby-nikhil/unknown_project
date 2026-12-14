import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import Navbar from '../components/Navbar'
import { useAuth } from '../context/AuthContext'

export default function Login() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setLoading(true)

    try {
      await login(email, password)
      navigate('/dashboard', { replace: true })
    } catch (err) {
      setError(err.response?.data?.error || 'Login failed.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="page login-page">
      <Navbar />

      <section className="form-shell">
        <aside className="form-aside">
          <p className="path">auth/login</p>
          <ul className="protocol">
            <li>Credentials are checked on the server, never in the browser.</li>
            <li>Your session is sealed in an HTTP-only cookie.</li>
            <li>Every attempt is attributed to your personnel file.</li>
          </ul>
          <p className="aside-note">
            Field identities are individual. Nothing you solve, read or spend is
            shared with another participant.
          </p>
        </aside>

        <div className="form-panel">
          <div className="file-head">
            <span>File_02</span>
            <span>Personnel access</span>
          </div>

          <h2>Access portal</h2>

          {location.state?.message && (
            <p className="form-success">{location.state.message}</p>
          )}

          <form onSubmit={handleSubmit} className="auth-form">
            <label htmlFor="login-email">Email address</label>
            <input
              id="login-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              required
            />

            <label htmlFor="login-password">Password</label>
            <input
              id="login-password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              required
            />

            {error && <p className="form-error">{error}</p>}

            <button className="primary" disabled={loading}>
              <span className="prompt">&gt;</span>
              {loading ? 'Authenticating…' : 'Sign in'}
            </button>
          </form>

          <p className="auth-switch">
            New here? <Link to="/register">Create an account</Link>
          </p>
        </div>
      </section>
    </main>
  )
}

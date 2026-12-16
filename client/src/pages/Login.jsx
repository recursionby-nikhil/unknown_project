import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import Navbar from '../components/Navbar'
import { useAuth } from '../context/AuthContext'
import api from '../lib/api'

export default function Login() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [resending, setResending] = useState(false)
  const [resendMessage, setResendMessage] = useState('')
  const [resendError, setResendError] = useState('')

  async function handleResend() {
    setResendMessage('')
    setResendError('')

    if (!email.trim()) {
      setResendError('Enter your email address above first.')
      return
    }

    setResending(true)

    try {
      const { data } = await api.post('/auth/resend-verification', {
        email: email.trim()
      })
      setResendMessage(data.message || 'Verification email requested.')
    } catch (err) {
      setResendError(
        err.response?.data?.error || 'Could not request a verification email.'
      )
    } finally {
      setResending(false)
    }
  }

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

      <section className="auth-shell">
        <header className="auth-head">
          <p className="path">personnel access</p>
          <h2>Access portal</h2>
        </header>

        {location.state?.message && (
          <p className="form-success">{location.state.message}</p>
        )}

        <form onSubmit={handleSubmit} className="auth-form">
          <div className="auth-field">
            <label htmlFor="login-email">Email address</label>
            <input
              id="login-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              required
            />
          </div>

          <div className="auth-field">
            <label htmlFor="login-password">Password</label>
            <input
              id="login-password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              required
            />
          </div>

          {error && <p className="form-error">{error}</p>}

          <button className="auth-submit" disabled={loading}>
            {loading ? 'Authenticating…' : 'Sign in'}
          </button>
        </form>

        <div className="auth-resend">
          <button
            type="button"
            onClick={handleResend}
            disabled={resending}
          >
            {resending ? 'Sending…' : 'Resend verification email'}
          </button>
          {resendMessage && <p className="form-success">{resendMessage}</p>}
          {resendError && <p className="form-error">{resendError}</p>}
        </div>

        <p className="auth-switch">
          New here? <Link to="/register">Create an account</Link>
        </p>
      </section>
    </main>
  )
}

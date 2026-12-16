import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import Navbar from '../components/Navbar'
import { useAuth } from '../context/AuthContext'

export default function Register() {
  const { register } = useAuth()
  const navigate = useNavigate()

  const [form, setForm] = useState({
    fullName: '',
    email: '',
    password: ''
  })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  function update(e) {
    setForm({ ...form, [e.target.name]: e.target.value })
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setLoading(true)

    try {
      const response = await register(form.fullName, form.email, form.password)
      const emailSent = response?.data?.emailSent !== false

      navigate('/login', {
        state: {
          message: emailSent
            ? 'Account created. Check your email for the verification link.'
            : 'Account created, but the verification email could not be sent. Use "Resend verification email" below in a moment.'
        }
      })
    } catch (err) {
      setError(err.response?.data?.error || 'Registration failed.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="page register-page">
      <Navbar />

      <section className="auth-shell">
        <header className="auth-head">
          <p className="path">new personnel</p>
          <h2>Create account</h2>
          <p className="description">
            Create your account to enter the investigation system.
          </p>
        </header>

        <form onSubmit={handleSubmit} className="auth-form">
          <div className="auth-field">
            <label htmlFor="register-name">Full name</label>
            <input
              id="register-name"
              name="fullName"
              autoComplete="name"
              value={form.fullName}
              onChange={update}
              required
            />
          </div>

          <div className="auth-field">
            <label htmlFor="register-email">Email address</label>
            <input
              id="register-email"
              name="email"
              type="email"
              autoComplete="email"
              value={form.email}
              onChange={update}
              required
            />
          </div>

          <div className="auth-field">
            <label htmlFor="register-password">Password</label>
            <input
              id="register-password"
              name="password"
              type="password"
              autoComplete="new-password"
              value={form.password}
              onChange={update}
              minLength={12}
              maxLength={128}
              required
            />
            <p className="form-note">
              Twelve characters minimum. Length matters more than punctuation.
            </p>
          </div>

          {error && <p className="form-error">{error}</p>}

          <button className="auth-submit" disabled={loading}>
            {loading ? 'Creating account…' : 'Create account'}
          </button>
        </form>

        <p className="auth-switch">
          Already registered? <Link to="/login">Sign in</Link>
        </p>
      </section>
    </main>
  )
}

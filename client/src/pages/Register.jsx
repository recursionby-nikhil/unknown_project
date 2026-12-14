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
      await register(form.fullName, form.email, form.password)
      navigate('/login', {
        state: { message: 'Account created. Check your email for the verification link.' }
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

      <section className="form-shell">
        <aside className="form-aside">
          <p className="path">auth/register</p>
          <ul className="protocol">
            <li>One file per person. Team and squad play are not supported.</li>
            <li>Use a college email so the office can reach you.</li>
            <li>Your password is hashed before it is stored.</li>
          </ul>
          <p className="aside-note">
            Registration is the start of your record, not a leaderboard entry.
            Everything you recover is logged against this identity.
          </p>
        </aside>

        <div className="form-panel">
          <div className="file-head">
            <span>File_01</span>
            <span>New personnel</span>
          </div>

          <h2>Create account</h2>
          <p className="description">
            Create your account to enter the investigation system.
          </p>

          <form onSubmit={handleSubmit} className="auth-form">
            <label htmlFor="register-name">Full name</label>
            <input
              id="register-name"
              name="fullName"
              autoComplete="name"
              value={form.fullName}
              onChange={update}
              required
            />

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

            {error && <p className="form-error">{error}</p>}

            <button className="primary" disabled={loading}>
              <span className="prompt">&gt;</span>
              {loading ? 'Creating account…' : 'Create account'}
            </button>
          </form>

          <p className="auth-switch">
            Already registered? <Link to="/login">Sign in</Link>
          </p>
        </div>
      </section>
    </main>
  )
}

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
    <main className="page">
      <Navbar />

      <section className="auth-panel">
        <p className="eyebrow">INVESTIGATION DIVISION // NEW PERSONNEL</p>
        <h2>CREATE ACCOUNT</h2>
        <p className="description">Create your account to enter the investigation system.</p>

        <form onSubmit={handleSubmit} className="auth-form">
          <label>FULL NAME</label>
          <input name="fullName" value={form.fullName} onChange={update} required />

          <label>EMAIL ADDRESS</label>
          <input name="email" type="email" value={form.email} onChange={update} required />

          <label>PASSWORD</label>
          <input
            name="password"
            type="password"
            value={form.password}
            onChange={update}
            minLength={12}
            maxLength={128}
            required
          />

          {error && <p className="form-error">{error}</p>}

          <button className="primary" disabled={loading}>
            {loading ? 'CREATING ACCOUNT...' : 'CREATE ACCOUNT'}
          </button>
        </form>

        <p className="auth-switch">
          Already registered? <Link to="/login">Sign in</Link>
        </p>
      </section>
    </main>
  )
}

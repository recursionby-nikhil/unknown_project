import { useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import Navbar from '../components/Navbar'
import api from '../lib/api'

export default function VerifyEmail() {
  const [params] = useSearchParams()
  const [status, setStatus] = useState('VERIFYING')
  const requestStarted = useRef(false)

  const token = params.get('token')
  const failed = status !== 'VERIFYING' && status !== 'SUCCESS'

  useEffect(() => {
    if (requestStarted.current) return

    requestStarted.current = true

    if (!token) {
      setStatus('INVALID')
      return
    }

    api.post('/auth/verify-email', { token })
      .then(() => setStatus('SUCCESS'))
      .catch(err => {
        console.error('Email verification error:', err.response?.data || err)
        setStatus(
          err.response?.data?.error ||
          err.response?.data?.message ||
          'Verification failed. Check the browser console.'
        )
      })
  }, [token])

  return (
    <main className="page">
      <Navbar />

      <section className="form-shell is-single">
        <div className="form-panel">
          <div className="file-head">
            <span>File_00</span>
            <span>Identity check</span>
          </div>

          <p className="path">auth/verify-email</p>

          <h2 aria-live="polite">
            {status === 'VERIFYING' && 'Verifying email…'}
            {status === 'SUCCESS' && 'Email verified'}
            {failed && 'Verification failed'}
          </h2>

          <p className="description">
            {status === 'VERIFYING' &&
              'Hold on while the office validates your verification token.'}
            {status === 'SUCCESS' &&
              'Your identity is confirmed. You can now log in to open your personnel file.'}
          </p>

          {failed && <p className="form-error">{status}</p>}

          {status === 'SUCCESS' && (
            <Link className="primary" to="/login">
              <span className="prompt">&gt;</span> Continue to login
            </Link>
          )}

          {failed && (
            <p className="auth-switch">
              <Link to="/login">Return to login</Link>
            </p>
          )}
        </div>
      </section>
    </main>
  )
}

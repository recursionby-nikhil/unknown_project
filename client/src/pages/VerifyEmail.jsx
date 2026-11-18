
import { useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import api from '../lib/api'

export default function VerifyEmail() {
  const [params] = useSearchParams()
  const [status, setStatus] = useState('VERIFYING')
  const requestStarted = useRef(false)

  const token = params.get('token')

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
      <section className="auth-panel">
        <p className="eyebrow">IDENTITY VERIFICATION</p>

        <h2>
          {status === 'VERIFYING' && 'VERIFYING EMAIL...'}
          {status === 'SUCCESS' && 'EMAIL VERIFIED'}
          {status !== 'VERIFYING' && status !== 'SUCCESS' && 'VERIFICATION FAILED'}
        </h2>

        <p className="description">
          {status === 'VERIFYING' && 'Please wait while we validate your verification token.'}
          {status === 'SUCCESS' && 'Your email address has been verified. You can now log in.'}
        </p>

        {status !== 'VERIFYING' && status !== 'SUCCESS' && (
          <p className="form-error">{status}</p>
        )}

        {status === 'SUCCESS' && (
          <Link className="primary" to="/login">
            CONTINUE TO LOGIN
          </Link>
        )}

        {status !== 'VERIFYING' && status !== 'SUCCESS' && (
          <Link to="/login">Return to login</Link>
        )}
      </section>
    </main>
  )
}


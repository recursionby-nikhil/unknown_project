import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, LockKeyhole } from 'lucide-react'
import Navbar from '../components/Navbar'
import { useAuth } from '../context/AuthContext'
import api from '../lib/api'
import { EVENT_SLUG, challengesPath } from '../lib/event'

export default function Dashboard() {
  const { user } = useAuth()

  const [event, setEvent] = useState(null)
  const [registration, setRegistration] = useState(null)

  const [form, setForm] = useState({
    rollNumber: '',
    studyYear: 'FIRST'
  })

  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)

  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  async function loadDashboard() {
    setError('')

    const [eventResult, registrationResult] = await Promise.allSettled([
      api.get(`/events/${EVENT_SLUG}`),
      api.get(`/events/${EVENT_SLUG}/registration`)
    ])

    if (eventResult.status === 'fulfilled') {
      const data = eventResult.value.data
      setEvent(data.event || data)
    } else {
      setError(
        eventResult.reason.response?.data?.error ||
        'Unable to load event details.'
      )
    }

    if (registrationResult.status === 'rejected') {
      if (registrationResult.reason.response?.status === 404) {
        setRegistration(null)
      } else {
        setRegistration(null)
        setError(
          registrationResult.reason.response?.data?.error ||
          'Unable to load registration.'
        )
      }

      setLoading(false)
      return
    }

    const registrationData = registrationResult.value.data
    setRegistration(registrationData.registration || registrationData)
    setLoading(false)
  }

  useEffect(() => {
    loadDashboard()
  }, [])

  async function handleRegister(e) {
    e.preventDefault()
    setError('')
    setSuccess('')
    setSubmitting(true)

    try {
      await api.post(`/events/${EVENT_SLUG}/register`, form)
      setSuccess('Individual event registration completed successfully.')
      await loadDashboard()
    } catch (err) {
      setError(err.response?.data?.error || 'Event registration failed.')
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return (
      <main className="page dashboard-page">
        <Navbar />
        <p className="page-message">Loading dashboard…</p>
      </main>
    )
  }

  const registered = Boolean(registration)

  return (
    <main className="page dashboard-page">
      <Navbar />

      <section className="dossier">
        <header className="dash-head">
          <div>
            <p className="path">personnel/me</p>
            <h2>Welcome, {user?.fullName || 'agent'}</h2>
            <p className="lede">{user?.email}</p>
          </div>

          <div className="dash-chips">
            <span className="tag tag-live">Individual</span>
            <span className="tag">
              {registered ? 'Registration confirmed' : 'Registration open'}
            </span>
          </div>
        </header>

        {error && <p className="form-error">{error}</p>}
        {success && <p className="form-success">{success}</p>}

        <div className="dash-grid">
          <article className="dash-card dash-span-7">
            <div className="dash-card-head">
              <span>Current operation</span>
              <span className="tag tag-live">{event?.status || 'Unknown'}</span>
            </div>

            <h3>{event?.name || 'PROJECT UNKNOWN 2026'}</h3>

            <p>{event?.description}</p>

            <dl className="dash-data">
              <div>
                <dt>Status</dt>
                <dd>{event?.status || 'Unknown'}</dd>
              </div>
              <div>
                <dt>Participation</dt>
                <dd>Individual</dd>
              </div>
              <div>
                <dt>Registration</dt>
                <dd>{registered ? 'Confirmed' : 'Not filed'}</dd>
              </div>
            </dl>
          </article>

          {registered ? (
            <article className="dash-card dash-span-5">
              <div className="dash-card-head">
                <span>Participant record</span>
                <span className="tag tag-live">Confirmed</span>
              </div>

              <h3>Registration confirmed</h3>

              <p>
                Your record is active. Every solve, hint and point stays attached
                to this identity.
              </p>

              <dl className="dash-data">
                <div>
                  <dt>Study year</dt>
                  <dd>{registration.studyYear}</dd>
                </div>
                <div>
                  <dt>Status</dt>
                  <dd>{registration.status}</dd>
                </div>
              </dl>
            </article>
          ) : (
            <article className="dash-card dash-span-5">
              <div className="dash-card-head">
                <span>Personnel intake</span>
                <span className="tag tag-muted">Open</span>
              </div>

              <h3>Register for the event</h3>

              <form onSubmit={handleRegister} className="auth-form">
                <div className="field-grid">
                  <div className="field">
                    <label htmlFor="roll-number">Roll number</label>
                    <input
                      id="roll-number"
                      value={form.rollNumber}
                      onChange={e =>
                        setForm({ ...form, rollNumber: e.target.value })
                      }
                      required
                    />
                  </div>

                  <div className="field">
                    <label htmlFor="study-year">Year</label>
                    <select
                      id="study-year"
                      value={form.studyYear}
                      onChange={e =>
                        setForm({ ...form, studyYear: e.target.value })
                      }
                    >
                      <option value="FIRST">1st year</option>
                      <option value="SECOND">2nd year</option>
                      <option value="THIRD">3rd year</option>
                      <option value="FOURTH">4th year</option>
                    </select>
                  </div>
                </div>

                <button className="primary" disabled={submitting}>
                  <span className="prompt">&gt;</span>
                  {submitting ? 'Registering…' : 'Register for event'}
                </button>
              </form>
            </article>
          )}

          <article className="dash-card dash-span-12 dash-archive">
            <div className="dash-archive-copy">
              <div className="dash-card-head">
                <span>Mission archive</span>
                <span className={`tag ${registered ? 'tag-live' : 'tag-muted'}`}>
                  {registered ? 'Open' : 'Sealed'}
                </span>
              </div>

              <h3>{registered ? 'Mission archive' : 'Archive sealed'}</h3>

              <p>
                {registered
                  ? 'Open the archive to reach unlocked challenges, evidence files, progressive hints and flag submission.'
                  : 'Register above to release the mission files. The archive opens once your individual record is filed.'}
              </p>
            </div>

            {registered ? (
              <Link className="secondary mission-link" to={challengesPath}>
                Open missions <ArrowRight size={14} />
              </Link>
            ) : (
              <span className="dash-locked">
                <LockKeyhole size={14} /> Unlocks after registration
              </span>
            )}
          </article>
        </div>
      </section>
    </main>
  )
}

import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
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
      <main className="page">
        <p className="page-message">LOADING DASHBOARD...</p>
      </main>
    )
  }

  return (
    <main className="page">
      <Navbar />

      <section className="dashboard-panel">
        <p className="eyebrow">
          INVESTIGATION DIVISION // PERSONNEL FILE
        </p>

        <h2>WELCOME, {user?.fullName?.toUpperCase()}</h2>
        <p className="description">{user?.email}</p>

        {error && <p className="form-error">{error}</p>}
        {success && <p className="form-success">{success}</p>}

        <div className="event-card">
          <p className="eyebrow">CURRENT OPERATION</p>

          <h3>{event?.name || 'PROJECT UNKNOWN 2026'}</h3>

          <p>{event?.description}</p>

          <p className="event-status">
            STATUS: {event?.status || 'UNKNOWN'}
          </p>
        </div>

        {!registration ? (
          <div className="event-card">
            <p className="eyebrow">JOIN THE INVESTIGATION</p>

            <h3>INDIVIDUAL EVENT REGISTRATION</h3>

            <p>
              Create your participant record to access the challenges.
              Every participant competes individually.
            </p>

            <form onSubmit={handleRegister} className="auth-form">
              <label>COLLEGE ROLL NUMBER</label>

              <input
                value={form.rollNumber}
                onChange={e =>
                  setForm({ ...form, rollNumber: e.target.value })
                }
                required
              />

              <label>YEAR OF STUDY</label>

              <select
                value={form.studyYear}
                onChange={e =>
                  setForm({ ...form, studyYear: e.target.value })
                }
              >
                <option value="FIRST">1st Year</option>
                <option value="SECOND">2nd Year</option>
                <option value="THIRD">3rd Year</option>
                <option value="FOURTH">4th Year</option>
              </select>

              <button className="primary" disabled={submitting}>
                {submitting ? 'REGISTERING...' : 'REGISTER FOR EVENT'}
              </button>
            </form>
          </div>
        ) : (
          <>
            <div className="event-card">
              <p className="eyebrow">PARTICIPANT STATUS</p>

              <h3>REGISTRATION CONFIRMED</h3>

              <p>Your individual event registration is active.</p>

              <p>Participation: INDIVIDUAL</p>
              <p>Study year: {registration.studyYear}</p>

              <p className="event-status">
                STATUS: {registration.status}
              </p>
            </div>

            <div className="event-card">
              <p className="eyebrow">CHALLENGE ACCESS</p>

              <h3>MISSION ARCHIVE</h3>

              <p>
                Open the mission archive to access unlocked challenges,
                recovered files, progressive hints and flag submission.
                Your solves, hints and points belong to you alone.
              </p>

              <Link className="secondary mission-link" to={challengesPath}>
                OPEN MISSIONS
              </Link>
            </div>
          </>
        )}
      </section>
    </main>
  )
}

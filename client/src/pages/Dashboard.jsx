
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
  const [team, setTeam] = useState(null)

  const [form, setForm] = useState({
    rollNumber: '',
    studyYear: 'FIRST'
  })

  const [teamName, setTeamName] = useState('')
  const [inviteCode, setInviteCode] = useState('')

  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [teamLoading, setTeamLoading] = useState(false)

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
        setTeam(null)
      } else {
        setRegistration(null)
        setTeam(null)
        setError(
          registrationResult.reason.response?.data?.error ||
          'Unable to load registration.'
        )
      }

      setLoading(false)
      return
    }

    const registrationData = registrationResult.value.data
    const currentRegistration =
      registrationData.registration || registrationData

    setRegistration(currentRegistration)

    try {
      const teamResponse = await api.get(
        `/events/${EVENT_SLUG}/teams/me`
      )

      setTeam(teamResponse.data.team || null)
    } catch (err) {
      setTeam(null)
      setError(
        err.response?.data?.error ||
        'Unable to load team information.'
      )
    } finally {
      setLoading(false)
    }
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
      setSuccess('Event registration completed successfully.')
      await loadDashboard()
    } catch (err) {
      setError(err.response?.data?.error || 'Event registration failed.')
    } finally {
      setSubmitting(false)
    }
  }

  async function handleCreateTeam(e) {
    e.preventDefault()
    setError('')
    setSuccess('')
    setTeamLoading(true)

    try {
      await api.post(`/events/${EVENT_SLUG}/teams`, {
        name: teamName
      })

      setTeamName('')
      setSuccess('Team created successfully.')
      await loadDashboard()
    } catch (err) {
      setError(err.response?.data?.error || 'Unable to create team.')
    } finally {
      setTeamLoading(false)
    }
  }

  async function handleJoinTeam(e) {
    e.preventDefault()
    setError('')
    setSuccess('')
    setTeamLoading(true)

    try {
      const response = await api.post(
        `/events/${EVENT_SLUG}/teams/join`,
        { inviteCode }
      )

      setInviteCode('')
      setSuccess(response.data.message || 'Team joined successfully.')
      await loadDashboard()
    } catch (err) {
      setError(err.response?.data?.error || 'Unable to join team.')
    } finally {
      setTeamLoading(false)
    }
  }

  async function handleLeaveTeam() {
    const confirmed = window.confirm(
      'Are you sure you want to leave this team?'
    )

    if (!confirmed) return

    setError('')
    setSuccess('')
    setTeamLoading(true)

    try {
      const response = await api.post(
        `/events/${EVENT_SLUG}/teams/leave`
      )

      setSuccess(response.data.message || 'You left the team.')
      await loadDashboard()
    } catch (err) {
      setError(err.response?.data?.error || 'Unable to leave team.')
    } finally {
      setTeamLoading(false)
    }
  }

  async function copyInviteCode() {
    try {
      await navigator.clipboard.writeText(team.inviteCode)
      setSuccess('Invite code copied to clipboard.')
    } catch {
      setError('Unable to copy invite code.')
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

            <h3>EVENT REGISTRATION</h3>

            <p>
              Create your participant record to access the challenges.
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

              <p>Your event registration is active.</p>

              <p>Participation: {registration.participationMode}</p>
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
              </p>

              <Link className="secondary mission-link" to={challengesPath}>
                OPEN MISSIONS
              </Link>
            </div>

            <div className="event-card">
              <p className="eyebrow">TEAM OPERATIONS</p>

              <h3>TEAM MANAGEMENT</h3>

              {!team ? (
                <>
                  <p>
                    You are currently participating individually.
                    You can create a team or join an existing one.
                  </p>

                  <div className="team-actions">
                    <form
                      onSubmit={handleCreateTeam}
                      className="auth-form"
                    >
                      <h4>CREATE A TEAM</h4>

                      <label>TEAM NAME</label>

                      <input
                        value={teamName}
                        onChange={e => setTeamName(e.target.value)}
                        placeholder="Enter team name"
                        minLength={2}
                        maxLength={30}
                        required
                      />

                      <button
                        className="primary"
                        disabled={teamLoading}
                      >
                        {teamLoading ? 'PROCESSING...' : 'CREATE TEAM'}
                      </button>
                    </form>

                    <div className="team-divider" />

                    <form
                      onSubmit={handleJoinTeam}
                      className="auth-form"
                    >
                      <h4>JOIN AN EXISTING TEAM</h4>

                      <label>TEAM INVITE CODE</label>

                      <input
                        value={inviteCode}
                        onChange={e => setInviteCode(e.target.value)}
                        placeholder="Enter invite code"
                        minLength={8}
                        maxLength={40}
                        required
                      />

                      <button
                        className="primary"
                        disabled={teamLoading}
                      >
                        {teamLoading ? 'PROCESSING...' : 'JOIN TEAM'}
                      </button>
                    </form>
                  </div>
                </>
              ) : (
                <>
                  <h3>{team.name}</h3>

                  <p className="event-status">
                    TEAM STATUS: {team.status}
                  </p>

                  <p>
                    MEMBERS: {team.memberCount}/{team.maxMembers}
                  </p>

                  <div className="invite-box">
                    <p className="eyebrow">TEAM INVITE CODE</p>

                    <div className="invite-code">
                      <code>{team.inviteCode}</code>

                      <button
                        type="button"
                        onClick={copyInviteCode}
                        className="secondary"
                      >
                        COPY
                      </button>
                    </div>
                  </div>

                  <h4>TEAM MEMBERS</h4>

                  <div className="team-members">
                    {team.members.map(member => (
                      <div
                        className="team-member"
                        key={member.userId}
                      >
                        <div>
                          <strong>{member.fullName}</strong>
                          <p>{member.studyYear} YEAR</p>
                        </div>
                      </div>
                    ))}
                  </div>

                  <button
                    className="danger-button"
                    onClick={handleLeaveTeam}
                    disabled={teamLoading}
                  >
                    {teamLoading ? 'PROCESSING...' : 'LEAVE TEAM'}
                  </button>

                  <p className="description">
                    To switch teams, enter another team's invite code
                    after leaving, or join directly using the join
                    form when available.
                  </p>
                </>
              )}
            </div>
          </>
        )}
      </section>
    </main>
  )
}

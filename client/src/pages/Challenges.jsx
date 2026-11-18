import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  ArrowRight,
  CheckCircle2,
  FileText,
  LockKeyhole
} from 'lucide-react'

import Navbar from '../components/Navbar'
import api from '../lib/api'
import { EVENT_SLUG, challengePath } from '../lib/event'

function stateOf(challenge) {
  if (challenge.isSolved) return { key: 'solved', label: 'SOLVED' }
  if (!challenge.modeAvailable) return { key: 'locked', label: 'NOT YOUR MODE' }
  if (challenge.isUnlocked) return { key: 'available', label: 'AVAILABLE' }
  return { key: 'locked', label: 'LOCKED' }
}

export default function Challenges() {
  const { slug = EVENT_SLUG } = useParams()

  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  async function loadChallenges() {
    setError('')

    try {
      const response = await api.get(`/events/${slug}/challenges`)
      setData(response.data)
    } catch (err) {
      setError(
        err.response?.data?.error ||
        'Unable to load the mission archive.'
      )
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    setLoading(true)
    loadChallenges()
  }, [slug])

  const challenges = data?.challenges ?? []
  const solvedCount = challenges.filter(challenge => challenge.isSolved).length
  const earnedPoints = challenges
    .filter(challenge => challenge.isSolved)
    .reduce((total, challenge) => total + challenge.points, 0)

  return (
    <main className="page">
      <Navbar />

      <section className="challenge-panel">
        <p className="eyebrow">INVESTIGATION DIVISION // MISSION ARCHIVE</p>

        <h2>MISSIONS</h2>

        {loading && <p className="page-message">DECRYPTING MISSION FILES...</p>}

        {!loading && error && (
          <>
            <p className="form-error">{error}</p>
            <Link className="secondary" to="/dashboard">
              RETURN TO DASHBOARD
            </Link>
          </>
        )}

        {!loading && !error && (
          <>
            <div className="mission-summary">
              <span>
                MODE <strong>{data.participationMode}</strong>
              </span>
              <span>
                SOLVED{' '}
                <strong>
                  {solvedCount}/{challenges.length}
                </strong>
              </span>
              <span>
                POINTS <strong>{earnedPoints}</strong>
              </span>
            </div>

            {challenges.length === 0 && (
              <p className="description">
                No missions have been published for this operation yet.
              </p>
            )}

            <div className="mission-list">
              {challenges.map((challenge, index) => {
                const state = stateOf(challenge)
                const clickable =
                  challenge.isUnlocked && challenge.modeAvailable

                const body = (
                  <>
                    <span className="mission-index">
                      {String(index + 1).padStart(2, '0')}
                    </span>

                    <div className="mission-body">
                      <h3>{challenge.title}</h3>

                      <div className="mission-tags">
                        <span>{challenge.category.toUpperCase()}</span>
                        <span>{challenge.difficulty}</span>
                        <span>{challenge.points} PTS</span>
                        <span>{challenge.mode}</span>
                        {challenge.isOptional && <span>OPTIONAL</span>}
                      </div>
                    </div>

                    <span className={`mission-state state-${state.key}`}>
                      {state.key === 'solved' && (
                        <CheckCircle2 size={13} />
                      )}
                      {state.key === 'locked' && <LockKeyhole size={13} />}
                      {state.label}
                    </span>

                    {clickable && (
                      <span className="mission-arrow">
                        <ArrowRight size={16} />
                      </span>
                    )}
                  </>
                )

                return clickable ? (
                  <Link
                    key={challenge.id}
                    to={challengePath(challenge.slug, slug)}
                    className={`mission-card mission-${state.key}`}
                  >
                    {body}
                  </Link>
                ) : (
                  <div
                    key={challenge.id}
                    className={`mission-card mission-${state.key}`}
                  >
                    {body}
                  </div>
                )
              })}
            </div>

            <p className="description challenge-note">
              <FileText size={13} /> Mission files are only released once a
              mission is unlocked for your participation mode.
            </p>
          </>
        )}
      </section>
    </main>
  )
}

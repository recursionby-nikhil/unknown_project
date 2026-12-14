import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  ArrowRight,
  CheckCircle2,
  FileText,
  LockKeyhole,
  Unlock
} from 'lucide-react'

import Navbar from '../components/Navbar'
import api from '../lib/api'
import { EVENT_SLUG, challengePath } from '../lib/event'
import vaultBg from '../../Nocturnal Enigma_ Shadows of Halloween.jpeg'

function stateOf(challenge) {
  if (challenge.isSolved) return { key: 'solved', label: 'Solved' }
  if (challenge.isUnlocked) return { key: 'available', label: 'Available' }
  return { key: 'locked', label: 'Sealed' }
}

export default function Challenges() {
  const { slug = EVENT_SLUG } = useParams()

  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  // Chests are presentation only. Unlock state always comes from the API.
  const [openIds, setOpenIds] = useState(() => new Set())
  const [deniedId, setDeniedId] = useState(null)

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
    setOpenIds(new Set())
    loadChallenges()
  }, [slug])

  function toggleChest(challenge) {
    const canOpen = challenge.isUnlocked || challenge.isSolved

    if (!canOpen) {
      setDeniedId(challenge.id)
      return
    }

    setOpenIds(previous => {
      const next = new Set(previous)

      if (next.has(challenge.id)) {
        next.delete(challenge.id)
      } else {
        next.add(challenge.id)
      }

      return next
    })
  }

  const challenges = data?.challenges ?? []
  const solvedCount = challenges.filter(challenge => challenge.isSolved).length

  // The API sends the authoritative total (sum of the snapshotted solve
  // awards). The fallback only exists for older payloads.
  const earnedPoints =
    data?.earnedPoints ??
    challenges
      .filter(challenge => challenge.isSolved)
      .reduce(
        (total, challenge) =>
          total + (challenge.pointsAwarded ?? challenge.points),
        0
      )

  return (
    <main className="page vault-page">
      <div
        className="vault-bg"
        aria-hidden="true"
        style={{ backgroundImage: `url("${vaultBg}")` }}
      />

      <Navbar />

      <section className="archive vault-archive">
        <header className="vault-head">
          <div className="vault-heading">
            {/* <p className="path">case/2026/mission-vault</p> */}
            <h2>Mission vault</h2>
            <p className="lede">
              Each mission is locked inside a treasure box. Open a box to read
              its file, then step through to the challenge. Sealed boxes yield
              as you clear the mission before them.
            </p>
          </div>

          {!loading && !error && (
            <dl className="vault-stats">
              <div>
                <dt>Solved</dt>
                <dd>
                  {solvedCount}/{challenges.length}
                </dd>
              </div>
              <div>
                <dt>Points</dt>
                <dd>{earnedPoints}</dd>
              </div>
              <div>
                <dt>Participation</dt>
                <dd className="vault-stats-word">Individual</dd>
              </div>
            </dl>
          )}
        </header>

        {loading && <p className="page-message">Unlocking the vault…</p>}

        {!loading && error && (
          <>
            <p className="form-error">{error}</p>
            <Link className="secondary" to="/dashboard">
              Return to dashboard
            </Link>
          </>
        )}

        {!loading && !error && (
          <>
            {challenges.length === 0 && (
              <p className="description">
                No treasure boxes have been placed in the vault yet.
              </p>
            )}

            <div className="vault-grid">
              {challenges.map((challenge, index) => {
                const state = stateOf(challenge)
                const isOpen = openIds.has(challenge.id)
                const canOpen = challenge.isUnlocked || challenge.isSolved
                const locked = state.key === 'locked'
                const denied = deniedId === challenge.id

                // Solved missions show the snapshotted award; open ones show
                // what solving now would pay after unlocked hints.
                const displayPoints = challenge.isSolved
                  ? challenge.pointsAwarded ?? challenge.points
                  : challenge.pointsIfSolved ?? challenge.points

                const pointsDeducted = challenge.isSolved
                  ? Math.max(
                      0,
                      challenge.points -
                        (challenge.pointsAwarded ?? challenge.points)
                    )
                  : challenge.pointsDeducted ?? 0

                return (
                  <article
                    key={challenge.id}
                    className={[
                      'vault-chest',
                      `chest-${state.key}`,
                      isOpen ? 'is-open' : '',
                      denied ? 'is-denied' : ''
                    ]
                      .filter(Boolean)
                      .join(' ')}
                    onAnimationEnd={event => {
                      if (
                        event.animationName === 'chest-denied' &&
                        deniedId === challenge.id
                      ) {
                        setDeniedId(null)
                      }
                    }}
                  >
                    <button
                      type="button"
                      className="chest-trigger"
                      aria-expanded={isOpen}
                      aria-controls={`chest-panel-${challenge.id}`}
                      aria-disabled={!canOpen}
                      title={
                        canOpen
                          ? isOpen
                            ? 'Close this treasure box'
                            : 'Open this treasure box'
                          : 'Sealed until the previous mission is solved'
                      }
                      onClick={() => toggleChest(challenge)}
                    >
                      <span className="chest-topline">
                        <span className="chest-index">
                          Mission {String(index + 1).padStart(2, '0')}
                        </span>
                        <span className={`chest-state state-${state.key}`}>
                          {state.key === 'solved' && <CheckCircle2 size={12} />}
                          {state.key === 'available' && <Unlock size={12} />}
                          {state.key === 'locked' && (
                            <LockKeyhole size={12} />
                          )}
                          {state.label}
                        </span>
                      </span>

                      <span className="chest-art" aria-hidden="true">
                        <span className="chest-glow" />
                        <span className="chest-lid">
                          <i className="chest-band" />
                        </span>
                        <span className="chest-base">
                          <i className="chest-band" />
                          <i className="chest-lock" />
                        </span>
                        <span className="chest-beam" />
                      </span>

                      <span className="chest-prompt">
                        {isOpen
                          ? 'Close the box'
                          : canOpen
                            ? 'Open the treasure box'
                            : 'Sealed — clear the mission before'}
                      </span>
                    </button>

                    <div
                      id={`chest-panel-${challenge.id}`}
                      className="chest-panel"
                      role="region"
                      aria-label={`${challenge.title} mission file`}
                      hidden={!isOpen}
                    >
                      <h3>{challenge.title}</h3>

                      <div className="mission-tags">
                        <span>{challenge.category}</span>
                        <span>{challenge.difficulty}</span>
                        <span>{displayPoints} pts</span>
                        {pointsDeducted > 0 && (
                          <span>−{pointsDeducted} hints</span>
                        )}
                        {challenge.isOptional && <span>optional</span>}
                      </div>

                      {challenge.isUnlocked ? (
                        <Link
                          className="secondary chest-enter"
                          to={challengePath(challenge.slug, slug)}
                        >
                          Enter mission <ArrowRight size={14} />
                        </Link>
                      ) : (
                        <p className="chest-sealed-note">
                          <LockKeyhole size={12} /> File sealed until this
                          mission unlocks.
                        </p>
                      )}
                    </div>
                  </article>
                )
              })}
            </div>

            <p className="description challenge-note">
              <FileText size={13} /> The vault only opens boxes your individual
              record has earned. Unlock state is always confirmed on the server.
            </p>
          </>
        )}
      </section>
    </main>
  )
}

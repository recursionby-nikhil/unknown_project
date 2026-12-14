import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, Download, LockKeyhole } from 'lucide-react'

import Navbar from '../components/Navbar'
import api from '../lib/api'
import { EVENT_SLUG } from '../lib/event'
import forgottenBg from '../../forgotten-document.webp'
import gatewayBg from '../../hidden-gateway.webp'
import directoryBg from '../../forgotten-directory.webp'
import administratorBg from '../../the-administrator.webp'
import transmissionBg from '../../encrypted-transmission.webp'
import recordsBg from '../../the-missing-records.webp'
import finalArchiveBg from '../../final-archive.webp'

// Missions that ship their own recovered-art backdrop. The server stays the
// source of truth for progress; this only selects presentation.
const MISSION_BACKDROPS = {
  'challenge-1': {
    page: 'forgotten-page',
    image: forgottenBg,
    title: 'The Forgotten Document'
  },
  'challenge-2': {
    page: 'gateway-page',
    image: gatewayBg,
    title: 'The Hidden Gateway'
  },
  'challenge-3': {
    page: 'directory-page',
    image: directoryBg,
    title: 'The Forgotten Directory'
  },
  'challenge-4': {
    page: 'administrator-page',
    image: administratorBg,
    title: 'The Administrator'
  },
  'challenge-5': {
    page: 'transmission-page',
    image: transmissionBg,
    title: 'The Encrypted Transmission'
  },
  'challenge-6': {
    page: 'records-page',
    image: recordsBg,
    title: 'The Missing Records'
  },
  'challenge-7': {
    page: 'final-page',
    image: finalArchiveBg,
    title: 'The Final Archive'
  }
}

export default function ChallengeDetail() {
  const { slug = EVENT_SLUG, challengeSlug } = useParams()

  const [challenge, setChallenge] = useState(null)
  const [hints, setHints] = useState([])
  const [hintMeta, setHintMeta] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [flag, setFlag] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [result, setResult] = useState(null)

  const [unlockingHintId, setUnlockingHintId] = useState(null)
  const [hintError, setHintError] = useState('')

  const challengeApiPath =
    `/events/${slug}/challenges/${challengeSlug}`

  const missionsPath = `/events/${slug}/challenges`

  async function loadChallenge() {
    setError('')

    try {
      const [challengeResponse, hintResponse] = await Promise.all([
        api.get(challengeApiPath),
        api.get(`${challengeApiPath}/hints`)
      ])

      setChallenge(challengeResponse.data.challenge)
      setHints(hintResponse.data.hints)
      setHintMeta(hintResponse.data)
    } catch (err) {
      setError(
        err.response?.data?.error ||
        'Unable to open this mission.'
      )
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    setLoading(true)
    setChallenge(null)
    setHints([])
    setHintMeta(null)
    setResult(null)
    setFlag('')
    loadChallenge()
  }, [slug, challengeSlug])

  async function handleSubmit(e) {
    e.preventDefault()
    setResult(null)
    setSubmitting(true)

    try {
      const response = await api.post(`${challengeApiPath}/submit`, {
        flag
      })

      setResult(response.data)

      if (response.data.correct) {
        setFlag('')
        const refreshed = await api.get(challengeApiPath)
        setChallenge(refreshed.data.challenge)
      }
    } catch (err) {
      setResult({
        correct: false,
        message: err.response?.data?.error || 'Flag submission failed.'
      })
    } finally {
      setSubmitting(false)
    }
  }

  async function handleUnlockHint(hintId) {
    setHintError('')
    setUnlockingHintId(hintId)

    try {
      await api.post(`${challengeApiPath}/hints/${hintId}/unlock`)

      const hintResponse = await api.get(`${challengeApiPath}/hints`)
      setHints(hintResponse.data.hints)
      setHintMeta(hintResponse.data)
    } catch (err) {
      setHintError(
        err.response?.data?.error || 'Unable to unlock this hint.'
      )
    } finally {
      setUnlockingHintId(null)
    }
  }

  // Pick the backdrop by slug, falling back to the server-provided title.
  const backdrop =
    MISSION_BACKDROPS[challengeSlug] ||
    MISSION_BACKDROPS[challenge?.slug] ||
    Object.values(MISSION_BACKDROPS).find(
      entry => entry.title === challenge?.title
    ) ||
    null

  const displayPoints = challenge
    ? challenge.pointsAwarded ?? challenge.pointsIfSolved ?? challenge.points
    : 0

  const difficultyLabel = challenge?.difficulty
    ? challenge.difficulty.charAt(0).toUpperCase() +
      challenge.difficulty.slice(1).toLowerCase()
    : 'Unrated'

  const hintCost = hintMeta?.pointsPerHint ?? 0

  const resultTone =
    result?.correct && !result.alreadySolved
      ? 'is-success'
      : result?.alreadySolved
        ? 'is-note'
        : 'is-error'

  return (
    <main className={`page mission-page${backdrop ? ` ${backdrop.page}` : ''}`}>
      {backdrop && (
        <div
          className="mission-bg"
          aria-hidden="true"
          style={{ backgroundImage: `url("${backdrop.image}")` }}
        />
      )}

      <Navbar />

      <section className="mission-file">
        <Link className="back-link" to={missionsPath}>
          <ArrowLeft size={14} /> All missions
        </Link>

        {loading && <p className="page-message">Decrypting mission file…</p>}

        {!loading && error && (
          <>
            <h2>Mission unavailable</h2>
            <p className="mission-result is-error">{error}</p>
            <Link className="mission-return" to={missionsPath}>
              Return to missions
            </Link>
          </>
        )}

        {!loading && !error && challenge && (
          <>
            <header className="mission-head">
              <p className="mission-meta">
                {challenge.category} mission. {difficultyLabel} difficulty.{' '}
                {displayPoints} points{' '}
                {challenge.isSolved ? 'awarded' : 'available'}.
              </p>

              <h2>{challenge.title}</h2>

              <p className="mission-status">
                Individual participation.{' '}
                {challenge.isSolved
                  ? 'Mission solved.'
                  : 'Open for submission.'}
              </p>
            </header>

            <div className="mission-layout">
              <div className="mission-columns">
                <div className="mission-column mission-column--brief">
                  <section
                    className="mission-section"
                    aria-labelledby="briefing"
                  >
                    <h3 id="briefing">Briefing</h3>

                    <div className="mission-body">
                      {challenge.description
                        .split('\n')
                        .filter(line => line.trim())
                        .map((line, index) => (
                          <p key={index}>{line}</p>
                        ))}

                      {challenge.files?.length > 0 && (
                        <div className="mission-files">
                          {challenge.files.map(file => (
                            <a
                              key={file.name}
                              className="mission-file-link"
                              href={`/api${challengeApiPath}/files/${encodeURIComponent(file.name)}`}
                            >
                              <Download size={14} /> {file.name}
                            </a>
                          ))}
                        </div>
                      )}
                    </div>
                  </section>
                </div>

                <div className="mission-column mission-column--actions">
                  <section
                    className="mission-section"
                    aria-labelledby="submit"
                  >
                    <h3 id="submit">Submit the flag</h3>

                    <div className="mission-body">
                      {challenge.isSolved ? (
                        <p className="mission-result is-success">
                          Mission complete. No further submission is required.
                        </p>
                      ) : (
                        <form onSubmit={handleSubmit} className="mission-form">
                          <div className="mission-field">
                            <label htmlFor="flag">Flag</label>
                            <input
                              id="flag"
                              value={flag}
                              onChange={e => setFlag(e.target.value)}
                              placeholder="Enter the recovered flag"
                              maxLength={256}
                              required
                            />
                          </div>

                          <button
                            className="mission-submit"
                            disabled={submitting}
                          >
                            {submitting ? 'Verifying…' : 'Submit flag'}
                          </button>
                        </form>
                      )}

                      {result && (
                        <p className={`mission-result ${resultTone}`}>
                          {result.message}
                          {result.correct &&
                            !result.alreadySolved &&
                            typeof result.pointsAwarded === 'number' &&
                            ` +${result.pointsAwarded} points.`}
                        </p>
                      )}
                    </div>
                  </section>

                  <section
                    className="mission-section"
                    aria-labelledby="hints"
                  >
                    <h3 id="hints">Hints</h3>

                    <div className="mission-body">
                      <p className="mission-note">
                        {hintMeta && hintMeta.pointsPerHint > 0 ? (
                          <>
                            Each hint costs {hintMeta.pointsPerHint} points
                            (10% of this mission). Unlock them one at a time.
                            {hintMeta.hintsUnlocked > 0 &&
                              ` Solving now awards ${hintMeta.pointsIfSolved} of ${hintMeta.basePoints}.`}
                          </>
                        ) : (
                          'Hints carry no score penalty. Unlock them one at a time.'
                        )}
                      </p>

                      {hintError && (
                        <p className="mission-result is-error">{hintError}</p>
                      )}

                      {hints.length === 0 && (
                        <p className="mission-note">
                          No hints have been released for this mission.
                        </p>
                      )}

                      {hints.length > 0 && (
                        <ol className="hint-list">
                          {hints.map(hint => (
                            <li
                              key={hint.id}
                              className={`hint-row${
                                hint.isUnlocked ? ' is-revealed' : ''
                              }`}
                            >
                              <span className="hint-index">
                                {String(hint.orderNumber).padStart(2, '0')}
                              </span>

                              <div className="hint-body">
                                {hint.isUnlocked && <p>{hint.content}</p>}

                                {!hint.isUnlocked && hint.isNext && (
                                  <button
                                    className="hint-unlock"
                                    onClick={() => handleUnlockHint(hint.id)}
                                    disabled={unlockingHintId === hint.id}
                                  >
                                    {unlockingHintId === hint.id
                                      ? 'Unlocking…'
                                      : hintCost > 0
                                        ? `Unlock hint ${hint.orderNumber} (−${hintCost} pts)`
                                        : `Unlock hint ${hint.orderNumber}`}
                                  </button>
                                )}

                                {!hint.isUnlocked && !hint.isNext && (
                                  <p className="hint-wait">
                                    <LockKeyhole size={12} /> Unlock the earlier
                                    hint first.
                                  </p>
                                )}
                              </div>

                              <span className="hint-state">
                                {hint.isUnlocked ? 'Revealed' : 'Sealed'}
                              </span>
                            </li>
                          ))}
                        </ol>
                      )}
                    </div>
                  </section>

                  <p className="mission-footnote">
                    Flag submissions are rate limited and every attempt is
                    recorded against your participant record.
                  </p>
                </div>
              </div>
            </div>

          </>
        )}
      </section>
    </main>
  )
}

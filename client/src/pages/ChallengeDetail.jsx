import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, Download, FileText, LockKeyhole } from 'lucide-react'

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
    panel: 'forgotten-panel',
    layer: 'forgotten-bg',
    image: forgottenBg,
    title: 'The Forgotten Document'
  },
  'challenge-2': {
    page: 'gateway-page',
    panel: 'gateway-panel',
    layer: 'gateway-bg',
    image: gatewayBg,
    title: 'The Hidden Gateway'
  },
  'challenge-3': {
    page: 'directory-page',
    panel: 'directory-panel',
    layer: 'directory-bg',
    image: directoryBg,
    title: 'The Forgotten Directory'
  },
  'challenge-4': {
    page: 'administrator-page',
    panel: 'administrator-panel',
    layer: 'administrator-bg',
    image: administratorBg,
    title: 'The Administrator'
  },
  'challenge-5': {
    page: 'transmission-page',
    panel: 'transmission-panel',
    layer: 'transmission-bg',
    image: transmissionBg,
    title: 'The Encrypted Transmission'
  },
  'challenge-6': {
    page: 'records-page',
    panel: 'records-panel',
    layer: 'records-bg',
    image: recordsBg,
    title: 'The Missing Records'
  },
  'challenge-7': {
    page: 'final-page',
    panel: 'final-panel',
    layer: 'final-bg',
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

  return (
    <main className={`page${backdrop ? ` ${backdrop.page}` : ''}`}>
      {backdrop && (
        <div
          className={backdrop.layer}
          aria-hidden="true"
          style={{ backgroundImage: `url("${backdrop.image}")` }}
        />
      )}

      <Navbar />

      <section
        className={`challenge-panel${backdrop ? ` ${backdrop.panel}` : ''}`}
      >
        <Link className="back-link" to={missionsPath}>
          <ArrowLeft size={14} /> All missions
        </Link>

        {loading && <p className="page-message">Decrypting mission file…</p>}

        {!loading && error && (
          <>
            <p className="form-error">{error}</p>
            <Link className="secondary" to={missionsPath}>
              Return to missions
            </Link>
          </>
        )}

        {!loading && !error && challenge && (
          <>
            <p className="eyebrow">
              {challenge.category} // {challenge.difficulty} //{' '}
              {challenge.pointsAwarded ??
                challenge.pointsIfSolved ??
                challenge.points}{' '}
              pts
            </p>

            <h2>{challenge.title}</h2>

            <p className="event-status">
              Participation: individual //{' '}
              {challenge.isSolved ? 'Status: solved' : 'Status: active'}
            </p>

            <div className="file-block">
              <p className="eyebrow">Briefing</p>

              {challenge.description
                .split('\n')
                .filter(line => line.trim())
                .map((line, index) => (
                  <p key={index}>{line}</p>
                ))}

              {challenge.files?.length > 0 && (
                <div className="evidence-list">
                  {challenge.files.map(file => (
                    <a
                      key={file.name}
                      className="secondary evidence-link"
                      href={`/api${challengeApiPath}/files/${encodeURIComponent(file.name)}`}
                    >
                      <Download size={14} /> {file.name}
                    </a>
                  ))}
                </div>
              )}
            </div>

            <div className="file-block">
              <p className="eyebrow">Flag submission</p>

              {challenge.isSolved ? (
                <p className="form-success">
                  Mission complete. No further submission is required.
                </p>
              ) : (
                <form onSubmit={handleSubmit} className="auth-form">
                  <label htmlFor="flag">Flag</label>

                  <input
                    id="flag"
                    value={flag}
                    onChange={e => setFlag(e.target.value)}
                    placeholder="Enter the recovered flag"
                    maxLength={256}
                    required
                  />

                  <button className="primary" disabled={submitting}>
                    <span className="prompt">&gt;</span>
                    {submitting ? 'Verifying…' : 'Submit flag'}
                  </button>
                </form>
              )}

              {result && (
                <p
                  className={
                    result.correct && !result.alreadySolved
                      ? 'form-success'
                      : result.alreadySolved
                        ? 'form-note'
                        : 'form-error'
                  }
                >
                  {result.message}
                  {result.correct &&
                    !result.alreadySolved &&
                    typeof result.pointsAwarded === 'number' &&
                    ` +${result.pointsAwarded} points.`}
                </p>
              )}
            </div>

            <div className="file-block">
              <p className="eyebrow">Progressive hints</p>

              <p className="description">
                {hintMeta && hintMeta.pointsPerHint > 0 ? (
                  <>
                    Each hint costs {hintMeta.pointsPerHint} points (10% of this
                    mission). Unlock them one at a time.
                    {hintMeta.hintsUnlocked > 0 &&
                      ` Solving now awards ${hintMeta.pointsIfSolved} of ${hintMeta.basePoints}.`}
                  </>
                ) : (
                  'Hints carry no score penalty. Unlock them one at a time.'
                )}
              </p>

              {hintError && <p className="form-error">{hintError}</p>}

              {hints.length === 0 && (
                <p className="description">
                  No hints have been released for this mission.
                </p>
              )}

              <div className="hint-list">
                {hints.map(hint => (
                  <div
                    key={hint.id}
                    className={`hint-card ${
                      hint.isUnlocked ? 'hint-unlocked' : ''
                    }`}
                  >
                    <div className="hint-head">
                      <span>Hint {hint.orderNumber}</span>

                      <span
                        className={
                          hint.isUnlocked
                            ? 'hint-state revealed'
                            : 'hint-state'
                        }
                      >
                        {hint.isUnlocked ? 'Revealed' : 'Sealed'}
                      </span>
                    </div>

                    {hint.isUnlocked && <p>{hint.content}</p>}

                    {!hint.isUnlocked && hint.isNext && (
                      <button
                        className="secondary hint-button"
                        onClick={() => handleUnlockHint(hint.id)}
                        disabled={unlockingHintId === hint.id}
                      >
                        {unlockingHintId === hint.id
                          ? 'Unlocking…'
                          : hintMeta && hintMeta.pointsPerHint > 0
                            ? `Unlock hint ${hint.orderNumber} (−${hintMeta.pointsPerHint} pts)`
                            : `Unlock hint ${hint.orderNumber}`}
                      </button>
                    )}

                    {!hint.isUnlocked && !hint.isNext && (
                      <p className="description">
                        <LockKeyhole size={12} /> Unlock the earlier hint
                        first.
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </div>

            <p className="description challenge-note">
              <FileText size={13} /> Flag submissions are rate limited and
              every attempt is recorded against your participant record.
            </p>
          </>
        )}
      </section>
    </main>
  )
}

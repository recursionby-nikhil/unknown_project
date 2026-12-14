import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import Navbar from '../components/Navbar'

const interceptLines = [
  { key: 'carrier', value: 'locked' },
  { key: 'fragment', value: '07 of 12' },
  { key: 'origin', value: 'redacted', redacted: true },
  { key: 'recovered', value: '1 artifact' },
  { key: 'payload', value: 'unknown' }
]

const manualSteps = [
  {
    title: 'Create your personnel file',
    body: 'Register with your college email. Every solve, hint and point is recorded against you alone.'
  },
  {
    title: 'Open the mission archive',
    body: 'Missions unlock in sequence. Each one carries its own briefing, evidence files and hint trail.'
  },
  {
    title: 'Submit what you recover',
    body: 'Flags are verified on the server. Unlocking a hint spends points, and the compromise stays on your record.'
  }
]

export default function Home() {
  const [apiStatus, setApiStatus] = useState('CHECKING')

  useEffect(() => {
    fetch('/api/health')
      .then(res => {
        if (!res.ok) throw new Error('API unavailable')
        return res.json()
      })
      .then(() => setApiStatus('OPERATIONAL'))
      .catch(() => setApiStatus('OFFLINE'))
  }, [])

  return (
    <main className="page home-page">
      <Navbar />

      <section className="hero">
        <div className="hero-copy">
          <div className="hero-topline">
            <p className="path">case/2026/project-unknown</p>
            <p className="stamp">
              Classified
              <span>Level 04</span>
            </p>
          </div>

          <h1>
            Project
            <br />
            <span className="title-signal">Unknown</span>
          </h1>

          <p className="lede">
            The archive lost seven records overnight. One transmission arrived
            on a channel that should be dormant. Recover the rest, mission by
            mission.
          </p>

          <div className="actions">
            <Link to="/register" className="primary">
              <span className="prompt">&gt;</span> Open access portal
            </Link>
            <span className="hint-line">Sign-up open / individuals only</span>
          </div>

          <dl className="hero-stats">
            <div>
              <dt>Clearance</dt>
              <dd>Level 04</dd>
            </div>
            <div>
              <dt>Participation</dt>
              <dd>Individual</dd>
            </div>
            <div>
              <dt>Uplink</dt>
              <dd data-state={apiStatus}>{apiStatus}</dd>
            </div>
          </dl>
        </div>

        <aside className="intercept" aria-label="Intercepted transmission">
          <div className="intercept-head">
            <span>Intercept_04</span>
            <span className="rec">Rec</span>
          </div>

          <ol className="intercept-log">
            {interceptLines.map((line, index) => (
              <li
                key={line.key}
                style={{ animationDelay: `${0.12 + index * 0.1}s` }}
              >
                <span className="key">{line.key}</span>
                <span className="dots" aria-hidden="true" />
                <span className={line.redacted ? 'val redacted' : 'val'}>
                  {line.value}
                </span>
              </li>
            ))}
          </ol>

          <p className="intercept-note">
            Transmission ends mid-sentence. No sender signature. No matching
            origin in the index.
          </p>

          <div className="intercept-foot">
            <span>Signal 0.03%</span>
            <span>Node 3301</span>
          </div>
        </aside>
      </section>

      <section className="manual" aria-labelledby="manual-title">
        <div className="manual-head">
          <p className="path">field-manual</p>
          <h2 id="manual-title">How an investigation runs</h2>
        </div>

        <ol className="manual-list">
          {manualSteps.map((step, index) => (
            <li key={step.title}>
              <span className="manual-index">
                {String(index + 1).padStart(2, '0')}
              </span>
              <div>
                <h3>{step.title}</h3>
                <p>{step.body}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <footer className="site-footer">
        <span>
          <span className="footer-mark">Project Unknown</span>© 2026
        </span>
        <p>A field exercise in observation, logic and investigation.</p>
        <span>Node 3301 / Build 2026.1</span>
      </footer>
    </main>
  )
}

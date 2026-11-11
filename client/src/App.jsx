import { useEffect, useState } from 'react'
import { Shield, ArrowUpRight, LockKeyhole, Terminal } from 'lucide-react'

export default function App() {
  const [apiStatus, setApiStatus] = useState('Checking...')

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
    <main className="page">
      <nav className="nav">
        <div className="brand">
          <Shield size={19} />
          <span>UNKNOWN<span className="muted">.PROJECT</span></span>
        </div>
        <div className="status">
          <span className="dot" />
          SYSTEM {apiStatus}
        </div>
      </nav>

      <section className="hero">
        <p className="eyebrow">BIT SINDRI // INVESTIGATION DIVISION</p>
        <p className="classification">CLASSIFIED // ACCESS RESTRICTED</p>

        <h1>PROJECT<br /><span>UNKNOWN</span></h1>

        <p className="description">
          Something happened. Records disappeared. An unidentified
          transmission was intercepted.
          <br />
          Your investigation begins here.
        </p>

        <div className="actions">
          <button className="primary" disabled>
            ACCESS PORTAL <ArrowUpRight size={17} />
          </button>
          <span className="coming">REGISTRATION NOT OPEN</span>
        </div>

        <div className="meta">
          <div><LockKeyhole size={15} /> SECURE ENVIRONMENT</div>
          <div><Terminal size={15} /> INVESTIGATION SYSTEM</div>
          <div>VERSION 0.1.0</div>
        </div>
      </section>

      <footer>
        <span>PROJECT UNKNOWN © 2026</span>
        <span>AN EXPERIMENT IN OBSERVATION, LOGIC & INVESTIGATION</span>
      </footer>
    </main>
  )
}

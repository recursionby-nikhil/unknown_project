import { useEffect, useState } from 'react'
import { Shield, ArrowUpRight, LockKeyhole, Terminal } from 'lucide-react'
import { Link } from 'react-router-dom'
import Navbar from '../components/Navbar'

export default function Home() {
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
      <Navbar />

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
          <Link to="/register" className="primary">
            ACCESS PORTAL <ArrowUpRight size={17} />
          </Link>
          <span className="coming">INVESTIGATION SYSTEM ONLINE</span>
        </div>

        <div className="meta">
          <div><LockKeyhole size={15} /> SECURE ENVIRONMENT</div>
          <div><Terminal size={15} /> INVESTIGATION SYSTEM</div>
          <div>SYSTEM {apiStatus}</div>
        </div>
      </section>

      <footer>
        <span>PROJECT UNKNOWN © 2026</span>
        <span>AN EXPERIMENT IN OBSERVATION, LOGIC & INVESTIGATION</span>
      </footer>
    </main>
  )
}

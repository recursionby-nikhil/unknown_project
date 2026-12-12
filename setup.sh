#!/usr/bin/env bash
set -e

echo "Creating PROJECT UNKNOWN..."

mkdir -p client/src/{components,pages,services}
mkdir -p server/src/{config,routes,controllers,middleware,services}
mkdir -p docs
mkdir -p .agents/skills/project-unknown-builder

# Root package
cat > package.json <<'EOF'
{
  "name": "project-unknown",
  "private": true,
  "version": "1.0.0",
  "workspaces": ["client", "server"],
  "scripts": {
    "dev": "concurrently \"npm run dev -w server\" \"npm run dev -w client\"",
    "dev:client": "npm run dev -w client",
    "dev:server": "npm run dev -w server"
  },
  "devDependencies": {
    "concurrently": "^9.2.1"
  }
}
EOF

# Frontend package
cat > client/package.json <<'EOF'
{
  "name": "client",
  "private": true,
  "version": "1.0.0",
  "type": "module",
  "scripts": {
    "dev": "vite"
  },
  "dependencies": {
    "@vitejs/plugin-react": "latest",
    "vite": "latest",
    "react": "latest",
    "react-dom": "latest",
    "axios": "latest",
    "react-router-dom": "latest",
    "lucide-react": "latest"
  },
  "devDependencies": {}
}
EOF

cat > client/index.html <<'EOF'
<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta name="theme-color" content="#10110f" />
    <title>PROJECT UNKNOWN</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.jsx"></script>
  </body>
</html>
EOF

cat > client/vite.config.js <<'EOF'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    host: '0.0.0.0',
    port: 5173,
    proxy: {
      '/api': 'http://localhost:4000'
    }
  }
})
EOF

cat > client/src/main.jsx <<'EOF'
import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import './style.css'

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
)
EOF

cat > client/src/App.jsx <<'EOF'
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
EOF

cat > client/src/style.css <<'EOF'
@import url('https://fonts.googleapis.com/css2?family=DM+Mono:wght@400;500&family=Space+Grotesk:wght@400;500;600;700&display=swap');

:root {
  font-family: 'Space Grotesk', sans-serif;
  color: #e8e7df;
  background: #10110f;
  font-synthesis: none;
}

* { box-sizing: border-box; }

body {
  margin: 0;
  min-width: 320px;
  min-height: 100vh;
}

.page {
  min-height: 100vh;
  padding: 0 7%;
  display: flex;
  flex-direction: column;
  background:
    radial-gradient(ellipse at 75% 45%, #252419 0%, transparent 42%),
    #10110f;
}

.nav {
  height: 82px;
  border-bottom: 1px solid #33342e;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.brand, .status, .meta, .classification, .eyebrow, footer {
  font-family: 'DM Mono', monospace;
}

.brand {
  display: flex;
  align-items: center;
  gap: 10px;
  letter-spacing: 1px;
  font-size: 13px;
}

.brand svg { color: #c6a45d; }
.muted { color: #85857b; }

.status {
  color: #a7a69b;
  font-size: 10px;
  letter-spacing: 1px;
}

.dot {
  display: inline-block;
  width: 7px;
  height: 7px;
  margin-right: 7px;
  border-radius: 50%;
  background: #b39b5d;
}

.hero {
  width: 100%;
  max-width: 850px;
  margin: auto;
  padding: 100px 0;
}

.eyebrow, .classification {
  font-size: 10px;
  letter-spacing: 2px;
  color: #a5a397;
}

.classification {
  display: inline-block;
  border: 1px solid #554c36;
  padding: 8px 12px;
  margin-top: 35px;
  color: #c3a66a;
}

h1 {
  font-size: clamp(58px, 11vw, 118px);
  line-height: .88;
  letter-spacing: -7px;
  margin: 34px 0;
  font-weight: 600;
}

h1 span { color: #c2a15e; }

.description {
  color: #a5a49a;
  font-size: 15px;
  line-height: 1.9;
  max-width: 510px;
}

.actions {
  display: flex;
  align-items: center;
  gap: 20px;
  margin-top: 36px;
  flex-wrap: wrap;
}

.primary {
  display: flex;
  align-items: center;
  gap: 18px;
  padding: 14px 20px;
  border: 0;
  background: #b59a5d;
  color: #171710;
  font-family: 'DM Mono', monospace;
  font-size: 11px;
  font-weight: 500;
}

.primary:disabled { opacity: .65; cursor: not-allowed; }

.coming {
  font-family: 'DM Mono', monospace;
  color: #77776e;
  font-size: 9px;
  letter-spacing: 1px;
}

.meta {
  display: flex;
  gap: 30px;
  flex-wrap: wrap;
  margin-top: 90px;
  color: #77776e;
  font-size: 9px;
  letter-spacing: .7px;
}

.meta div { display: flex; gap: 8px; align-items: center; }

footer {
  border-top: 1px solid #33342e;
  padding: 24px 0;
  display: flex;
  justify-content: space-between;
  gap: 15px;
  flex-wrap: wrap;
  font-size: 9px;
  color: #77776e;
  letter-spacing: .6px;
}

@media (max-width: 600px) {
  .page { padding: 0 6%; }
  h1 { letter-spacing: -4px; }
  .hero { padding: 75px 0; }
  .meta { margin-top: 65px; }
  footer { line-height: 1.8; }
}
EOF

# Backend package
cat > server/package.json <<'EOF'
{
  "name": "server",
  "private": true,
  "version": "1.0.0",
  "type": "module",
  "scripts": {
    "dev": "nodemon src/server.js"
  },
  "dependencies": {
    "cors": "latest",
    "dotenv": "latest",
    "express": "latest",
    "helmet": "latest"
  },
  "devDependencies": {
    "nodemon": "latest"
  }
}
EOF

cat > server/src/app.js <<'EOF'
import express from 'express'
import helmet from 'helmet'
import healthRoutes from './routes/health.routes.js'

const app = express()

app.use(helmet())
app.use(express.json({ limit: '1mb' }))

app.use('/api/health', healthRoutes)

export default app
EOF

cat > server/src/server.js <<'EOF'
import 'dotenv/config'
import app from './app.js'

const PORT = process.env.PORT || 4000

app.listen(PORT, '0.0.0.0', () => {
  console.log(`PROJECT UNKNOWN API running at http://localhost:${PORT}`)
})
EOF

cat > server/src/routes/health.routes.js <<'EOF'
import { Router } from 'express'

const router = Router()

router.get('/', (req, res) => {
  res.json({
    status: 'ok',
    project: 'PROJECT UNKNOWN',
    timestamp: new Date().toISOString()
  })
})

export default router
EOF

cat > .gitignore <<'EOF'
node_modules/
.env
dist/
coverage/
*.log
.DS_Store
EOF

cat > .env.example <<'EOF'
PORT=4000
DATABASE_URL="postgresql://postgres:password@localhost:5432/project_unknown?schema=public"
SESSION_SECRET="replace-with-a-long-random-secret"
FLAG_SECRET="replace-with-another-long-random-secret"
EOF

cat > AGENTS.md <<'EOF'
# PROJECT UNKNOWN — Engineering Rules

- Use the PERN stack: React, Express, Node.js and PostgreSQL.
- Use Prisma for database access and migrations.
- Keep the backend a modular monolith.
- Validate all API input on the server.
- Never trust client-supplied scores, roles, participant IDs or unlock state.
- Hash passwords using Argon2id or bcrypt.
- Use secure HTTP-only cookies for authentication.
- Keep flags hashed with a server-only HMAC secret.
- Isolate intentionally vulnerable challenge services from the main platform.
- Never scan or target real campus infrastructure.
- Attribute every submission and hint request to an individual user.
- Rank participants individually using immutable individual reward records.
- Prefer simple, testable code over unnecessary abstractions.
EOF

cat > .agents/skills/project-unknown-builder/SKILL.md <<'EOF'
---
name: project-unknown-builder
description: Engineering guide for building the PROJECT UNKNOWN campus mystery and CTF platform.
---

# PROJECT UNKNOWN Builder Skill

## Product rules
- The event is individual-only. Do not add teams, squads or shared progress.
- Every participant registers individually with name, email, roll number and study year.
- One participant has one active registration per event.
- Rank participants on a single individual leaderboard.
- Every solve, submission, hint unlock and reward belongs to one participant.

## Architecture
- React + Vite frontend.
- Node.js + Express backend.
- PostgreSQL + Prisma.
- Modular monolith for the platform.
- Separate, isolated challenge services for intentionally vulnerable missions.

## Security
- Hash passwords.
- Use HTTP-only secure cookies.
- Enforce authorization on the server.
- Never trust frontend scores or unlock state.
- Store flag HMAC hashes, not plaintext flags.
- Rate-limit submissions.
- Do not expose student email or roll number publicly.
- Never connect challenge containers to the production database.
- Never target real campus or third-party infrastructure.

## Engineering workflow
- Implement one working vertical slice at a time.
- Validate input with schemas.
- Keep controllers thin and business logic in services.
- Use Prisma migrations.
- Add tests for scoring, individual attribution, challenge dependencies and authorization.
- Update docs/BUILD_PLAN.md as milestones are completed.
EOF

cat > docs/BUILD_PLAN.md <<'EOF'
# PROJECT UNKNOWN Build Plan

- [x] Initial repository structure
- [x] React + Vite landing page
- [x] Express health endpoint
- [ ] PostgreSQL setup
- [ ] Prisma schema and initial migration
- [ ] Student registration and email verification
- [ ] Authentication and sessions
- [ ] Individual participation
- [ ] Challenge and flag engine
- [ ] Hints, scoring and unlocks
- [ ] Player dashboard
- [ ] Admin dashboard
- [ ] Seven original missions
- [ ] Testing and deployment
EOF

echo "Project files created."

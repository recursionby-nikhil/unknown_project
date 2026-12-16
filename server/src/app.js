
import eventRoutes from './routes/events.routes.js'
import express from 'express'
import helmet from 'helmet'
import cookieParser from 'cookie-parser'

import healthRoutes from './routes/health.routes.js'
import authRoutes from './routes/auth.routes.js'
import challengeRoutes from './routes/challenge.routes.js'

const app = express()

// Behind Caddy (or any reverse proxy) the real client address arrives in
// X-Forwarded-For. Without this every request looks like it came from the
// proxy, which would put all players in one rate-limit bucket.
app.set('trust proxy', 1)

app.use(helmet())
app.use(express.json({ limit: '1mb' }))
app.use(cookieParser())

app.use('/api/health', healthRoutes)
app.use('/api/auth', authRoutes)
app.use('/api/events', eventRoutes)
app.use('/api/events', challengeRoutes)

app.use((err, req, res, next) => {
  console.error(err)

  res.status(500).json({
    error: 'Internal server error'
  })
})

export default app

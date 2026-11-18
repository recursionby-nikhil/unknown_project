
import eventRoutes from './routes/events.routes.js'
import express from 'express'
import helmet from 'helmet'
import cookieParser from 'cookie-parser'

import healthRoutes from './routes/health.routes.js'
import authRoutes from './routes/auth.routes.js'
import teamRoutes from './routes/teams.routes.js'
import challengeRoutes from './routes/challenge.routes.js'

const app = express()

app.use(helmet())
app.use(express.json({ limit: '1mb' }))
app.use(cookieParser())

app.use('/api/health', healthRoutes)
app.use('/api/auth', authRoutes)
app.use('/api/events', eventRoutes)
app.use('/api/events', teamRoutes)
app.use('/api/events', challengeRoutes)

app.use((err, req, res, next) => {
  console.error(err)

  res.status(500).json({
    error: 'Internal server error'
  })
})

export default app

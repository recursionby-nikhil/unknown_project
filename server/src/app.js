import express from 'express'
import helmet from 'helmet'
import healthRoutes from './routes/health.routes.js'

const app = express()

app.use(helmet())
app.use(express.json({ limit: '1mb' }))

app.use('/api/health', healthRoutes)

export default app

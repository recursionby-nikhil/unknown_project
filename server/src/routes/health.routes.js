import { Router } from 'express'
import { prisma } from '../config/database.js'

const router = Router()

router.get('/', (req, res) => {
  res.json({
    status: 'ok',
    project: 'PROJECT UNKNOWN',
    timestamp: new Date().toISOString()
  })
})

router.get('/db', async (req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`

    res.json({
      status: 'connected',
      database: 'PostgreSQL',
      orm: 'Prisma 7'
    })
  } catch (error) {
    console.error('Database health check failed:', error)

    res.status(503).json({
      status: 'disconnected',
      message: 'Database connection failed'
    })
  }
})

export default router

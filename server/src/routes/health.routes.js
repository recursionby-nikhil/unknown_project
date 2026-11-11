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

import express from 'express'
import type { ErrorRequestHandler, RequestHandler } from 'express'
import helmet from 'helmet'
import cors from 'cors'
import cookieParser from 'cookie-parser'
import { rateLimit } from 'express-rate-limit'
import { ZodError } from 'zod'
import { requireAuth } from './middleware/auth.js'
import airRoutes from './routes/air.js'
import authRoutes from './routes/auth.js'
import accountRoutes from './routes/account.js'
import assistantRoutes from './routes/assistant.js'

export const app = express()
const notFound: RequestHandler = (_req, res) => {
  res.status(404).json({ error: 'This endpoint could not be found.' })
}
const errorHandler: ErrorRequestHandler = (error, _req, res, next) => {
  if (res.headersSent) return next(error)
  if (error instanceof ZodError) {
    return res.status(400).json({ error: 'Please check the information and try again.', details: error.issues })
  }
  if (error?.code === 'P2002') return res.status(409).json({ error: 'This record already exists.' })
  if (error?.statusCode === 502) return res.status(502).json({ error: error.message })
  console.error(error)
  return res.status(500).json({ error: 'Something went wrong. Please try again.' })
}
app.disable('x-powered-by')
app.use(helmet())
const allowedOrigins = (process.env.FRONTEND_URL || 'http://localhost:5173').split(',').map((origin) => origin.trim())
app.use(cors({
  origin(origin, callback) {
    if (!origin || allowedOrigins.includes(origin)) return callback(null, true)
    return callback(new Error('Origin is not allowed by CORS.'))
  },
  credentials: true,
}))
app.use(express.json({ limit: '20kb' }))
app.use(cookieParser())
app.use('/api', rateLimit({ windowMs: 15 * 60 * 1000, limit: 180, standardHeaders: 'draft-7', legacyHeaders: false }))
app.get('/api/health', (_req, res) => res.json({ status: 'ok' }))
app.use('/api/air', airRoutes)
app.use('/api/auth', authRoutes)
app.use('/api', requireAuth)
app.use('/api/account', accountRoutes)
app.use('/api/assistant', assistantRoutes)
app.use(notFound)
app.use(errorHandler)

export default app

import express from 'express'
import helmet from 'helmet'
import cors from 'cors'
import cookieParser from 'cookie-parser'
import { rateLimit } from 'express-rate-limit'
import { requireAuth } from './middleware/auth.js'
import { errorHandler, notFound } from './middleware/errors.js'
import airRoutes from './routes/air.js'
import authRoutes from './routes/auth.js'
import accountRoutes from './routes/account.js'
import assistantRoutes from './routes/assistant.js'

export const app = express()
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

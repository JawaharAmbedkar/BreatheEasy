import type { ErrorRequestHandler, RequestHandler } from 'express'
import { ZodError } from 'zod'

export const notFound: RequestHandler = (_req, res) => {
  res.status(404).json({ error: 'This endpoint could not be found.' })
}

export const errorHandler: ErrorRequestHandler = (error, _req, res, next) => {
  if (res.headersSent) return next(error)
  if (error instanceof ZodError) {
    return res.status(400).json({ error: 'Please check the information and try again.', details: error.issues })
  }
  if (error?.code === 'P2002') return res.status(409).json({ error: 'This record already exists.' })
  if (error?.statusCode === 502) return res.status(502).json({ error: error.message })
  console.error(error)
  return res.status(500).json({ error: 'Something went wrong. Please try again.' })
}

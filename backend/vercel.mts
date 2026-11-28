import type { Request, Response } from 'express'
import app from './runtime.bundle.mjs'

const expressHandler = app as (req: Request, res: Response) => unknown

export default function handler(req: Request, res: Response) {
  return expressHandler(req, res)
}

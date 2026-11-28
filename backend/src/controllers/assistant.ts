import type { NextFunction, Request, Response } from 'express'
import { getAssistantReply } from '../services/assistant.js'
import { assistantInput } from '../validators/assistant.js'

export async function chatController(req: Request, res: Response, next: NextFunction) {
  try {
    const input = assistantInput.parse(req.body)
    return res.json(await getAssistantReply(input))
  } catch (error) { return next(error) }
}

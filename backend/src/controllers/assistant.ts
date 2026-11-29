import type { Request, Response } from 'express'
import { getAssistantReply } from '../services/assistant.js'
import { assistantInput } from '../validators/assistant.js'
import type { ParsedAssistantInput } from '../validators/assistant.js'

export async function chatController(req: Request, res: Response) {
  const input: ParsedAssistantInput = assistantInput.parse(req.body)
  const reply = await getAssistantReply(input)
  return res.json(reply)
}

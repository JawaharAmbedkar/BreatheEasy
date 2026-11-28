import { Router } from 'express'
import { chatController } from '../controllers/assistant.js'
import { asyncHandler } from '../middleware/asyncHandler.js'

const router = Router()
router.post('/chat', asyncHandler(chatController))

export default router

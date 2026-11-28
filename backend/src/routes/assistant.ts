import { Router } from 'express'
import { chatController } from '../controllers/assistant.js'

const router = Router()
router.post('/chat', chatController)

export default router

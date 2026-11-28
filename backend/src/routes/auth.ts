import { Router } from 'express'
import { rateLimit } from 'express-rate-limit'
import { currentUserController, loginController, logoutController, registerController } from '../controllers/auth.js'
import { googleCallbackController, googleStartController } from '../controllers/googleAuth.js'
import { asyncHandler } from '../middleware/asyncHandler.js'
import { requireAuth } from '../middleware/auth.js'

const router = Router()
const credentialsLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 12,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
})

router.get('/google', googleStartController)
router.get('/google/callback', googleCallbackController)
router.post('/register', credentialsLimiter, asyncHandler(registerController))
router.post('/login', credentialsLimiter, asyncHandler(loginController))
router.post('/logout', logoutController)
router.get('/me', requireAuth, asyncHandler(currentUserController))

export default router

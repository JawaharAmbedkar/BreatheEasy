import { Router } from 'express'
import { currentAirController, searchPlacesController } from '../controllers/air.js'
import { asyncHandler } from '../middleware/asyncHandler.js'

const router = Router()
router.get('/search', asyncHandler(searchPlacesController))
router.get('/current', asyncHandler(currentAirController))

export default router

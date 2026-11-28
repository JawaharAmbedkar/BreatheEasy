import { Router } from 'express'
import { currentAirController, searchPlacesController } from '../controllers/air.js'

const router = Router()
router.get('/search', searchPlacesController)
router.get('/current', currentAirController)

export default router

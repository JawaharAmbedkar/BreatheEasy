import { Router } from 'express'
import { asyncHandler } from '../middleware/asyncHandler.js'
import {
  createFamilyController, deleteFamilyController, deleteFavoriteController, getChecklistController,
  listFamilyController, listFavoritesController, saveFavoriteController, updateChecklistController,
} from '../controllers/account.js'

const router = Router()
router.get('/favorites', asyncHandler(listFavoritesController))
router.post('/favorites', asyncHandler(saveFavoriteController))
router.delete('/favorites/:id', asyncHandler(deleteFavoriteController))
router.get('/family', asyncHandler(listFamilyController))
router.post('/family', asyncHandler(createFamilyController))
router.delete('/family/:id', asyncHandler(deleteFamilyController))
router.get('/checklist', asyncHandler(getChecklistController))
router.put('/checklist/:key', asyncHandler(updateChecklistController))

export default router

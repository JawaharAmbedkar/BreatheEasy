import { Router } from 'express'
import {
  createFamilyController, deleteFamilyController, deleteFavoriteController, getChecklistController,
  listFamilyController, listFavoritesController, saveFavoriteController, updateChecklistController,
} from '../controllers/account.js'

const router = Router()
router.get('/favorites', listFavoritesController)
router.post('/favorites', saveFavoriteController)
router.delete('/favorites/:id', deleteFavoriteController)
router.get('/family', listFamilyController)
router.post('/family', createFamilyController)
router.delete('/family/:id', deleteFamilyController)
router.get('/checklist', getChecklistController)
router.put('/checklist/:key', updateChecklistController)

export default router

import type { NextFunction, Request, Response } from 'express'
import { prisma } from '../lib/prisma.js'
import { idSchema } from '../validators/common.js'
import { checklistKey, checklistUpdate, familyInput, favoriteInput } from '../validators/account.js'

export async function listFavoritesController(req: Request, res: Response, next: NextFunction) {
  try {
    const favorites = await prisma.favoriteLocation.findMany({
      where: { userId: req.userId! }, orderBy: { createdAt: 'asc' }, take: 20,
      select: { id: true, name: true, country: true, latitude: true, longitude: true },
    })
    return res.json({ favorites })
  } catch (error) { return next(error) }
}

export async function saveFavoriteController(req: Request, res: Response, next: NextFunction) {
  try {
    const input = favoriteInput.parse(req.body)
    const favorite = await prisma.favoriteLocation.upsert({
      where: { userId_latitude_longitude: { userId: req.userId!, latitude: input.latitude, longitude: input.longitude } },
      create: { ...input, userId: req.userId! },
      update: { name: input.name, country: input.country },
      select: { id: true, name: true, country: true, latitude: true, longitude: true },
    })
    return res.status(201).json({ favorite })
  } catch (error) { return next(error) }
}

export async function deleteFavoriteController(req: Request, res: Response, next: NextFunction) {
  try {
    const id = idSchema.parse(req.params.id)
    const result = await prisma.favoriteLocation.deleteMany({ where: { id, userId: req.userId! } })
    return result.count ? res.status(204).end() : res.status(404).json({ error: 'Saved location not found.' })
  } catch (error) { return next(error) }
}

export async function listFamilyController(req: Request, res: Response, next: NextFunction) {
  try {
    const members = await prisma.familyMember.findMany({
      where: { userId: req.userId! }, orderBy: { createdAt: 'asc' }, take: 20,
      select: { id: true, name: true, ageBand: true, sensitivities: true, createdAt: true },
    })
    return res.json({ members })
  } catch (error) { return next(error) }
}

export async function createFamilyController(req: Request, res: Response, next: NextFunction) {
  try {
    const input = familyInput.parse(req.body)
    const count = await prisma.familyMember.count({ where: { userId: req.userId! } })
    if (count >= 20) return res.status(400).json({ error: 'You can save up to 20 family profiles.' })
    const member = await prisma.familyMember.create({
      data: { ...input, userId: req.userId! },
      select: { id: true, name: true, ageBand: true, sensitivities: true, createdAt: true },
    })
    return res.status(201).json({ member })
  } catch (error) { return next(error) }
}

export async function deleteFamilyController(req: Request, res: Response, next: NextFunction) {
  try {
    const id = idSchema.parse(req.params.id)
    const result = await prisma.familyMember.deleteMany({ where: { id, userId: req.userId! } })
    return result.count ? res.status(204).end() : res.status(404).json({ error: 'Family profile not found.' })
  } catch (error) { return next(error) }
}

export async function getChecklistController(req: Request, res: Response, next: NextFunction) {
  try {
    const items = await prisma.checklistItem.findMany({ where: { userId: req.userId! }, select: { itemKey: true, completed: true } })
    return res.json({ checklist: Object.fromEntries(items.map((item) => [item.itemKey, item.completed])) })
  } catch (error) { return next(error) }
}

export async function updateChecklistController(req: Request, res: Response, next: NextFunction) {
  try {
    const key = checklistKey.parse(req.params.key)
    const { completed } = checklistUpdate.parse(req.body)
    const item = await prisma.checklistItem.upsert({
      where: { userId_itemKey: { userId: req.userId!, itemKey: key } },
      create: { userId: req.userId!, itemKey: key, completed },
      update: { completed },
      select: { itemKey: true, completed: true },
    })
    return res.json({ item })
  } catch (error) { return next(error) }
}

import type { Request, Response } from 'express'
import { prisma } from '../lib/prisma.js'
import { idSchema } from '../validators/common.js'
import {
  checklistKey,
  checklistUpdate,
  familyInput,
  favoriteInput,
} from '../validators/account.js'
import type { ChecklistKey, ChecklistUpdate, FamilyInput, FavoriteInput } from '../validators/account.js'

const userId = (req: Request) => req.userId!

export async function listFavoritesController(req: Request, res: Response) {
  const favorites = await prisma.favoriteLocation.findMany({
    where: { userId: userId(req) },
    orderBy: { createdAt: 'asc' },
    take: 20,
    select: { id: true, name: true, country: true, latitude: true, longitude: true },
  })
  return res.json({ favorites })
}

export async function saveFavoriteController(req: Request, res: Response) {
  const input: FavoriteInput = favoriteInput.parse(req.body)
  const favorite = await prisma.favoriteLocation.upsert({
    where: {
      userId_latitude_longitude: {
        userId: userId(req),
        latitude: input.latitude,
        longitude: input.longitude,
      },
    },
    create: { ...input, userId: userId(req) },
    update: { name: input.name, country: input.country },
    select: { id: true, name: true, country: true, latitude: true, longitude: true },
  })
  return res.status(201).json({ favorite })
}

export async function deleteFavoriteController(req: Request, res: Response) {
  const id = idSchema.parse(req.params.id)
  const result = await prisma.favoriteLocation.deleteMany({
    where: { id, userId: userId(req) },
  })
  return result.count
    ? res.status(204).end()
    : res.status(404).json({ error: 'Saved location not found.' })
}

export async function listFamilyController(req: Request, res: Response) {
  const members = await prisma.familyMember.findMany({
    where: { userId: userId(req) },
    orderBy: { createdAt: 'asc' },
    take: 20,
    select: { id: true, name: true, ageBand: true, sensitivities: true, createdAt: true },
  })
  return res.json({ members })
}

export async function createFamilyController(req: Request, res: Response) {
  const input: FamilyInput = familyInput.parse(req.body)
  const ownerId = userId(req)
  const count = await prisma.familyMember.count({ where: { userId: ownerId } })
  if (count >= 20) {
    return res.status(400).json({ error: 'You can save up to 20 family profiles.' })
  }

  const member = await prisma.familyMember.create({
    data: { ...input, userId: ownerId },
    select: { id: true, name: true, ageBand: true, sensitivities: true, createdAt: true },
  })
  return res.status(201).json({ member })
}

export async function deleteFamilyController(req: Request, res: Response) {
  const id = idSchema.parse(req.params.id)
  const result = await prisma.familyMember.deleteMany({
    where: { id, userId: userId(req) },
  })
  return result.count
    ? res.status(204).end()
    : res.status(404).json({ error: 'Family profile not found.' })
}

export async function getChecklistController(req: Request, res: Response) {
  const items = await prisma.checklistItem.findMany({
    where: { userId: userId(req) },
    select: { itemKey: true, completed: true },
  })
  const checklist = Object.fromEntries(items.map(({ itemKey, completed }) => [itemKey, completed]))
  return res.json({ checklist })
}

export async function updateChecklistController(req: Request, res: Response) {
  const key: ChecklistKey = checklistKey.parse(req.params.key)
  const { completed }: ChecklistUpdate = checklistUpdate.parse(req.body)
  const ownerId = userId(req)
  const item = await prisma.checklistItem.upsert({
    where: { userId_itemKey: { userId: ownerId, itemKey: key } },
    create: { userId: ownerId, itemKey: key, completed },
    update: { completed },
    select: { itemKey: true, completed: true },
  })
  return res.json({ item })
}

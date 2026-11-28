import type { NextFunction, Request, Response } from 'express'
import { getAirQuality, searchPlaces } from '../services/airQuality.js'
import { airCoordinates, airSearchQuery } from '../validators/air.js'

export async function searchPlacesController(req: Request, res: Response, next: NextFunction) {
  try {
    const { q } = airSearchQuery.parse(req.query)
    return res.json({ places: await searchPlaces(q) })
  } catch (error) { return next(error) }
}

export async function currentAirController(req: Request, res: Response, next: NextFunction) {
  try {
    const coords = airCoordinates.parse(req.query)
    return res.json({ air: await getAirQuality(coords.latitude, coords.longitude) })
  } catch (error) { return next(error) }
}

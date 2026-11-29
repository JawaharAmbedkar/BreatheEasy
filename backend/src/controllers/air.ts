import type { Request, Response } from 'express'
import { getAirQuality, searchPlaces } from '../services/airQuality.js'
import { airCoordinates, airSearchQuery } from '../validators/air.js'
import type { AirCoordinates, AirSearchQuery } from '../validators/air.js'

export async function searchPlacesController(req: Request, res: Response) {
  const { q }: AirSearchQuery = airSearchQuery.parse(req.query)
  const places = await searchPlaces(q)
  return res.json({ places })
}

export async function currentAirController(req: Request, res: Response) {
  const coords: AirCoordinates = airCoordinates.parse(req.query)
  const air = await getAirQuality(coords.latitude, coords.longitude)
  return res.json({ air })
}

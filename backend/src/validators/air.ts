import { z } from 'zod'

export const airSearchQuery = z.object({ q: z.string().trim().min(2).max(80) })
export const airCoordinates = z.object({
  latitude: z.coerce.number().min(-90).max(90),
  longitude: z.coerce.number().min(-180).max(180),
})

export type AirSearchQuery = z.output<typeof airSearchQuery>
export type AirCoordinates = z.output<typeof airCoordinates>

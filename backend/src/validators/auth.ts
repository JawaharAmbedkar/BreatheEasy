import { z } from 'zod'

export const credentials = z.object({
  email: z.string().trim().email().max(254).transform((email) => email.toLowerCase()),
  password: z.string().min(8).max(72),
})

export const registration = credentials.extend({ name: z.string().trim().min(2).max(80) })

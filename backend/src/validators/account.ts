import { z } from 'zod'

export const familyInput = z.object({
  name: z.string().trim().min(1).max(60),
  ageBand: z.enum(['under-5', '5-12', '13-17', '18-64', '65+']),
  sensitivities: z.array(z.enum(['asthma', 'heart', 'pregnancy', 'allergies', 'other'])).max(5),
})

export const favoriteInput = z.object({
  name: z.string().trim().min(1).max(100),
  country: z.string().trim().min(1).max(80),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
})

export const checklistKey = z.enum([
  'bedroom-windows', 'bedroom-wash', 'kitchen-exhaust', 'kitchen-clean', 'living-dust', 'living-shoes',
  'child-bedroom-soft-toys', 'child-outdoor-mask',
])

export const checklistUpdate = z.object({ completed: z.boolean() })

export type FamilyInput = z.output<typeof familyInput>
export type FavoriteInput = z.output<typeof favoriteInput>
export type ChecklistKey = z.infer<typeof checklistKey>
export type ChecklistUpdate = z.output<typeof checklistUpdate>

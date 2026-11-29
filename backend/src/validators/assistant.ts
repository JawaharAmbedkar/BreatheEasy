import { z } from 'zod'

export const assistantInput = z.object({
  message: z.string().trim().min(1).max(1500),
  language: z.enum(['en', 'hi', 'pa']).default('en'),
  context: z.string().max(500).optional(),
})

export type AssistantInput = z.input<typeof assistantInput>
export type ParsedAssistantInput = z.output<typeof assistantInput>

import test from 'node:test'
import assert from 'node:assert/strict'
import { getAssistantReply } from '../src/services/assistant.js'

test('assistant uses the configured default Gemini model and parses its text reply', async () => {
  const originalFetch = globalThis.fetch
  const originalApiKey = process.env.GEMINI_API_KEY
  const originalModel = process.env.GEMINI_MODEL
  let requestedUrl = ''
  try {
    process.env.GEMINI_API_KEY = 'test-key'
    delete process.env.GEMINI_MODEL
    globalThis.fetch = async (input) => {
      requestedUrl = String(input)
      return Response.json({ candidates: [{ content: { parts: [{ text: 'Keep windows closed during a high-pollution period.' }] } }] })
    }

    const result = await getAssistantReply({ message: 'What should I do?' })
    assert.match(requestedUrl, /models\/gemini-3\.5-flash-lite:generateContent$/)
    assert.equal(result.reply, 'Keep windows closed during a high-pollution period.')
    assert.equal(result.demo, false)
  } finally {
    globalThis.fetch = originalFetch
    if (originalApiKey === undefined) delete process.env.GEMINI_API_KEY
    else process.env.GEMINI_API_KEY = originalApiKey
    if (originalModel === undefined) delete process.env.GEMINI_MODEL
    else process.env.GEMINI_MODEL = originalModel
  }
})

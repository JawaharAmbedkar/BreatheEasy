import test from 'node:test'
import assert from 'node:assert/strict'
import { getAssistantReply } from '../src/services/assistant.js'

test('assistant uses the configured default Gemini model and parses its text reply', async () => {
  const originalFetch = globalThis.fetch
  const originalApiKey = process.env.GEMINI_API_KEY
  const originalModel = process.env.GEMINI_MODEL
  let requestedUrl = ''
  let requestedInit: RequestInit | undefined
  try {
    process.env.GEMINI_API_KEY = 'test-key'
    delete process.env.GEMINI_MODEL
    globalThis.fetch = async (input, init) => {
      requestedUrl = String(input)
      requestedInit = init
      return Response.json({ candidates: [{ content: { parts: [{ text: 'Keep windows closed during a high-pollution period.' }] } }] })
    }

    const result = await getAssistantReply({ message: 'What should I do?' })
    assert.match(requestedUrl, /models\/gemini-3\.5-flash-lite:generateContent$/)
    assert.equal(result.reply, 'Keep windows closed during a high-pollution period.')
    assert.equal(result.demo, false)
    assert.equal(new Headers(requestedInit?.headers).get('x-goog-api-key'), 'test-key')
    const requestBody = JSON.parse(String(requestedInit?.body))
    assert.match(requestBody.systemInstruction.parts[0].text, /Never invent or estimate live AQI/)
    assert.match(requestBody.contents[0].parts[0].text, /Question: What should I do\?/)
    assert.equal(requestBody.generationConfig.temperature, 0.3)
    assert.equal(requestBody.generationConfig.maxOutputTokens, 600)
  } finally {
    globalThis.fetch = originalFetch
    if (originalApiKey === undefined) delete process.env.GEMINI_API_KEY
    else process.env.GEMINI_API_KEY = originalApiKey
    if (originalModel === undefined) delete process.env.GEMINI_MODEL
    else process.env.GEMINI_MODEL = originalModel
  }
})

test('assistant returns localized general guidance without calling Gemini when no key is configured', async () => {
  const originalFetch = globalThis.fetch
  const originalApiKey = process.env.GEMINI_API_KEY
  let fetchCalled = false
  try {
    delete process.env.GEMINI_API_KEY
    globalThis.fetch = async () => { fetchCalled = true; throw new Error('unexpected network request') }
    const hindi = await getAssistantReply({ message: 'क्या करूं?', language: 'hi' })
    const punjabi = await getAssistantReply({ message: 'ਕੀ ਕਰਾਂ?', language: 'pa' })
    assert.equal(hindi.demo, true)
    assert.equal(punjabi.demo, true)
    assert.ok(hindi.reply.length > 0)
    assert.ok(punjabi.reply.length > 0)
    assert.equal(fetchCalled, false)
  } finally {
    globalThis.fetch = originalFetch
    if (originalApiKey === undefined) delete process.env.GEMINI_API_KEY
    else process.env.GEMINI_API_KEY = originalApiKey
  }
})

test('assistant maps provider failures to safe actionable errors', async () => {
  const originalFetch = globalThis.fetch
  const originalApiKey = process.env.GEMINI_API_KEY
  const originalConsoleError = console.error
  try {
    process.env.GEMINI_API_KEY = 'test-key'
    console.error = () => undefined
    const cases = [
      [429, 'Assistant quota reached. Please try again later.'],
      [404, 'The assistant model is unavailable. Check GEMINI_MODEL in the backend configuration.'],
      [403, 'The assistant configuration is invalid. Check the Gemini API key and model in the backend configuration.'],
      [503, 'The assistant is temporarily unavailable. Please try again later.'],
    ] as const

    for (const [status, message] of cases) {
      globalThis.fetch = async () => Response.json({ error: { status: 'PROVIDER_ERROR' } }, { status })
      await assert.rejects(getAssistantReply({ message: 'Question' }), (error: unknown) => (
        error instanceof Error
        && error.message === message
        && 'statusCode' in error
        && error.statusCode === 502
      ))
    }
  } finally {
    globalThis.fetch = originalFetch
    console.error = originalConsoleError
    if (originalApiKey === undefined) delete process.env.GEMINI_API_KEY
    else process.env.GEMINI_API_KEY = originalApiKey
  }
})

test('assistant rejects a successful provider response with no reply text', async () => {
  const originalFetch = globalThis.fetch
  const originalApiKey = process.env.GEMINI_API_KEY
  try {
    process.env.GEMINI_API_KEY = 'test-key'
    globalThis.fetch = async () => Response.json({ candidates: [{ content: { parts: [] } }] })
    await assert.rejects(getAssistantReply({ message: 'Question' }), (error: unknown) => (
      error instanceof Error
      && error.message === 'The assistant could not prepare a reply. Please try again.'
      && 'statusCode' in error
      && error.statusCode === 502
    ))
  } finally {
    globalThis.fetch = originalFetch
    if (originalApiKey === undefined) delete process.env.GEMINI_API_KEY
    else process.env.GEMINI_API_KEY = originalApiKey
  }
})

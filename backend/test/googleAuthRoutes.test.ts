import test from 'node:test'
import assert from 'node:assert/strict'
import type { TestContext } from 'node:test'
import { app } from '../src/application.mjs'

const environmentKeys = [
  'GOOGLE_CLIENT_ID',
  'GOOGLE_CLIENT_SECRET',
  'GOOGLE_CALLBACK_URL',
  'FRONTEND_URL',
  'COOKIE_SECURE',
  'COOKIE_SAME_SITE',
] as const

function saveEnvironment() {
  const original = new Map(environmentKeys.map((key) => [key, process.env[key]]))
  return () => {
    for (const key of environmentKeys) {
      const value = original.get(key)
      if (value === undefined) delete process.env[key]
      else process.env[key] = value
    }
  }
}

async function startServer(t: TestContext) {
  const server = app.listen(0)
  t.after(() => new Promise<void>((resolve, reject) => {
    server.close((error) => error ? reject(error) : resolve())
  }))
  const address = server.address()
  if (!address || typeof address === 'string') throw new Error('Test server did not start.')
  return `http://127.0.0.1:${address.port}`
}

test('Google start redirects to a clear configuration error when credentials are absent', async (t) => {
  const restoreEnvironment = saveEnvironment()
  t.after(restoreEnvironment)
  delete process.env.GOOGLE_CLIENT_ID
  delete process.env.GOOGLE_CLIENT_SECRET
  process.env.FRONTEND_URL = 'https://breathe.example'
  const base = await startServer(t)

  const response = await fetch(`${base}/api/auth/google`, { redirect: 'manual' })
  assert.equal(response.status, 302)
  const location = new URL(response.headers.get('location')!)
  assert.equal(location.origin, 'https://breathe.example')
  assert.equal(location.searchParams.get('google_error'), 'google_not_configured')
})

test('Google start creates PKCE state cookies and redirects to Google', async (t) => {
  const restoreEnvironment = saveEnvironment()
  t.after(restoreEnvironment)
  process.env.GOOGLE_CLIENT_ID = 'test-client-id'
  process.env.GOOGLE_CLIENT_SECRET = 'test-client-secret'
  process.env.GOOGLE_CALLBACK_URL = 'https://breathe.example/api/auth/google/callback'
  process.env.FRONTEND_URL = 'https://breathe.example'
  process.env.COOKIE_SECURE = 'true'
  process.env.COOKIE_SAME_SITE = 'lax'
  const base = await startServer(t)

  const response = await fetch(`${base}/api/auth/google`, { redirect: 'manual' })
  assert.equal(response.status, 302)
  const location = new URL(response.headers.get('location')!)
  assert.equal(location.origin, 'https://accounts.google.com')
  assert.equal(location.searchParams.get('client_id'), 'test-client-id')
  assert.equal(location.searchParams.get('redirect_uri'), 'https://breathe.example/api/auth/google/callback')
  assert.equal(location.searchParams.get('code_challenge_method'), 'S256')
  assert.ok(location.searchParams.get('state'))
  const cookies = response.headers.getSetCookie().join('; ')
  assert.match(cookies, /breathe_google_state=/)
  assert.match(cookies, /breathe_google_verifier=/)
  assert.match(cookies, /HttpOnly/i)
  assert.match(cookies, /Secure/i)
})

test('Google callback reports cancellation and invalid state without contacting Google', async (t) => {
  const restoreEnvironment = saveEnvironment()
  t.after(restoreEnvironment)
  process.env.GOOGLE_CLIENT_ID = 'test-client-id'
  process.env.GOOGLE_CLIENT_SECRET = 'test-client-secret'
  process.env.GOOGLE_CALLBACK_URL = 'https://breathe.example/api/auth/google/callback'
  process.env.FRONTEND_URL = 'https://breathe.example'
  const base = await startServer(t)

  const cancelled = await fetch(`${base}/api/auth/google/callback?error=access_denied`, { redirect: 'manual' })
  assert.equal(new URL(cancelled.headers.get('location')!).searchParams.get('google_error'), 'google_cancelled')

  const invalidState = await fetch(`${base}/api/auth/google/callback?code=auth-code&state=state`, { redirect: 'manual' })
  assert.equal(new URL(invalidState.headers.get('location')!).searchParams.get('google_error'), 'google_invalid_state')
})

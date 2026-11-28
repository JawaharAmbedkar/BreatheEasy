import test from 'node:test'
import assert from 'node:assert/strict'
import { app } from '../src/application.mjs'

test('health endpoint is public and protected account endpoints require a session', async () => {
  const server = app.listen(0)
  try {
    const address = server.address()
    if (!address || typeof address === 'string') throw new Error('Test server did not start.')
    const base = `http://127.0.0.1:${address.port}`
    const health = await fetch(`${base}/api/health`)
    assert.equal(health.status, 200)
    assert.deepEqual(await health.json(), { status: 'ok' })
    const privateResponse = await fetch(`${base}/api/account/family`)
    assert.equal(privateResponse.status, 401)

    const invalidSearch = await fetch(`${base}/api/air/search?q=x`)
    assert.equal(invalidSearch.status, 400)
    const errorBody = await invalidSearch.json() as { error: string; details: unknown[] }
    assert.equal(errorBody.error, 'Please check the information and try again.')
    assert.ok(Array.isArray(errorBody.details))
  } finally {
    await new Promise<void>((resolve, reject) => server.close((error) => error ? reject(error) : resolve()))
  }
})

test('Google OAuth is not blocked by the password credentials rate limit', async () => {
  const server = app.listen(0)
  try {
    const address = server.address()
    if (!address || typeof address === 'string') throw new Error('Test server did not start.')
    const base = `http://127.0.0.1:${address.port}`

    for (let attempt = 0; attempt < 15; attempt += 1) {
      const response = await fetch(`${base}/api/auth/google`, { redirect: 'manual' })
      assert.equal(response.status, 302)
    }

    for (let attempt = 0; attempt < 12; attempt += 1) {
      const response = await fetch(`${base}/api/auth/login`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: '{}',
      })
      assert.equal(response.status, 400)
    }
    const limitedLogin = await fetch(`${base}/api/auth/login`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: '{}',
    })
    assert.equal(limitedLogin.status, 429)
  } finally {
    await new Promise<void>((resolve, reject) => server.close((error) => error ? reject(error) : resolve()))
  }
})

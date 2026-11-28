import test from 'node:test'
import assert from 'node:assert/strict'
import { createApiClient } from '../../frontend/src/api.ts'

type RecordedRequest = { url: string; init?: RequestInit }

function clientWithResponse(response: Response) {
  const requests: RecordedRequest[] = []
  const fetcher = (async (input: RequestInfo | URL, init?: RequestInit) => {
    requests.push({ url: String(input), init })
    return response
  }) as typeof fetch

  return { api: createApiClient(fetcher, 'https://api.example.test/'), requests }
}

test('API client trims its base URL and includes cookies on session reads', async () => {
  const { api, requests } = clientWithResponse(Response.json({
    user: { id: 'u-1', name: 'Sam', email: 'sam@example.test' },
  }))

  assert.equal(api.googleSignInUrl, 'https://api.example.test/api/auth/google')
  assert.deepEqual(await api.me(), { id: 'u-1', name: 'Sam', email: 'sam@example.test' })
  assert.equal(requests[0].url, 'https://api.example.test/api/auth/me')
  assert.equal(requests[0].init?.credentials, 'include')
})

test('API client serializes login input as JSON', async () => {
  const { api, requests } = clientWithResponse(Response.json({
    user: { id: 'u-2', name: 'Jo', email: 'jo@example.test' },
  }))

  await api.login('jo@example.test', 'password123')

  assert.equal(requests[0].init?.method, 'POST')
  assert.equal(new Headers(requests[0].init?.headers).get('content-type'), 'application/json')
  assert.deepEqual(JSON.parse(String(requests[0].init?.body)), {
    email: 'jo@example.test',
    password: 'password123',
  })
})

test('API client URL-encodes place searches and resource identifiers', async () => {
  const { api, requests } = clientWithResponse(Response.json({ places: [] }))
  await api.searchPlaces('New Delhi & NCR')
  assert.equal(requests[0].url, 'https://api.example.test/api/air/search?q=New%20Delhi%20%26%20NCR')

  const deleteClient = clientWithResponse(new Response(null, { status: 204 }))
  await deleteClient.api.removeFavorite('id/with spaces')
  assert.equal(deleteClient.requests[0].url, 'https://api.example.test/api/account/favorites/id%2Fwith%20spaces')
})

test('API client accepts 204 responses without trying to parse JSON', async () => {
  const { api } = clientWithResponse(new Response(null, { status: 204 }))
  assert.equal(await api.logout(), undefined)
})

test('API client preserves server errors and attaches the HTTP status', async () => {
  const { api } = clientWithResponse(Response.json({ error: 'Please sign in.' }, { status: 401 }))

  await assert.rejects(api.me(), (error: unknown) => (
    error instanceof Error
    && error.message === 'Please sign in.'
    && 'status' in error
    && error.status === 401
  ))
})

test('API client uses a safe message when an error response is not JSON', async () => {
  const { api } = clientWithResponse(new Response('<html>gateway error</html>', {
    status: 502,
    headers: { 'content-type': 'text/html' },
  }))

  await assert.rejects(api.me(), (error: unknown) => (
    error instanceof Error
    && error.message === 'Something went wrong. Please try again.'
    && 'status' in error
    && error.status === 502
  ))
})

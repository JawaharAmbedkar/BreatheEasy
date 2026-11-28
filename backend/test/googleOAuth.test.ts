import test from 'node:test'
import assert from 'node:assert/strict'
import {
  createOAuthChallenge,
  fetchGoogleProfile,
  getGoogleAuthorizationUrl,
  matchesOAuthState,
} from '../src/services/googleOAuth.js'

test('Google OAuth challenge uses a verifier-derived S256 challenge and a random state', () => {
  const first = createOAuthChallenge()
  const second = createOAuthChallenge()
  assert.notEqual(first.state, second.state)
  assert.notEqual(first.verifier, first.challenge)
  assert.equal(matchesOAuthState(first.state, first.state), true)
  assert.equal(matchesOAuthState(first.state, second.state), false)
  assert.equal(matchesOAuthState(first.state, ''), false)
})

test('Google authorization URL requests minimal identity scopes and PKCE without a client secret', () => {
  const authorizationUrl = new URL(getGoogleAuthorizationUrl({
    clientId: 'public-client-id',
    callbackUrl: 'http://localhost:4000/api/auth/google/callback',
    state: 'test-state',
    challenge: 'test-challenge',
  }))
  assert.equal(authorizationUrl.origin, 'https://accounts.google.com')
  assert.equal(authorizationUrl.searchParams.get('client_id'), 'public-client-id')
  assert.equal(authorizationUrl.searchParams.get('redirect_uri'), 'http://localhost:4000/api/auth/google/callback')
  assert.equal(authorizationUrl.searchParams.get('scope'), 'openid email profile')
  assert.equal(authorizationUrl.searchParams.get('code_challenge_method'), 'S256')
  assert.equal(authorizationUrl.searchParams.get('state'), 'test-state')
  assert.equal(authorizationUrl.searchParams.has('client_secret'), false)
})

test('Google profile lookup exchanges the code with PKCE and normalizes the verified profile', async () => {
  const originalFetch = globalThis.fetch
  const requests: Array<{ url: string; init?: RequestInit }> = []
  globalThis.fetch = async (input, init) => {
    const url = String(input)
    requests.push({ url, init })
    if (url === 'https://oauth2.googleapis.com/token') {
      return Response.json({ access_token: 'access-token', token_type: 'Bearer' })
    }
    return Response.json({ sub: 'google-user-1', email: ' Person@Example.com ', email_verified: true, name: ' Person ' })
  }
  try {
    const profile = await fetchGoogleProfile({
      code: 'auth-code',
      verifier: 'pkce-verifier',
      clientId: 'client-id',
      clientSecret: 'client-secret',
      callbackUrl: 'https://app.example.com/api/auth/google/callback',
    })
    assert.deepEqual(profile, {
      id: 'google-user-1',
      email: 'person@example.com',
      name: 'Person',
      emailVerified: true,
    })
    assert.equal(requests.length, 2)
    const tokenBody = new URLSearchParams(String(requests[0].init?.body))
    assert.equal(tokenBody.get('code'), 'auth-code')
    assert.equal(tokenBody.get('code_verifier'), 'pkce-verifier')
    assert.equal(tokenBody.get('client_secret'), 'client-secret')
    assert.equal(tokenBody.get('redirect_uri'), 'https://app.example.com/api/auth/google/callback')
    assert.equal(new Headers(requests[1].init?.headers).get('authorization'), 'Bearer access-token')
  } finally {
    globalThis.fetch = originalFetch
  }
})

test('Google profile lookup rejects token exchange and incomplete profile failures', async () => {
  const originalFetch = globalThis.fetch
  const input = {
    code: 'auth-code',
    verifier: 'pkce-verifier',
    clientId: 'client-id',
    clientSecret: 'client-secret',
    callbackUrl: 'https://app.example.com/api/auth/google/callback',
  }
  try {
    globalThis.fetch = async () => new Response(null, { status: 400 })
    await assert.rejects(fetchGoogleProfile(input), /Google token exchange failed/)

    globalThis.fetch = async (url) => String(url) === 'https://oauth2.googleapis.com/token'
      ? Response.json({ access_token: 'access-token', token_type: 'Bearer' })
      : Response.json({ sub: 'google-user-1', email: 'person@example.com' })
    await assert.rejects(fetchGoogleProfile(input), /Google returned an incomplete profile/)
  } finally {
    globalThis.fetch = originalFetch
  }
})

import test from 'node:test'
import assert from 'node:assert/strict'
import {
  createOAuthChallenge,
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

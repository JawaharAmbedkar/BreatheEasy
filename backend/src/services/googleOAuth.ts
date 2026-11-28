import { createHash, randomBytes, timingSafeEqual } from 'node:crypto'

const GOOGLE_AUTH_URL = 'https://accounts.google.com/o/oauth2/v2/auth'
const GOOGLE_TOKEN_URL = 'https://oauth2.googleapis.com/token'
const GOOGLE_USERINFO_URL = 'https://openidconnect.googleapis.com/v1/userinfo'

export type GoogleProfile = {
  id: string
  email: string
  name: string
  emailVerified: boolean
}

export function createOAuthChallenge() {
  const state = randomBytes(32).toString('base64url')
  const verifier = randomBytes(32).toString('base64url')
  const challenge = createHash('sha256').update(verifier).digest('base64url')
  return { state, verifier, challenge }
}

export function matchesOAuthState(state: string, cookieState: string) {
  const expected = Buffer.from(state)
  const provided = Buffer.from(cookieState)
  return expected.length === provided.length && timingSafeEqual(expected, provided)
}

export function getGoogleAuthorizationUrl(input: {
  clientId: string
  callbackUrl: string
  state: string
  challenge: string
}) {
  const url = new URL(GOOGLE_AUTH_URL)
  url.search = new URLSearchParams({
    client_id: input.clientId,
    redirect_uri: input.callbackUrl,
    response_type: 'code',
    scope: 'openid email profile',
    state: input.state,
    code_challenge: input.challenge,
    code_challenge_method: 'S256',
    prompt: 'select_account',
  }).toString()
  return url.toString()
}

export async function fetchGoogleProfile(input: {
  code: string
  verifier: string
  clientId: string
  clientSecret: string
  callbackUrl: string
}): Promise<GoogleProfile> {
  const tokenResponse = await fetch(GOOGLE_TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      code: input.code,
      client_id: input.clientId,
      client_secret: input.clientSecret,
      redirect_uri: input.callbackUrl,
      grant_type: 'authorization_code',
      code_verifier: input.verifier,
    }),
    signal: AbortSignal.timeout(12000),
  })
  if (!tokenResponse.ok) throw new Error('Google token exchange failed.')
  const tokenData = await tokenResponse.json() as { access_token?: string; token_type?: string }
  if (!tokenData.access_token || tokenData.token_type?.toLowerCase() !== 'bearer') {
    throw new Error('Google did not return a usable access token.')
  }

  const profileResponse = await fetch(GOOGLE_USERINFO_URL, {
    headers: { Authorization: `Bearer ${tokenData.access_token}` },
    signal: AbortSignal.timeout(12000),
  })
  if (!profileResponse.ok) throw new Error('Google profile lookup failed.')
  const profile = await profileResponse.json() as {
    sub?: string
    email?: string
    email_verified?: boolean
    name?: string
  }
  if (!profile.sub || !profile.email || typeof profile.email_verified !== 'boolean') {
    throw new Error('Google returned an incomplete profile.')
  }
  return {
    id: profile.sub,
    email: profile.email.trim().toLowerCase(),
    name: profile.name?.trim() || profile.email.trim(),
    emailVerified: profile.email_verified,
  }
}

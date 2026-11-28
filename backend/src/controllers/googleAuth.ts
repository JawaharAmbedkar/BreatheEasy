import type { Request, Response } from 'express'
import { prisma } from '../lib/prisma.js'
import { cookieOptions, issueSession } from './auth.js'
import { createOAuthChallenge, fetchGoogleProfile, getGoogleAuthorizationUrl, matchesOAuthState } from '../services/googleOAuth.js'

const GOOGLE_STATE_COOKIE = 'breathe_google_state'
const GOOGLE_VERIFIER_COOKIE = 'breathe_google_verifier'
const OAUTH_COOKIE_PATH = '/api/auth/google'
const OAUTH_COOKIE_MAX_AGE = 10 * 60 * 1000

function frontendOrigin() {
  return (process.env.FRONTEND_URL || 'http://localhost:5173').split(',')[0].trim()
}

function redirectWithError(res: Response, error: string) {
  const destination = new URL('/', frontendOrigin())
  destination.searchParams.set('google_error', error)
  return res.redirect(destination.toString())
}

function clearOAuthCookies(res: Response) {
  const options = { ...cookieOptions(), path: OAUTH_COOKIE_PATH, maxAge: undefined }
  res.clearCookie(GOOGLE_STATE_COOKIE, options)
  res.clearCookie(GOOGLE_VERIFIER_COOKIE, options)
}

function googleConfiguration() {
  const { GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET } = process.env
  const callbackUrl = process.env.GOOGLE_CALLBACK_URL || 'http://localhost:4000/api/auth/google/callback'
  if (!GOOGLE_CLIENT_ID || !GOOGLE_CLIENT_SECRET) return null
  return { clientId: GOOGLE_CLIENT_ID, clientSecret: GOOGLE_CLIENT_SECRET, callbackUrl }
}

export function googleStartController(_req: Request, res: Response) {
  const configuration = googleConfiguration()
  if (!configuration) return redirectWithError(res, 'google_not_configured')
  const { state, verifier, challenge } = createOAuthChallenge()
  const options = {
    ...cookieOptions(),
    path: OAUTH_COOKIE_PATH,
    maxAge: OAUTH_COOKIE_MAX_AGE,
    sameSite: 'lax' as const,
  }
  res.cookie(GOOGLE_STATE_COOKIE, state, options)
  res.cookie(GOOGLE_VERIFIER_COOKIE, verifier, options)
  return res.redirect(getGoogleAuthorizationUrl({
    clientId: configuration.clientId,
    callbackUrl: configuration.callbackUrl,
    state,
    challenge,
  }))
}

export async function googleCallbackController(req: Request, res: Response) {
  clearOAuthCookies(res)
  const configuration = googleConfiguration()
  if (!configuration) return redirectWithError(res, 'google_not_configured')

  const { code, state, error } = req.query
  const cookieState = req.cookies?.[GOOGLE_STATE_COOKIE] as string | undefined
  const verifier = req.cookies?.[GOOGLE_VERIFIER_COOKIE] as string | undefined
  if (typeof error === 'string') return redirectWithError(res, 'google_cancelled')
  if (
    typeof code !== 'string'
    || typeof state !== 'string'
    || !cookieState
    || !verifier
    || !matchesOAuthState(state, cookieState)
  ) return redirectWithError(res, 'google_invalid_state')

  try {
    const profile = await fetchGoogleProfile({
      code,
      verifier,
      clientId: configuration.clientId,
      clientSecret: configuration.clientSecret,
      callbackUrl: configuration.callbackUrl,
    })
    if (!profile.emailVerified) return redirectWithError(res, 'google_email_unverified')

    let user = await prisma.user.findUnique({ where: { googleId: profile.id } })
    if (!user) {
      const emailUser = await prisma.user.findUnique({ where: { email: profile.email } })
      if (emailUser?.googleId && emailUser.googleId !== profile.id) {
        return redirectWithError(res, 'google_account_conflict')
      }
      user = emailUser
        ? await prisma.user.update({
          where: { id: emailUser.id },
          data: { googleId: profile.id },
        })
        : await prisma.user.create({
          data: {
            name: profile.name || profile.email,
            email: profile.email,
            googleId: profile.id,
          },
        })
    }

    issueSession(user, res)
    return res.redirect(new URL('/', frontendOrigin()).toString())
  } catch (caught) {
    if (caught && typeof caught === 'object' && 'code' in caught && caught.code === 'P2002') {
      return redirectWithError(res, 'google_account_conflict')
    }
    console.error('Google sign-in flow failed:', caught instanceof Error ? caught.message : 'Unknown error.')
    return redirectWithError(res, 'google_failed')
  }
}

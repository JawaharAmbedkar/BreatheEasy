import test from 'node:test'
import assert from 'node:assert/strict'
import jwt from 'jsonwebtoken'
import type { Request, Response } from 'express'
import { cookieOptions, issueSession } from '../src/controllers/auth.js'
import { requireAuth } from '../src/middleware/auth.js'

const testSecret = 'test-only-secret-with-at-least-32-characters'

function runAuth(token?: string) {
  const req = { cookies: token ? { breathe_session: token } : {} } as unknown as Request
  let status = 200
  let body: unknown
  let nextCalled = false
  const res = {
    status(value: number) { status = value; return this },
    json(value: unknown) { body = value; return this },
  } as unknown as Response

  requireAuth(req, res, () => { nextCalled = true })
  return { status, body, nextCalled, userId: req.userId }
}

test('session middleware rejects missing, invalid, expired, and subjectless tokens', () => {
  const oldSecret = process.env.JWT_SECRET
  process.env.JWT_SECRET = testSecret
  try {
    assert.equal(runAuth().status, 401)
    assert.equal(runAuth('not-a-token').status, 401)
    assert.equal(runAuth(jwt.sign({ sub: 'user-1' }, testSecret, { expiresIn: '-1s' })).status, 401)
    assert.equal(runAuth(jwt.sign({}, testSecret)).status, 401)
  } finally {
    if (oldSecret === undefined) delete process.env.JWT_SECRET
    else process.env.JWT_SECRET = oldSecret
  }
})

test('session middleware accepts a valid subject and attaches its user id', () => {
  const oldSecret = process.env.JWT_SECRET
  process.env.JWT_SECRET = testSecret
  try {
    const token = jwt.sign({}, testSecret, { subject: 'user-42', expiresIn: '7d' })
    const result = runAuth(token)
    assert.equal(result.status, 200)
    assert.equal(result.nextCalled, true)
    assert.equal(result.userId, 'user-42')
  } finally {
    if (oldSecret === undefined) delete process.env.JWT_SECRET
    else process.env.JWT_SECRET = oldSecret
  }
})

test('session cookie flags follow same-site and secure configuration', () => {
  const oldSecure = process.env.COOKIE_SECURE
  const oldSameSite = process.env.COOKIE_SAME_SITE
  try {
    process.env.COOKIE_SECURE = 'false'
    process.env.COOKIE_SAME_SITE = 'lax'
    assert.equal(cookieOptions().secure, false)
    assert.equal(cookieOptions().sameSite, 'lax')

    process.env.COOKIE_SAME_SITE = 'none'
    assert.equal(cookieOptions().secure, true)
    assert.equal(cookieOptions().sameSite, 'none')

    process.env.COOKIE_SECURE = 'true'
    process.env.COOKIE_SAME_SITE = 'strict'
    assert.equal(cookieOptions().secure, true)
    assert.equal(cookieOptions().sameSite, 'strict')
  } finally {
    if (oldSecure === undefined) delete process.env.COOKIE_SECURE
    else process.env.COOKIE_SECURE = oldSecure
    if (oldSameSite === undefined) delete process.env.COOKIE_SAME_SITE
    else process.env.COOKIE_SAME_SITE = oldSameSite
  }
})

test('issuing a session sets an http-only cookie and returns only public profile fields', () => {
  const oldSecret = process.env.JWT_SECRET
  process.env.JWT_SECRET = testSecret
  let cookie: { name: string; value: string; options: ReturnType<typeof cookieOptions> } | undefined
  const res = {
    cookie(name: string, value: string, options: ReturnType<typeof cookieOptions>) {
      cookie = { name, value, options }
      return this
    },
  } as unknown as Response
  try {
    const profile = issueSession({ id: 'user-7', name: 'Sam', email: 'sam@example.com' }, res)
    assert.deepEqual(profile, { id: 'user-7', name: 'Sam', email: 'sam@example.com' })
    assert.equal(cookie?.name, 'breathe_session')
    assert.equal(cookie?.options.httpOnly, true)
    assert.equal((jwt.verify(cookie!.value, testSecret) as jwt.JwtPayload).sub, 'user-7')
  } finally {
    if (oldSecret === undefined) delete process.env.JWT_SECRET
    else process.env.JWT_SECRET = oldSecret
  }
})

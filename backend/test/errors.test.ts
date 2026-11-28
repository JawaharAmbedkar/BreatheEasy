import test from 'node:test'
import assert from 'node:assert/strict'
import type { Request, Response } from 'express'
import { ZodError } from 'zod'
import { errorHandler, notFound } from '../src/middleware/errors.js'

function responseRecorder(headersSent = false) {
  const response: { headersSent: boolean; statusCode: number; body?: unknown } = { headersSent, statusCode: 200 }
  const res = {
    get headersSent() { return response.headersSent },
    status(code: number) { response.statusCode = code; return this },
    json(body: unknown) { response.body = body; return this },
  } as unknown as Response
  return { response, res }
}

test('error middleware maps validation, duplicate, and upstream errors to safe responses', () => {
  const invalid = new ZodError([])
  const validation = responseRecorder()
  errorHandler(invalid, {} as Request, validation.res, () => undefined)
  assert.equal(validation.response.statusCode, 400)
  assert.equal((validation.response.body as { error: string }).error, 'Please check the information and try again.')

  const duplicate = responseRecorder()
  errorHandler({ code: 'P2002' }, {} as Request, duplicate.res, () => undefined)
  assert.equal(duplicate.response.statusCode, 409)

  const upstream = responseRecorder()
  errorHandler(Object.assign(new Error('Provider unavailable'), { statusCode: 502 }), {} as Request, upstream.res, () => undefined)
  assert.equal(upstream.response.statusCode, 502)
  assert.equal((upstream.response.body as { error: string }).error, 'Provider unavailable')
})

test('error middleware hides unexpected internal error messages', () => {
  const originalConsoleError = console.error
  console.error = () => undefined
  const recorded = responseRecorder()
  try {
    errorHandler(new Error('database password leaked'), {} as Request, recorded.res, () => undefined)
  } finally {
    console.error = originalConsoleError
  }
  assert.equal(recorded.response.statusCode, 500)
  assert.deepEqual(recorded.response.body, { error: 'Something went wrong. Please try again.' })
})

test('error middleware delegates when headers have already been sent', () => {
  const recorded = responseRecorder(true)
  let passedError: unknown
  const error = new Error('late failure')
  errorHandler(error, {} as Request, recorded.res, (value) => { passedError = value })
  assert.equal(passedError, error)
  assert.equal(recorded.response.statusCode, 200)
})

test('not-found middleware returns a JSON 404 response', () => {
  const recorded = responseRecorder()
  notFound({} as Request, recorded.res, () => undefined)
  assert.equal(recorded.response.statusCode, 404)
  assert.deepEqual(recorded.response.body, { error: 'This endpoint could not be found.' })
})

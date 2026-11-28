import test from 'node:test'
import assert from 'node:assert/strict'
import type { Request, Response } from 'express'
import { asyncHandler } from '../src/middleware/asyncHandler.js'

test('async route handler forwards rejected controller work to Express', async () => {
  const expected = new Error('database unavailable')
  const actual = new Promise<unknown>((resolve) => {
    const handler = asyncHandler(async () => {
      throw expected
    })
    handler({} as Request, {} as Response, resolve)
  })

  assert.equal(await actual, expected)
})

test('async route handler catches synchronous controller failures too', async () => {
  const expected = new Error('invalid configuration')
  const actual = new Promise<unknown>((resolve) => {
    const handler = asyncHandler(() => {
      throw expected
    })
    handler({} as Request, {} as Response, resolve)
  })

  assert.equal(await actual, expected)
})

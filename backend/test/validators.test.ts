import test from 'node:test'
import assert from 'node:assert/strict'
import { credentials, registration } from '../src/validators/auth.js'
import { airCoordinates, airSearchQuery } from '../src/validators/air.js'
import { assistantInput } from '../src/validators/assistant.js'
import { checklistKey, checklistUpdate, familyInput, favoriteInput } from '../src/validators/account.js'
import { idSchema } from '../src/validators/common.js'

test('authentication validators normalize valid input and reject invalid credentials', () => {
  assert.deepEqual(credentials.parse({ email: '  USER@Example.COM ', password: 'password123' }), {
    email: 'user@example.com',
    password: 'password123',
  })
  assert.equal(credentials.safeParse({ email: 'not-an-email', password: 'password123' }).success, false)
  assert.equal(credentials.safeParse({ email: 'user@example.com', password: 'short' }).success, false)
  assert.equal(credentials.safeParse({ email: 'user@example.com', password: 'p'.repeat(73) }).success, false)
  assert.equal(registration.safeParse({ email: 'user@example.com', password: 'password123', name: 'A' }).success, false)
  assert.equal(registration.safeParse({ email: 'user@example.com', password: 'password123', name: 'A'.repeat(81) }).success, false)
})

test('air validators coerce coordinates and constrain search input', () => {
  assert.deepEqual(airCoordinates.parse({ latitude: '19.076', longitude: '72.8777' }), {
    latitude: 19.076,
    longitude: 72.8777,
  })
  assert.equal(airCoordinates.safeParse({ latitude: '91', longitude: 0 }).success, false)
  assert.equal(airCoordinates.safeParse({ latitude: 0, longitude: '-181' }).success, false)
  assert.equal(airSearchQuery.parse({ q: '  Delhi  ' }).q, 'Delhi')
  assert.equal(airSearchQuery.safeParse({ q: 'x' }).success, false)
  assert.equal(airSearchQuery.safeParse({ q: 'x'.repeat(81) }).success, false)
})

test('assistant validator supplies defaults and bounds user input', () => {
  assert.deepEqual(assistantInput.parse({ message: '  How is the air?  ' }), { message: 'How is the air?', language: 'en' })
  assert.equal(assistantInput.parse({ message: 'नमस्ते', language: 'hi', context: 'AQI 120' }).language, 'hi')
  assert.equal(assistantInput.safeParse({ message: '   ' }).success, false)
  assert.equal(assistantInput.safeParse({ message: 'x'.repeat(1501) }).success, false)
  assert.equal(assistantInput.safeParse({ message: 'Hello', language: 'fr' }).success, false)
  assert.equal(assistantInput.safeParse({ message: 'Hello', context: 'x'.repeat(501) }).success, false)
})

test('account validators constrain family, favorite, and checklist data', () => {
  assert.equal(familyInput.safeParse({ name: 'Sam', ageBand: '5-12', sensitivities: ['asthma'] }).success, true)
  assert.equal(familyInput.safeParse({ name: 'Sam', ageBand: '12', sensitivities: [] }).success, false)
  assert.equal(familyInput.safeParse({ name: 'Sam', ageBand: '5-12', sensitivities: ['unknown'] }).success, false)
  assert.equal(familyInput.safeParse({ name: 'Sam', ageBand: '5-12', sensitivities: Array(6).fill('asthma') }).success, false)
  assert.equal(favoriteInput.safeParse({ name: 'Delhi', country: 'India', latitude: 28.6, longitude: 77.2 }).success, true)
  assert.equal(favoriteInput.safeParse({ name: 'Delhi', country: 'India', latitude: 91, longitude: 77.2 }).success, false)
  assert.equal(checklistKey.safeParse('bedroom-windows').success, true)
  assert.equal(checklistKey.safeParse('unknown-item').success, false)
  assert.equal(checklistUpdate.safeParse({ completed: true }).success, true)
  assert.equal(checklistUpdate.safeParse({ completed: 'true' }).success, false)
  assert.equal(idSchema.safeParse(`c${'x'.repeat(24)}`).success, true)
  assert.equal(idSchema.safeParse('not an id').success, false)
})

test('Zod schemas return normalized request values for controller contracts', () => {
  const normalizedRegistration = registration.parse({
    name: '  Jawahar  ',
    email: '  USER@example.com ',
    password: 'long-password',
  })
  const normalizedFamilyMember = familyInput.parse({
    name: '  Aanya  ',
    ageBand: '13-17',
    sensitivities: ['asthma'],
  })
  const normalizedFavorite = favoriteInput.parse({
    name: ' New Delhi ',
    country: ' India ',
    latitude: 28.6139,
    longitude: 77.209,
  })

  assert.deepEqual(normalizedRegistration, {
    name: 'Jawahar', email: 'user@example.com', password: 'long-password',
  })
  assert.deepEqual(normalizedFamilyMember, {
    name: 'Aanya', ageBand: '13-17', sensitivities: ['asthma'],
  })
  assert.deepEqual(normalizedFavorite, {
    name: 'New Delhi', country: 'India', latitude: 28.6139, longitude: 77.209,
  })
})

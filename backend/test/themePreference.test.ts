import test from 'node:test'
import assert from 'node:assert/strict'
import { resolveTheme } from '../../frontend/src/themePreference.ts'
import { getNextLanguage, resolveLanguage } from '../../frontend/src/languagePreference.ts'

test('theme preference follows the saved choice before the system preference', () => {
  assert.equal(resolveTheme('dark', false), 'dark')
  assert.equal(resolveTheme('light', true), 'light')
})

test('theme preference follows the operating system when there is no saved choice', () => {
  assert.equal(resolveTheme(null, true), 'dark')
  assert.equal(resolveTheme(null, false), 'light')
  assert.equal(resolveTheme('invalid', true), 'dark')
})

test('language preference keeps a saved choice or follows the browser language', () => {
  assert.equal(resolveLanguage('hi', 'en-US'), 'hi')
  assert.equal(resolveLanguage('en', 'hi-IN'), 'en')
  assert.equal(resolveLanguage(null, 'hi-IN'), 'hi')
  assert.equal(resolveLanguage(null, 'en-US'), 'en')
})

test('language toggle switches between English and Hindi', () => {
  assert.equal(getNextLanguage('en'), 'hi')
  assert.equal(getNextLanguage('hi'), 'en')
})

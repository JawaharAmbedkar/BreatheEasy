import test from 'node:test'
import assert from 'node:assert/strict'
import { translate } from '../../frontend/src/translations.ts'
import {
  getRecognitionLocale,
  getSpeechRecognitionConstructor,
  getSpeechTranscript,
} from '../../frontend/src/voiceInput.ts'
import type { SpeechRecognitionConstructor } from '../../frontend/src/voiceInput.ts'

test('critical app copy has Hindi translations and English remains unchanged', () => {
  const criticalCopy = [
    'Good day, breathe easy.',
    'LOCAL CONDITIONS, WITHOUT THE GUESSWORK',
    'School routine, minus the rush',
    'These notes are generated only when you open this app. They do not replace local emergency warnings.',
    'Ask what’s on your mind.',
    'Voice input is not supported in this browser. Please type your question instead.',
    'Navigation menu',
    'Switch to light theme',
    'Switch to dark theme',
    'Dark',
    'Light',
    'Area chart showing hourly US AQI readings for {place} over the last 24 hours. Current reading: {aqi}.',
    'Switch language to Hindi',
    'Switch language to English',
  ]

  for (const source of criticalCopy) {
    const hindi = translate('hi', source)
    assert.notEqual(hindi, source, `Missing Hindi translation for: ${source}`)
    assert.equal(hindi.includes('à¤'), false, `Translation is incorrectly encoded for: ${source}`)
    assert.equal(translate('en', source), source)
  }
})

test('translation falls back to the source for unknown copy', () => {
  assert.equal(translate('hi', 'A new sentence without a translation.'), 'A new sentence without a translation.')
})

test('voice input prefers native recognition and supports the WebKit fallback', () => {
  class NativeRecognition { }
  class WebkitRecognition { }
  const native = NativeRecognition as unknown as SpeechRecognitionConstructor
  const webkit = WebkitRecognition as unknown as SpeechRecognitionConstructor

  assert.equal(getSpeechRecognitionConstructor({ SpeechRecognition: native, webkitSpeechRecognition: webkit }), native)
  assert.equal(getSpeechRecognitionConstructor({ webkitSpeechRecognition: webkit }), webkit)
  assert.equal(getSpeechRecognitionConstructor({}), undefined)
})

test('voice input maps the selected app language to the correct speech locale', () => {
  assert.equal(getRecognitionLocale('en'), 'en-IN')
  assert.equal(getRecognitionLocale('hi'), 'hi-IN')
})

test('speech transcripts combine non-empty result segments cleanly', () => {
  const results = [
    { 0: { transcript: '  Check air quality ' } },
    { 0: { transcript: '' } },
    { 0: { transcript: 'near my home' } },
  ]

  assert.equal(getSpeechTranscript(results), 'Check air quality near my home')
  assert.equal(getSpeechTranscript([]), '')
})

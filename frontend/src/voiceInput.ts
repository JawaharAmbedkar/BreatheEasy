export type VoiceLanguage = 'en' | 'hi'

export type SpeechRecognitionResult = {
  0?: { transcript?: string }
}

export type SpeechRecognitionLike = {
  lang: string
  interimResults: boolean
  continuous: boolean
  onresult: ((event: { results: ArrayLike<SpeechRecognitionResult> }) => void) | null
  onerror: ((event: { error: string }) => void) | null
  onend: (() => void) | null
  start: () => void
  stop: () => void
}

export type SpeechRecognitionConstructor = new () => SpeechRecognitionLike

export type SpeechRecognitionEnvironment = {
  SpeechRecognition?: SpeechRecognitionConstructor
  webkitSpeechRecognition?: SpeechRecognitionConstructor
}

export function getSpeechRecognitionConstructor(environment: SpeechRecognitionEnvironment) {
  return environment.SpeechRecognition ?? environment.webkitSpeechRecognition
}

export function getRecognitionLocale(language: VoiceLanguage) {
  return language === 'hi' ? 'hi-IN' : 'en-IN'
}

export function getSpeechTranscript(results: ArrayLike<SpeechRecognitionResult>) {
  return Array.from(results)
    .map((result) => result[0]?.transcript?.trim() ?? '')
    .filter(Boolean)
    .join(' ')
}

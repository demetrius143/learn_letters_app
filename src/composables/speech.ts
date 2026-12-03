import { Capacitor } from '@capacitor/core'
import { SpeechRecognition } from '@capacitor-community/speech-recognition'
import { TextToSpeech } from '@capacitor-community/text-to-speech'

type RecognitionResult = { matches?: string[] }

interface BrowserRecognition {
  lang: string
  continuous: boolean
  interimResults: boolean
  maxAlternatives: number
  onresult: ((event: any) => void) | null
  onerror: ((event: any) => void) | null
  onnomatch: (() => void) | null
  onaudiostart: (() => void) | null
  onend: (() => void) | null
  start: () => void
  stop: () => void
  abort: () => void
}

// Android must fully unwind the previous recognizer before a new session starts.
const NATIVE_SETTLE_MS = 300
// Cap one utterance; the device's own end-of-speech signal is used when it comes first.
const MAX_LISTEN_MS = 4_000
// A session that ends this fast never really listened, so retry it silently.
const EARLY_END_MS = 1_500
const NATIVE_LISTEN_TIMEOUT_MS = 8_000
// Recreating the recognizer too soon after a session fails; back off and retry.
const NATIVE_RETRY_DELAYS_MS = [400, 800]
// The plugin fails the first start after a session with one of these; a retry succeeds.
const TRANSIENT_NATIVE_ERRORS = ['client side error', 'recognitionservice busy', 'audio recording error']

export interface ListenHandlers {
  onStarted?: () => void
  onStopped?: () => void
}

let activeBrowserRecognition: BrowserRecognition | null = null
let cancelActiveBrowserListen: (() => void) | null = null

const delay = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms))

const browserRecognitionCtor = () =>
  typeof window === 'undefined'
    ? undefined
    : (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition

function releaseBrowserRecognition(): void {
  const recognition = activeBrowserRecognition
  const cancel = cancelActiveBrowserListen
  activeBrowserRecognition = null
  cancelActiveBrowserListen = null

  if (recognition) {
    recognition.onresult = null
    recognition.onerror = null
    recognition.onnomatch = null
    recognition.onend = null
    try {
      recognition.abort()
    } catch {
      // Chrome throws when the session already ended on its own.
    }
  }

  // Settle a pending listen so it cannot keep a stale round alive.
  cancel?.()
}

/**
 * Ends the current recognition session and gives the native recognizer time to
 * become usable again. Call after every answer so the next round starts from a
 * clean service instead of inheriting the previous session.
 */
export async function resetListening(): Promise<void> {
  releaseBrowserRecognition()
  if (!Capacitor.isNativePlatform()) return

  try {
    const { listening } = await SpeechRecognition.isListening()
    if (!listening) return
    // The native plugin never resolves stop(), so awaiting it would hang.
    void SpeechRecognition.stop()
    await delay(NATIVE_SETTLE_MS)
  } catch {
    // Resetting is best effort; it must never break the game loop.
  }
}

const describeError = (error: unknown) => (error instanceof Error ? error.message : String(error))

const isTransientNativeError = (error: unknown) => {
  const message = describeError(error).trim().toLowerCase()
  return TRANSIENT_NATIVE_ERRORS.includes(message)
}

async function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined
  try {
    return await Promise.race([
      promise,
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error('recognition-timeout')), ms)
      }),
    ])
  } finally {
    if (timer) clearTimeout(timer)
  }
}

export async function speak(text: string, locale: string): Promise<void> {
  try {
    if (Capacitor.isNativePlatform()) {
      await TextToSpeech.speak({ text, lang: locale, rate: 0.88, pitch: 1.05, volume: 1 })
      return
    }
  } catch (error) {
    console.warn('Native TTS unavailable; trying browser speech synthesis.', error)
  }

  if ('speechSynthesis' in window) {
    window.speechSynthesis.cancel()
    await new Promise<void>((resolve) => {
      const utterance = new SpeechSynthesisUtterance(text)
      utterance.lang = locale
      utterance.rate = 0.88
      utterance.pitch = 1.05
      utterance.onend = () => resolve()
      utterance.onerror = () => resolve()
      window.speechSynthesis.speak(utterance)
    })
  }
}

export async function stopSpeaking(): Promise<void> {
  try {
    if (Capacitor.isNativePlatform()) await TextToSpeech.stop()
  } catch { /* no-op */ }
  if ('speechSynthesis' in window) window.speechSynthesis.cancel()
}

let nativeChecksPassed = false
let listeningStateHandle: { remove: () => Promise<void> } | null = null
let activeHandlers: ListenHandlers = {}
let nativeCapTimer: ReturnType<typeof setTimeout> | undefined

const clearNativeCap = () => {
  if (nativeCapTimer) clearTimeout(nativeCapTimer)
  nativeCapTimer = undefined
}

// Permission, availability and the device-signal listener are set up once per app
// run: every skipped bridge round-trip is time the microphone is not yet open.
async function ensureNativeReady(): Promise<void> {
  if (nativeChecksPassed) return
  const permission = await SpeechRecognition.requestPermissions()
  if (permission.speechRecognition !== 'granted') throw new Error('permission-denied')
  const { available } = await SpeechRecognition.available()
  if (!available) throw new Error('recognition-unavailable')
  nativeChecksPassed = true
}

async function ensureListeningStateListener(): Promise<void> {
  if (listeningStateHandle) return
  listeningStateHandle = await SpeechRecognition.addListener('listeningState', (state) => {
    if (state.status === 'started') {
      activeHandlers.onStarted?.()
      clearNativeCap()
      // Bounded utterance: end listening instead of waiting for a device timeout.
      nativeCapTimer = setTimeout(() => { void SpeechRecognition.stop() }, MAX_LISTEN_MS)
      return
    }
    clearNativeCap()
    activeHandlers.onStopped?.()
  })
}

async function listenOnNative(locale: string, handlers: ListenHandlers): Promise<string[]> {
  activeHandlers = handlers
  await Promise.all([ensureNativeReady(), ensureListeningStateListener()])

  try {
    for (let attempt = 0; attempt <= NATIVE_RETRY_DELAYS_MS.length; attempt++) {
      const attemptStartedAt = Date.now()
      const retryDelay = NATIVE_RETRY_DELAYS_MS[attempt]
      try {
        const result = (await withTimeout(
          SpeechRecognition.start({
            language: locale,
            maxResults: 5,
            partialResults: false,
            popup: false,
          }),
          NATIVE_LISTEN_TIMEOUT_MS,
        )) as RecognitionResult
        const matches = result.matches ?? []
        // An instant empty result means the session never captured audio.
        if (!matches.length && retryDelay !== undefined && Date.now() - attemptStartedAt < EARLY_END_MS) {
          console.warn('[letter-game] recognition ended before capturing speech, retrying')
          await resetListening()
          await delay(retryDelay)
          continue
        }
        return matches
      } catch (error) {
        const endedEarly = Date.now() - attemptStartedAt < EARLY_END_MS
        if (retryDelay !== undefined && (isTransientNativeError(error) || endedEarly)) {
          // The recognizer service needs time to unbind before it accepts a new
          // session, so wait progressively longer before trying again.
          console.warn('[letter-game] recognition did not start, retrying:', describeError(error))
          await resetListening()
          await delay(retryDelay)
          continue
        }
        if (isTransientNativeError(error)) throw new Error('recognition-start-failed')
        throw error
      }
    }

    throw new Error('recognition-start-failed')
  } finally {
    clearNativeCap()
  }
}

// Chrome aborts a session that is still unwinding; the next attempt succeeds.
const BROWSER_SETTLE_MS = 300
const TRANSIENT_BROWSER_ERRORS = ['aborted']

const isTransientBrowserError = (error: unknown) => {
  const message = (error instanceof Error ? error.message : String(error)).trim().toLowerCase()
  return TRANSIENT_BROWSER_ERRORS.includes(message)
}

function listenOnceInBrowser(locale: string, handlers: ListenHandlers): Promise<string[]> {
  const SpeechRecognitionCtor = browserRecognitionCtor()
  if (!SpeechRecognitionCtor) return Promise.reject(new Error('recognition-unavailable'))

  releaseBrowserRecognition()

  return new Promise<string[]>((resolve, reject) => {
    const recognition = new SpeechRecognitionCtor() as BrowserRecognition
    let settled = false
    let capTimer: ReturnType<typeof setTimeout> | undefined

    const clearCap = () => {
      if (capTimer) clearTimeout(capTimer)
      capTimer = undefined
    }

    const finish = (settle: () => void) => {
      if (settled) return
      settled = true
      clearCap()
      if (activeBrowserRecognition === recognition) activeBrowserRecognition = null
      if (cancelActiveBrowserListen === cancel) cancelActiveBrowserListen = null
      recognition.onresult = null
      recognition.onerror = null
      recognition.onnomatch = null
      recognition.onaudiostart = null
      recognition.onend = null
      handlers.onStopped?.()
      settle()
    }

    // A reset while this session is pending ends it as "nothing heard".
    const cancel = () => finish(() => resolve([]))

    activeBrowserRecognition = recognition
    cancelActiveBrowserListen = cancel
    recognition.lang = locale
    recognition.continuous = false
    recognition.interimResults = false
    recognition.maxAlternatives = 5
    recognition.onaudiostart = () => {
      handlers.onStarted?.()
      clearCap()
      // Bounded utterance, same as the native path.
      capTimer = setTimeout(() => recognition.stop(), MAX_LISTEN_MS)
    }
    recognition.onresult = (event: any) => {
      const alternatives = event.results?.[0]
      const matches: string[] = []
      for (let i = 0; i < (alternatives?.length ?? 0); i++) matches.push(alternatives[i].transcript)
      finish(() => resolve(matches))
    }
    recognition.onerror = (event: any) => finish(() => reject(new Error(event?.error || 'recognition-error')))
    recognition.onnomatch = () => finish(() => resolve([]))
    // Chrome always fires onend; without it the UI could stay on "listening".
    recognition.onend = () => finish(() => resolve([]))

    try {
      recognition.start()
    } catch (error) {
      finish(() => reject(error))
    }
  })
}

export async function listen(locale: string, handlers: ListenHandlers = {}): Promise<string[]> {
  // Deliberately no reset before starting: waiting on the previous session keeps
  // the microphone closed while the child is already speaking. The plugin
  // cancels/recreates its recognizer on start, and callers reset after each attempt.
  if (Capacitor.isNativePlatform()) return listenOnNative(locale, handlers)

  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      return await listenOnceInBrowser(locale, handlers)
    } catch (error) {
      if (attempt === 0 && isTransientBrowserError(error)) {
        await delay(BROWSER_SETTLE_MS)
        continue
      }
      throw error
    }
  }

  return []
}

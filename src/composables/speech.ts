import { Capacitor } from '@capacitor/core'
import { SpeechRecognition } from '@capacitor-community/speech-recognition'
import { TextToSpeech } from '@capacitor-community/text-to-speech'

type RecognitionResult = { matches?: string[] }

const browserRecognitionAvailable = () =>
  typeof window !== 'undefined' && ('SpeechRecognition' in window || 'webkitSpeechRecognition' in window)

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

export async function listen(locale: string): Promise<string[]> {
  if (Capacitor.isNativePlatform()) {
    const permission = await SpeechRecognition.requestPermissions()
    if (permission.speechRecognition !== 'granted') throw new Error('permission-denied')

    const { available } = await SpeechRecognition.available()
    if (!available) throw new Error('recognition-unavailable')

    const result = await SpeechRecognition.start({
      language: locale,
      maxResults: 5,
      partialResults: false,
      popup: false,
    }) as RecognitionResult
    return result.matches ?? []
  }

  const SpeechRecognitionCtor = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition
  if (!SpeechRecognitionCtor) throw new Error('recognition-unavailable')

  return await new Promise<string[]>((resolve, reject) => {
    const recognition = new SpeechRecognitionCtor()
    recognition.lang = locale
    recognition.continuous = false
    recognition.interimResults = false
    recognition.maxAlternatives = 5
    recognition.onresult = (event: any) => {
      const matches: string[] = []
      for (let i = 0; i < event.results[0].length; i++) matches.push(event.results[0][i].transcript)
      resolve(matches)
    }
    recognition.onerror = (event: any) => reject(new Error(event.error || 'recognition-error'))
    recognition.onnomatch = () => resolve([])
    recognition.start()
  })
}

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue'
import { fillPraise, languagePacks, type LanguageCode, type LetterEntry } from './data/languages'
import { matchSpokenLetter } from './composables/answerMatcher'
import { listen, resetListening, speak, stopSpeaking } from './composables/speech'

type GameState = 'start' | 'ready' | 'listening' | 'checking' | 'wrong' | 'correct'

const language = ref<LanguageCode>('en')
const state = ref<GameState>('start')
const score = ref(0)
const current = ref<LetterEntry | null>(null)
const lastTranscript = ref('')
const errorMessage = ref('')
const roundKey = ref(0)
const playerName = ref('')
const nameDraft = ref('')
const nameDialogOpen = ref(false)
const nameInput = ref<HTMLInputElement | null>(null)
const praiseVisible = ref(false)
const showListeningUi = ref(false)
const praiseIndex = ref(0)
const wrongText = ref('')
const pack = computed(() => languagePacks[language.value])
const copy = computed(() => pack.value.copy)
const isCelebrating = computed(() => state.value === 'correct')
const praiseText = computed(() => {
  const lines = copy.value.praise
  return fillPraise(lines[praiseIndex.value] ?? lines[0], playerName.value)
})

const PRAISE_DELAY_MS = 350
// Feedback waits for its spoken line, with a minimum display time and a cap in
// case text-to-speech never reports completion.
const AFTER_SPEECH_GRACE_MS = 650
const CORRECT_MIN_HOLD_MS = 2000
const CORRECT_MAX_HOLD_MS = 5200
const WRONG_MIN_HOLD_MS = 1800
const WRONG_MAX_HOLD_MS = 5200
// The mic opens immediately; the listening animation trails it so the panel
// appears once the recognizer is actually capturing audio.
const LISTENING_UI_DELAY_MS = 500
const NAME_MAX_LENGTH = 24

let feedbackTimer: ReturnType<typeof setTimeout> | undefined
let nextTimer: ReturnType<typeof setTimeout> | undefined
let praiseTimer: ReturnType<typeof setTimeout> | undefined
let listeningUiTimer: ReturnType<typeof setTimeout> | undefined
// Invalidates in-flight recognition when the player restarts or switches screen.
let roundToken = 0

const shuffledLetters = ref<LetterEntry[]>([])
const letterIndex = ref(0)

function clearTimers() {
  if (feedbackTimer) clearTimeout(feedbackTimer)
  if (nextTimer) clearTimeout(nextTimer)
  if (praiseTimer) clearTimeout(praiseTimer)
  if (listeningUiTimer) clearTimeout(listeningUiTimer)
}

function makeDeck() {
  const deck = [...pack.value.letters]
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[deck[i], deck[j]] = [deck[j], deck[i]]
  }
  shuffledLetters.value = deck
  letterIndex.value = 0
  current.value = deck[0]
}

function startGame() {
  clearTimers()
  roundToken++
  void stopSpeaking()
  void resetListening()
  score.value = 0
  lastTranscript.value = ''
  errorMessage.value = ''
  praiseVisible.value = false
  makeDeck()
  state.value = 'ready'
  roundKey.value++
}

function nextLetter() {
  if (!shuffledLetters.value.length) return
  letterIndex.value++
  if (letterIndex.value >= shuffledLetters.value.length) {
    makeDeck()
  } else {
    current.value = shuffledLetters.value[letterIndex.value]
  }
  state.value = 'ready'
  lastTranscript.value = ''
  praiseVisible.value = false
  roundKey.value++
}

const safeSpeak = (text: string) => speak(text, pack.value.locale).catch(() => {})

function advanceAfterSpeech(
  speech: Promise<void>,
  startedAt: number,
  expected: GameState,
  minHoldMs: number,
  advance: () => void,
  which: 'next' | 'feedback',
) {
  void speech.then(() => {
    if (state.value !== expected) return
    const wait = Math.max(AFTER_SPEECH_GRACE_MS, minHoldMs - (Date.now() - startedAt))
    if (which === 'next') {
      if (nextTimer) clearTimeout(nextTimer)
      nextTimer = setTimeout(advance, wait)
    } else {
      if (feedbackTimer) clearTimeout(feedbackTimer)
      feedbackTimer = setTimeout(advance, wait)
    }
  })
}

function handleCorrect() {
  state.value = 'correct'
  score.value++
  praiseVisible.value = false
  const lines = copy.value.praise
  praiseIndex.value = Math.floor(Math.random() * lines.length)
  const startedAt = Date.now()
  // "Correct!" lands first, then the encouraging line appears and is spoken.
  praiseTimer = setTimeout(() => {
    if (state.value !== 'correct') return
    praiseVisible.value = true
    advanceAfterSpeech(
      safeSpeak(praiseText.value),
      startedAt,
      'correct',
      CORRECT_MIN_HOLD_MS,
      nextLetter,
      'next',
    )
  }, PRAISE_DELAY_MS)
  // Safety net: move on even if TTS never reports completion.
  nextTimer = setTimeout(nextLetter, CORRECT_MAX_HOLD_MS)
}

function handleIncorrect() {
  state.value = 'wrong'
  praiseVisible.value = false
  const lines = copy.value.wrongFeedback
  wrongText.value = lines[Math.floor(Math.random() * lines.length)]
  // Helps diagnose device ASR (e.g. missing Bulgarian language pack) in logcat.
  console.warn('[letter-game] wrong answer, heard:', lastTranscript.value || '(nothing)', 'target:', current.value?.char)
  const startedAt = Date.now()
  const backToReady = () => {
    if (state.value === 'wrong') state.value = 'ready'
  }
  advanceAfterSpeech(
    safeSpeak(wrongText.value),
    startedAt,
    'wrong',
    WRONG_MIN_HOLD_MS,
    backToReady,
    'feedback',
  )
  feedbackTimer = setTimeout(backToReady, WRONG_MAX_HOLD_MS)
}

async function startListening() {
  if (!current.value || state.value === 'listening' || state.value === 'checking') return
  const token = roundToken
  clearTimers()
  errorMessage.value = ''
  lastTranscript.value = ''
  state.value = 'listening'
  showListeningUi.value = false

  // Open the microphone first. Anything spoken while we await TTS teardown or a
  // previous-session reset is lost, and a short utterance is gone for good.
  void stopSpeaking()
  listeningUiTimer = setTimeout(() => {
    if (token === roundToken && (state.value === 'listening' || state.value === 'checking')) {
      showListeningUi.value = true
    }
  }, LISTENING_UI_DELAY_MS)

  try {
    const transcripts = await listen(pack.value.locale, {
      // Follow the device's own start/stop signals so the panel matches the beeps.
      onStarted: () => {
        if (token === roundToken) state.value = 'listening'
      },
      onStopped: () => {
        if (token === roundToken && state.value === 'listening') state.value = 'checking'
      },
    })
    if (token !== roundToken) return
    await resetListening()
    if (token !== roundToken) return
    lastTranscript.value = transcripts[0] ?? ''
    if (!transcripts.length) {
      errorMessage.value = copy.value.error
      state.value = 'ready'
      return
    }

    state.value = 'checking'
    const result = matchSpokenLetter(transcripts, current.value, pack.value)
    // Brief checking state prevents the UI from feeling like an instant binary test.
    await new Promise((resolve) => setTimeout(resolve, 280))
    if (token !== roundToken) return
    if (result.correct) handleCorrect()
    else handleIncorrect()
  } catch (error) {
    if (token !== roundToken) return
    await resetListening()
    const message = error instanceof Error ? error.message : ''
    // Raw plugin error is visible in `adb logcat`; the UI keeps friendly copy.
    console.warn('[letter-game] listening failed:', message || error)
    if (message === 'permission-denied' || message === 'not-allowed' || message === 'service-not-allowed') {
      errorMessage.value = copy.value.permission
    } else if (message === 'recognition-unavailable') {
      errorMessage.value = copy.value.unavailable
    } else if (message !== 'recognition-start-failed') {
      // A start failure means the mic never opened, so the child did not misspeak.
      errorMessage.value = copy.value.error
    }
    state.value = 'ready'
  }
}

function selectLanguage(value: string) {
  language.value = value as LanguageCode
  if (state.value !== 'start') startGame()
}

function restart() {
  // Restart is a full reset: back to the first page, no score, no saved name.
  backToStart()
  playerName.value = ''
  nameDraft.value = ''
  nameDialogOpen.value = false
}

function openNameDialog() {
  nameDraft.value = playerName.value
  nameDialogOpen.value = true
  // preventScroll: focusing must never scroll the fixed-height shell, which
  // would push the topbar (and score) out of view.
  void nextTick(() => nameInput.value?.focus({ preventScroll: true }))
}

function closeNameDialog() {
  nameDialogOpen.value = false
}

function saveName() {
  playerName.value = nameDraft.value.trim().slice(0, NAME_MAX_LENGTH)
  nameDialogOpen.value = false
}

function backToStart() {
  clearTimers()
  roundToken++
  void stopSpeaking()
  void resetListening()
  score.value = 0
  praiseVisible.value = false
  state.value = 'start'
}

watch(language, () => {
  void stopSpeaking()
})

// Screen switches must never leave the app scrolled away from the score.
watch(state, (value) => {
  if (value !== 'listening' && value !== 'checking') showListeningUi.value = false
  window.scrollTo(0, 0)
  const shell = document.querySelector('.app-shell')
  if (shell instanceof HTMLElement) shell.scrollTop = 0
})

onBeforeUnmount(() => {
  clearTimers()
  void stopSpeaking()
})
</script>

<template>
  <main class="app-shell" :class="`lang-${language}`">
    <div class="sky sky-one"></div>
    <div class="sky sky-two"></div>
    <div class="sun-glow"></div>

    <header class="topbar">
      <div class="brand-mark" aria-label="Letter Game">
        <span class="brand-star">✦</span>
        <span class="brand-name">{{ copy.title }}</span>
      </div>

      <div v-if="state !== 'start'" class="score-pill" aria-label="Score">
        <span class="score-star">★</span>
        <span class="score-value">{{ score }}</span>
      </div>
    </header>

    <section v-if="state === 'start'" class="start-screen">
      <div class="hero-copy">
        <div class="eyebrow">★ PLAY • SAY • LEARN ★</div>
        <h1>{{ copy.title }}</h1>
        <p>{{ copy.subtitle }}</p>
      </div>

      <div class="mascot-scene" aria-hidden="true">
        <div class="rainbow"></div>
        <div class="mascot">
          <div class="fox-ear ear-left"></div>
          <div class="fox-ear ear-right"></div>
          <div class="fox-head">
            <div class="fox-eye eye-left"></div>
            <div class="fox-eye eye-right"></div>
            <div class="fox-cheek cheek-left"></div>
            <div class="fox-cheek cheek-right"></div>
            <div class="fox-muzzle"></div>
            <div class="fox-nose"></div>
            <div class="fox-smile"></div>
          </div>
          <div class="fox-body"></div>
          <div class="fox-tail"></div>
        </div>
        <span class="float-star star-a">✦</span>
        <span class="float-star star-b">✧</span>
        <span class="float-star star-c">✦</span>
      </div>

      <div class="start-controls">
        <label class="language-label" for="language">{{ copy.chooseLanguage }}</label>
        <select id="language" :value="language" @change="selectLanguage(($event.target as HTMLSelectElement).value)">
          <option value="en">🇬🇧 English</option>
          <option value="sl">🇸🇮 Slovenščina</option>
          <option value="bg">🇧🇬 Български</option>
          <option value="de">🇩🇪 Deutsch</option>
        </select>
        <button class="name-button" type="button" @click="openNameDialog">
          <span class="name-icon">✏️</span>
          <span>{{ playerName || copy.enterName }}</span>
        </button>
        <button class="start-button" @click="startGame">
          <span class="play-icon">▶</span>
          {{ copy.start }}
        </button>
        <p class="tiny-note">A little voice adventure!</p>
      </div>
    </section>

    <section v-else class="game-screen">
      <div class="progress-label">
        <span class="progress-dot"></span>
        <span>{{ copy.listenHint }}</span>
        <span class="progress-dot"></span>
      </div>

      <Transition name="letter-swap" mode="out-in">
        <div :key="roundKey" class="letter-card" :class="{ 'card-celebrate': isCelebrating }">
          <div class="card-corner corner-one">✦</div>
          <div class="card-corner corner-two">✦</div>
          <span class="big-letter">{{ current?.char }}</span>
          <div class="card-sparkle">✧</div>
        </div>
      </Transition>

      <div class="interaction-area">
        <Transition name="fade" mode="out-in">
          <div v-if="showListeningUi && (state === 'listening' || state === 'checking')" key="listening" class="listening-panel">
            <div class="mic-orbit">
              <span class="orbit orbit-one"></span>
              <span class="orbit orbit-two"></span>
              <div class="mic-circle"><span class="mic-icon">🎙</span></div>
            </div>
            <strong>{{ state === 'checking' ? copy.thinking : copy.listening }}</strong>
            <div class="sound-bars"><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div>
          </div>

          <div v-else-if="state === 'wrong'" key="wrong" class="feedback-panel wrong-panel">
            <span class="feedback-icon">↻</span>
            <strong>{{ wrongText }}</strong>
          </div>

          <div v-else-if="state === 'correct'" key="correct" class="feedback-panel correct-panel">
            <span class="feedback-icon">✓</span>
            <strong>{{ copy.correct }}</strong>
            <Transition name="fade">
              <span v-if="praiseVisible" class="praise" aria-live="polite">{{ praiseText }}</span>
            </Transition>
          </div>

          <button v-else key="prompt" class="prompt-button" @click="startListening">
            <span class="prompt-mic">🎙</span>
            <span>{{ copy.prompt }}</span>
            <span class="prompt-arrow">➜</span>
          </button>
        </Transition>

        <p v-if="errorMessage" class="error-message" role="status">{{ errorMessage }}</p>
        <button v-if="errorMessage" class="retry-button" @click="startListening">{{ copy.speakAgain }}</button>
      </div>

      <div class="bottom-actions">
        <button class="small-action" @click="restart" aria-label="Restart game">
          <span>↻</span> Restart
        </button>
        <button class="small-action" @click="backToStart" aria-label="Change language">
          <span>文</span> Language
        </button>
      </div>
    </section>

    <div v-if="nameDialogOpen" class="name-backdrop" @click.self="closeNameDialog" @keydown.esc="closeNameDialog">
      <form
        class="name-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="name-dialog-title"
        @submit.prevent="saveName"
      >
        <h2 id="name-dialog-title">{{ copy.namePrompt }}</h2>
        <input
          ref="nameInput"
          v-model="nameDraft"
          class="name-input"
          type="text"
          :maxlength="NAME_MAX_LENGTH"
          autocomplete="off"
          autocapitalize="words"
          enterkeyhint="done"
          :placeholder="copy.namePlaceholder"
          :aria-label="copy.namePlaceholder"
        />
        <div class="name-actions">
          <button type="button" class="name-cancel" @click="closeNameDialog">{{ copy.cancel }}</button>
          <button type="submit" class="name-save">{{ copy.save }}</button>
        </div>
      </form>
    </div>

    <div v-if="isCelebrating" class="fireworks" aria-hidden="true">
      <span v-for="n in 26" :key="n" class="spark" :style="{ '--i': n }"></span>
      <div class="confetti confetti-one"></div>
      <div class="confetti confetti-two"></div>
      <div class="confetti confetti-three"></div>
    </div>

    <div class="hills hill-back"></div>
    <div class="hills hill-front"></div>
    <footer class="footer-clouds"><span>☁</span><span>☁</span></footer>
  </main>
</template>

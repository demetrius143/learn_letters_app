# AGENTS.md

Guidance for AI coding agents (and humans) working in this repository. Read this
before changing code; it records behaviour that is easy to break and lessons that
cost time to rediscover.

## What this project is

A voice-powered letter guessing game for children, shipped as an Android app via
Capacitor and runnable in a browser for development. The app shows a letter, the
child says the letter name out loud, speech recognition transcribes it, and the
answer is matched against the letter's name and aliases. A correct answer scores a
star and praises the child by name.

Supported languages: English (`en`), Slovenian (`sl`), Bulgarian (`bg`), German
(`de`). UI copy and letter sets live in `src/data/languages.ts`.

## Stack

| Layer | Choice |
|---|---|
| UI | Vue 3.5 (`<script setup lang="ts">`, single `App.vue`) |
| Build | Vite 7 + TypeScript 5.9, typecheck with `vue-tsc -b` |
| Native shell | Capacitor 8 (Android only) |
| Speech | `@capacitor-community/speech-recognition` 8 + `@capacitor-community/text-to-speech` 8 |
| Tests | none committed (see "Verification" below) |

Native toolchain requirements: **JDK 21**, **Android SDK Platform 36** and
**Build-Tools 36.0.0** (Capacitor 8 compiles/targets API 36, AGP 8.13, Gradle
8.14.3). Node 22.12+.

## Repository map

```text
index.html                 # root div#app, viewport-fit=cover
src/main.ts                # createApp(App).mount('#app')
src/App.vue                # all game state, flow, template, name dialog
src/style.css              # all styling (single stylesheet, viewport-fitted layout)
src/data/languages.ts      # LanguageCode, LetterEntry, LanguagePack, 4 language packs
src/composables/speech.ts  # TTS + recognition session lifecycle (native/browser)
src/composables/answerMatcher.ts  # transcript normalisation + letter matching
capacitor.config.ts        # appId com.dknzdesign.lettergame, webDir "dist"
.github/workflows/android-apk.yml # CI: build debug APK on push to main
```

Generated/ignored: `dist/` (Vite output), `android/` (Capacitor native project),
`node_modules/`. `android/` is **not** in git — recreate it with `npx cap add android`.

## Commands

```bash
npm ci                     # lockfile is committed and in sync
npm run dev                # Vite dev server, 0.0.0.0:5173
npm run build              # vue-tsc -b && vite build  (must pass before any commit)
npm run preview            # serve dist/ on 0.0.0.0:4173

# Native (order matters: web build → sync → gradle)
npx cap add android        # only if ./android is missing; fails if it exists
npx cap sync android       # copies dist/ into the native project, registers plugins
cd android && ./gradlew assembleDebug
# → android/app/build/outputs/apk/debug/app-debug.apk
adb install -r app/build/outputs/apk/debug/app-debug.apk
adb shell monkey -p com.dknzdesign.lettergame -c android.intent.category.LAUNCHER 1
```

`cap add`/`cap sync` copy `dist/`, so always `npm run build` first.

## Game flow (App.vue)

States: `start → ready → listening → checking → (correct | wrong) → ready`.

| Handler | Behaviour |
|---|---|
| `startGame()` | clears timers, `roundToken++`, stops TTS, resets recognizer, zeroes score, shuffles a fresh deck, first letter, `ready` |
| `startListening()` | guarded by state; captures `token = roundToken`; `clearTimers()`; `state = 'listening'`; **opens the mic before any `await`** (`void stopSpeaking()`, no reset); listening panel appears after 500 ms (`LISTENING_UI_DELAY_MS`); `listen(locale, {onStarted,onStopped})`; then `resetListening()`; empty transcript → friendly error; else `checking`, 280 ms pause, match |
| `handleCorrect()` | `correct`, score++, picks a random line from `copy.praise`, shows "Correct!" immediately, then the praise after **350 ms** (`PRAISE_DELAY_MS`) and speaks it; advances 650 ms after speech ends (`AFTER_SPEECH_GRACE_MS`), never sooner than `CORRECT_MIN_HOLD_MS` (2 s), never later than `CORRECT_MAX_HOLD_MS` (5.2 s) |
| `handleIncorrect()` | `wrong`, picks a random line from `copy.wrongFeedback`, shows **and speaks** it; returns to `ready` on the same speech-ended/min/max rule (`WRONG_MIN_HOLD_MS` 1.8 s, `WRONG_MAX_HOLD_MS` 5.2 s). Also logs the transcript + target for ASR diagnosis |
| `nextLetter()` | advances deck, reshuffles when exhausted, `ready` |
| `backToStart()` | Language button: back to `start`, score 0, **keeps the name** |
| `restart()` | full reset: `backToStart()` + clears `playerName`/draft, closes dialog |

`roundToken` is the cancellation mechanism: every `await` in `startListening()`
re-checks `token !== roundToken` and bails, so restart/language changes cannot be
revived by a late recognition result or timer.

`watch(state)` scrolls to `(0,0)` — on Android WebView a previous scroll position
used to hide the score pill when the game screen mounted.

## Speech layer (`src/composables/speech.ts`)

Public API: `speak(text, locale)`, `stopSpeaking()`, `resetListening()`,
`listen(locale, handlers?)`.

`listen()` = `resetListening()` → `listenOnNative` or browser path → the caller
also calls `resetListening()` after every attempt.

Native path:
- **Nothing may be awaited before `start()`.** The recognizer only captures audio
  once the service is bound, so every millisecond of setup is audio the child can
  speak into the void. `stopSpeaking()` is fire-and-forget, there is no pre-start
  `resetListening()`, and permission/availability/`listeningState` setup is cached
  after the first round (`ensureNativeReady`, `ensureListeningStateListener`).
  A warm start is a **single bridge call** (`start`); measured ~50 ms from tap on
  the emulator. Do not reintroduce pre-start awaits or "cleanup" calls.
- `requestPermissions()` → `available()` → `start({ maxResults: 5, partialResults: false, popup: false })`.
- A `listeningState` listener arms the **4 s cap** (`MAX_LISTEN_MS`): on `started`
  it schedules `stop()`; on `stopped` it fires `handlers.onStopped` (the UI uses this
  to switch from "Listening…" to "Let me hear…" in sync with the device beeps).
  Note `started` maps to Android `onBeginningOfSpeech`, so the cap bounds the
  utterance from the moment speech is detected; a silent session is bounded by the
  watchdog and Android's own speech timeout instead.
- Watchdog `NATIVE_LISTEN_TIMEOUT_MS = 8000` stops a session that never resolves.
- Up to 3 attempts. Retries (400 ms, then 800 ms) when the error is transient
  (`client side error`, `recognitionservice busy`, `audio recording error`) **or**
  when the session ended in under 1.5 s (`EARLY_END_MS`), including an empty result.
  Exhausted retries throw `recognition-start-failed`.
- Errors map in `App.vue`: `permission-denied` / `not-allowed` →
  `copy.permission`; `recognition-unavailable` → `copy.unavailable`;
  `recognition-start-failed` → **no message** (the mic never opened, so the child
  did not misspeak); everything else → `copy.error` ("I didn't catch that").

Browser path: own `SpeechRecognition` instance, `abort()` on reset, resolves `[]`
on `onend`, one retry on Chrome's `aborted` after 300 ms. Requires a secure
context (`localhost` or HTTPS).

### Why short, quick utterances used to fail

1. **Audio spoken before capture starts is lost forever.** `SpeechRecognizer`
   starts recording only after the service is bound and `startListening()` takes
   effect. The plugin destroys and recreates the recognizer on every `start()`, so
   a cold round had ~500–1000 ms of dead air (TTS stop + session reset + permission
   checks + listener registration). A child who taps and immediately says "B"
   spoke into that gap. This is why the setup now happens once, the mic opens first,
   and the listening animation trails by 500 ms (`LISTENING_UI_DELAY_MS`) — the
   panel appearing roughly when audio capture actually begins.
2. **Android endpointing needs silence.** The recognizer ends an utterance after
   `EXTRA_SPEECH_INPUT_COMPLETE_SILENCE_LENGTH_MILLIS` (typically ~1 s) and applies
   minimum-length heuristics; extremely short or clipped audio can come back as
   `No match` / `No speech input` / empty results. The plugin sends none of these
   extras, so they cannot be tuned app-side without patching or replacing the
   plugin (a custom Capacitor plugin could pass lower silence/min-length values).
3. **Forced stop.** Our 4 s cap calls `stopListening()`; it is armed on
   `onBeginningOfSpeech`, so it bounds the utterance after speech starts, not the
   initial wait. A child who starts speaking late is not cut off mid-word.

Practical guidance for the game: the device plays its start beep when listening
begins — prompt the child to speak *after* the beep. If recognition still misses
very short utterances on a target device, capture a `adb logcat` line (the raw
error is logged as `[letter-game] …`) before changing timings or thresholds.

### Plugin quirks — do not "simplify" these away

- `SpeechRecognition.start()` **destroys and recreates** the Android recognizer on
  every call. The first start after a session frequently fails with
  `Client side error` / `RecognitionService busy`. That is what the retries and the
  4 s cap exist for. Do not remove them without a device test.
- `SpeechRecognition.stop()` **never resolves** its `PluginCall`. Never `await` it
  (`void SpeechRecognition.stop()`); awaiting hangs the game forever.
- Results arrive through the `start()` promise (`{ matches?: string[] }`); the
  device's start/stop sounds come from the `listeningState` listener.
- The plugin manifests already declare `RECORD_AUDIO` and the Android 11+
  `<queries>` for `RecognitionService` / `TTS_SERVICE`; do not add them manually.
- Raw failures are logged as `[letter-game] …` and appear in `adb logcat -s
  Capacitor/Console:V`. Keep those logs; they are the only native diagnostic.
- Capacitor's SystemBars plugin logs a benign
  `Error injecting safe area CSS … 'style'` before `document.head` exists.

## Answer matching (`answerMatcher.ts`)

`normalizeSpeech()`: lowercase → `ä/ö/ü/ß → ae/oe/ue/ss` → NFD →
strip diacritics **only after Latin letters** (`/(?<=[a-z])\p{Diacritic}+/gu`) →
NFC (keeps Cyrillic `й`/`ё` distinct) → strip quotes → non `[a-zа-яё]` → space →
collapse whitespace.

Scoring per alias: exact `1`, multi-word phrase contained in the transcript
`0.995`, single token `0.99`, fuzzy ≥ `0.78` × `0.92`. An answer is correct when
the best candidate is the target letter (≥ `0.72`) or the target's own alias score
is ≥ `0.76`. Do not lower these thresholds without dictation tests; children's
close-sounding letters (B/D/E, A/I) false-positive quickly.

Known limitation: folding Slovenian accents makes `C`/`Č` and `Z`/`Ž`
indistinguishable from text alone. Documented in README; do not "fix" by
sharpening thresholds without a real `sl-SI` ASR sample set.

## UI invariants (style.css)

- The page must **never scroll**: `html, body` and `.app-shell` use
  `overflow: hidden; overflow: clip` and `.app-shell` is exactly `height: 100dvh`.
  `clip` matters: with plain `hidden` the shell is still programmatically
  scrollable, and an input focus or an oversized feedback panel can leave
  `scrollTop > 0`, which pushes the topbar (and score) out of view. Name input
  focus uses `preventScroll: true`, and `watch(state)` resets the shell scroll.
  The score pill must stay visible on every screen.
- `.letter-card` is a flexible flex item (`flex: 1 1 auto`, 110–340 px) so it fits
  short screens; the big letter scales with `clamp(64px, min(46vw, 30vh), 245px)`.
- Height media queries at ≤700 px and ≤600 px tighten spacing; ≤560 px landscape
  hides the decorative mascot and tiny note. Adding fixed heights breaks small
  phones (320×568 is the tightest tested).
- Feedback panels have `20px 24px` padding and centred, wrapping text so long
  random phrases never touch the rounded edges; `.wrong-panel` uses a smaller
  font, and the ≤560 px landscape block compresses the icon, fonts and panel
  padding so a two-line message cannot push the topbar off-screen.
- There are **no round progress dots** in the bottom bar (they read as a scroll
  indicator). Do not reintroduce them without a new design.
- Name entry is a fixed overlay dialog (`.name-backdrop` / `.name-dialog`) with
  autofocus, Enter submits, Escape/backdrop cancels, value trimmed to 24 chars.
- Keep `viewport-fit=cover` + `env(safe-area-inset-*)` padding for notches.

## State and privacy invariants

- Score and player name live only in Vue refs. **No** localStorage, IndexedDB,
  cookies, backend, analytics or telemetry. Do not add persistence.
- Restart clears score and name; Language keeps the name; app exit clears both.
- Praise text: pick a random template from `copy.praise` and pass it through
  `fillPraise(template, playerName)` — templates use a `{name}` placeholder with
  **no comma before it** (a comma makes TTS pause unnaturally); the helper drops
  the placeholder and its leading space when there is no name. Wrong feedback
  comes from `copy.wrongFeedback` (no name). Never render `{name}` or a dangling
  comma.

## i18n

`src/data/languages.ts` defines `LanguageCode`, `LanguagePack` (label, locale,
letters, copy) and `languagePacks`. Copy holds `praise` (10 encouraging lines with
a `{name}` placeholder) and `wrongFeedback` (10 lines, spoken on a wrong answer),
both translated for every language. Adding a language requires: extend
`LanguageCode`, add the pack (letters with `char`, spoken `name`, extra `aliases`,
plus all copy keys including 10 praise + 10 wrong-feedback lines), and add an
`<option>` to the language `<select>` in `App.vue` (flags/labels are hardcoded
there). Letter names must match what the recognizer outputs for that locale; add
aliases from real transcripts, not guesses.

## CI (`.github/workflows/android-apk.yml`)

Runs on push to `main` (path-filtered) and `workflow_dispatch`:
Node 22 → Temurin JDK 21 → `android-actions/setup-android@v3` → `npm ci` →
`npm run build` → `cap add android` if missing → `cap sync` → `assembleDebug` →
upload artifact.

Two settings are load-bearing:
- `setup-android`'s `packages` input is split on **spaces**, not commas:
  `'platform-tools platforms;android-36 build-tools;36.0.0'`.
- Capacitor 8 needs **Platform 36 / Build-Tools 36**; API 35 packages fail.

## Verification

No test runner is installed. Use the smallest check that proves the change:

1. `npm run build` — typecheck + bundle. Always run before finishing.
2. Browser (`npm run dev`), for flow/layout: inject a fake recognizer before the
   app script runs, e.g.
   `window.SpeechRecognition = class { start() { … onresult({results:[[{transcript}]]}) } abort() {} }`,
   then drive Start/prompt/Restart and assert DOM state (`score-value`,
   `.correct-panel`, `.error-message`, `scrollWidth/scrollHeight` vs viewport).
   Verify at 320×568, 360×640, 412×915 and landscape 915×412.
3. Native: `emulator -avd letter36` (Pixel 6, API 36, Google Play image) or a USB
   device, then `adb install -r …` and watch
   `adb logcat -v time -s Capacitor/Console:V SpeechRecognition:V`.
   Headless emulators need `-gpu guest`; `-gpu swiftshader_indirect` composites the
   WebView blank. Speech needs the host microphone in Extended Controls.
   Inspect the live WebView via `adb forward tcp:9222 localabstract:webview_devtools_remote_<pid>`.

## Conventions and do-nots

- Keep `App.vue` the single source of game state; keep platform code in the two
  composables. No new dependencies without a clear reason (privacy-sensitive app).
- Document behaviour that is non-obvious with a short comment (timing constants,
  plugin workarounds); do not add narrative comments elsewhere.
- Commit style in history: `feat - …`, `fix - …`, `bug - …`, `chore: …`, `docs …`.
- Never commit `dist/`, `android/`, `node_modules/`, `*.log` or keystores.
- Do not commit secrets; there are none in this project today.
- When changing release identity, edit `capacitor.config.ts` (`appId`, `appName`),
  not files under `android/` — that folder is regenerated.

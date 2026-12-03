# Letter Game — Vue 3 + Vite + Capacitor

A first playable prototype of a voice-powered letter guessing game for Android.

## What is included

- Vue 3 + Vite + TypeScript.
- Capacitor 8 Android wrapper.
- Native speech recognition using `@capacitor-community/speech-recognition`.
- Native text-to-speech using `@capacitor-community/text-to-speech`.
- Browser speech APIs as a development fallback where supported.
- English, Slovenian, Bulgarian and German letter sets and locale-aware speech.
- Optional player name, entered on the start screen and used in the praise message ("Great job, Mia!"). Session-only.
- Ten random encouragement messages for correct answers and ten random "try again" messages for wrong ones, each spoken aloud, translated into all four languages.
- Letter-name aliases and conservative fuzzy matching to handle common ASR variants.
- Session-only score. No account, backend, analytics, local storage or saved game state.
- A fresh shuffled letter deck and score of zero every time the app starts; **Restart** returns to the start screen and clears the score and player name.

## Requirements

- Node.js 22.12+ recommended for current Vite/Capacitor tooling.
- npm.
- JDK 21 (required by Capacitor 8 / Android Gradle Plugin 8.13).
- Android SDK with Platform 36 and Build-Tools 36.0.0 (Capacitor 8 compiles and targets API 36).
- Android Studio with Android SDK installed for APK builds.
- A physical Android device is recommended for speech testing.

## Install and run in a browser

```bash
npm install
npm run dev
```

Open the local URL printed by Vite. Browser speech recognition support varies by browser; Chrome is recommended for a quick test. A secure context (localhost or HTTPS) is generally required for browser microphone access.

## Add Android

```bash
npm install
npx cap add android
npx cap sync android
npx cap open android
```

In Android Studio, wait for Gradle sync, select a device, then Run.

To build an APK from Android Studio:
1. Open **Build → Build Bundle(s) / APK(s) → Build APK(s)**.
2. Android Studio will show the output path when finished.

Or use the Gradle wrapper from the generated `android/` directory:

```bash
cd android
./gradlew assembleDebug
```

The debug APK is normally written to:

`android/app/build/outputs/apk/debug/app-debug.apk`

## Speech and language notes

The selected language controls both the speech recognition locale and the text-to-speech locale:

| UI language | Speech locale |
|---|---|
| English | `en-US` |
| Slovenian | `sl-SI` |
| Bulgarian | `bg-BG` |
| German | `de-DE` |

Android delegates recognition to the recognition service installed on the device. Language support, offline availability and transcription quality depend on that service and installed language packs. Text-to-speech voice availability also depends on installed Android voices.

The app requests microphone permission when the child first taps the microphone CTA. It does not record or retain audio. The recognition service may process audio according to the provider/device configuration.

### Recognition matching

`src/composables/answerMatcher.ts` normalizes transcripts and compares them against language-specific letter names and aliases. Exact matches rank highest; fuzzy matching is deliberately conservative to reduce accidental points.

Speech-to-text is probabilistic. Similar-sounding letters can still be confused, especially in short utterances or noisy rooms. For a production release, test the target device and add aliases based on real recognition results from children speaking each language.

## Privacy and data

- Score and the optional player name exist only in Vue memory.
- No localStorage, IndexedDB, cookies, database or backend is used by the app.
- Restarting from the game screen (or restarting the app) resets the score and the player name.
- No telemetry or analytics dependency is installed.
- Speech recognition is handled by the device's recognition provider; consult its privacy settings and policies.

## Project structure

```text
AGENTS.md          # repo guide for AI agents/contributors: architecture, commands, gotchas
src/
  App.vue
  main.ts
  style.css
  data/languages.ts
  composables/
    answerMatcher.ts
    speech.ts
```

## Useful commands

```bash
npm run build
npx cap sync android
npx cap open android
```

## Prototype limitations

- The initial recognition flow uses one utterance per tap, capped at 4 seconds; the UI follows the device's own listening start/stop signals.
- The letter deck shuffles and reshuffles after every complete pass; it does not persist progress.
- The app currently includes basic language-specific names and common ASR alternatives, not a trained phoneme model.
- Accents are folded when matching, so a few letter pairs that differ only by a diacritic (Slovenian C/Č and Z/Ž) cannot be told apart from the transcript alone.
- The visual mascot is CSS artwork; no external image assets are needed.
- Google Fonts is referenced for Nunito. The system font stack is used if it is unavailable.

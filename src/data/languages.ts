export type LanguageCode = 'en' | 'sl' | 'bg' | 'de'

export interface LetterEntry {
  char: string
  name: string
  aliases: string[]
}

export interface LanguagePack {
  code: LanguageCode
  label: string
  locale: string
  letters: LetterEntry[]
  copy: {
    title: string
    subtitle: string
    start: string
    prompt: string
    listening: string
    thinking: string
    correct: string
    goodJob: string
    incorrect: string
    tryAgain: string
    permission: string
    unavailable: string
    error: string
    chooseLanguage: string
    score: string
    speakAgain: string
    listenHint: string
    enterName: string
    namePrompt: string
    namePlaceholder: string
    save: string
    cancel: string
    goodJobNamed: (name: string) => string
  }
}

const letter = (char: string, name: string, ...aliases: string[]): LetterEntry => ({
  char, name, aliases: [name, ...aliases],
})

export const languagePacks: Record<LanguageCode, LanguagePack> = {
  en: {
    code: 'en', label: 'English', locale: 'en-US',
    letters: [
      letter('A', 'ay', 'a', 'eh', 'short a', 'long a', 'letter a'),
      letter('B', 'bee', 'b', 'be', 'letter b'),
      letter('C', 'see', 'sea', 'c', 'letter c'),
      letter('D', 'dee', 'd', 'letter d'),
      letter('E', 'ee', 'e', 'letter e'),
      letter('F', 'ef', 'eff', 'f', 'letter f'),
      letter('G', 'jee', 'gee', 'g', 'letter g'),
      letter('H', 'aych', 'aitch', 'h', 'letter h'),
      letter('I', 'eye', 'i', 'letter i'),
      letter('J', 'jay', 'j', 'letter j'),
      letter('K', 'kay', 'k', 'letter k'),
      letter('L', 'el', 'ell', 'l', 'letter l'),
      letter('M', 'em', 'm', 'letter m'),
      letter('N', 'en', 'n', 'letter n'),
      letter('O', 'oh', 'o', 'letter o'),
      letter('P', 'pee', 'p', 'letter p'),
      letter('Q', 'cue', 'queue', 'q', 'kyoo', 'letter q'),
      letter('R', 'ar', 'are', 'r', 'letter r'),
      letter('S', 'ess', 's', 'letter s'),
      letter('T', 'tee', 'tea', 't', 'letter t'),
      letter('U', 'you', 'yoo', 'u', 'letter u'),
      letter('V', 'vee', 'v', 'letter v'),
      letter('W', 'double you', 'double-u', 'w', 'letter w'),
      letter('X', 'ex', 'x', 'letter x'),
      letter('Y', 'why', 'y', 'letter y'),
      letter('Z', 'zee', 'zed', 'z', 'letter z'),
    ],
    copy: {
      title: 'Letter Game', subtitle: 'Let’s learn our letters!', start: 'Start',
      prompt: 'Which letter is this?', listening: 'Listening…', thinking: 'Let me hear…',
      correct: 'Correct!', goodJob: 'Good job!', incorrect: 'Not quite!',
      tryAgain: 'No, try again!', permission: 'Please allow microphone access to play.',
      unavailable: 'Speech recognition is not available on this device.',
      error: 'I didn’t catch that. Try once more!', chooseLanguage: 'Choose a language',
      score: 'Stars', speakAgain: 'Try speaking again', listenHint: 'Say the letter out loud',
      enterName: 'Enter your name', namePrompt: 'What should we call you?',
      namePlaceholder: 'Your name', save: 'Save', cancel: 'Cancel',
      goodJobNamed: (name) => `Good job, ${name}!`,
    },
  },
  sl: {
    code: 'sl', label: 'Slovenščina', locale: 'sl-SI',
    letters: [
      letter('A', 'a', 'aa', 'kratek a', 'dolgi a'),
      letter('B', 'be', 'bə', 'b'),
      letter('C', 'ce', 'c'),
      letter('Č', 'če', 'č'),
      letter('D', 'de', 'd'),
      letter('E', 'e', 'ee'),
      letter('F', 'ef', 'f'),
      letter('G', 'ge', 'g'),
      letter('H', 'ha', 'h'),
      letter('I', 'i', 'ii'),
      letter('J', 'je', 'j'),
      letter('K', 'ka', 'k'),
      letter('L', 'el', 'l'),
      letter('M', 'em', 'm'),
      letter('N', 'en', 'n'),
      letter('O', 'o', 'oo'),
      letter('P', 'pe', 'p'),
      letter('R', 'er', 'r'),
      letter('S', 'es', 's'),
      letter('Š', 'še', 'š'),
      letter('T', 'te', 't'),
      letter('U', 'u', 'uu'),
      letter('V', 've', 'v'),
      letter('Z', 'ze', 'z'),
      letter('Ž', 'že', 'ž'),
    ],
    copy: {
      title: 'Igra črk', subtitle: 'Učimo se črke!', start: 'Začni',
      prompt: 'Katera črka je to?', listening: 'Poslušam …', thinking: 'Poslušam …',
      correct: 'Pravilno!', goodJob: 'Odlično!', incorrect: 'Skoraj!',
      tryAgain: 'Ne, poskusi znova!', permission: 'Za igro dovoli dostop do mikrofona.',
      unavailable: 'Prepoznavanje govora v tej napravi ni na voljo.',
      error: 'Nisem dobro slišal. Poskusi še enkrat!', chooseLanguage: 'Izberi jezik',
      score: 'Zvezdice', speakAgain: 'Poskusi povedati še enkrat', listenHint: 'Na glas povej črko',
      enterName: 'Vnesi svoje ime', namePrompt: 'Kako ti je ime?',
      namePlaceholder: 'Tvoje ime', save: 'Shrani', cancel: 'Prekliči',
      goodJobNamed: (name) => `Odlično, ${name}!`,
    },
  },
  bg: {
    code: 'bg', label: 'Български', locale: 'bg-BG',
    letters: [
      letter('А', 'а', 'a'),
      letter('Б', 'бъ', 'бе', 'б'),
      letter('В', 'въ', 'ве', 'в'),
      letter('Г', 'гъ', 'ге', 'г'),
      letter('Д', 'дъ', 'де', 'д'),
      letter('Е', 'е'),
      letter('Ж', 'жъ', 'же', 'ж'),
      letter('З', 'зъ', 'зе', 'з'),
      letter('И', 'и'),
      letter('Й', 'и кратко', 'и кратка', 'й', 'и-кратко'),
      letter('К', 'къ', 'ка', 'к'),
      letter('Л', 'лъ', 'ел', 'л'),
      letter('М', 'мъ', 'ем', 'м'),
      letter('Н', 'нъ', 'ен', 'н'),
      letter('О', 'о'),
      letter('П', 'пъ', 'пе', 'п'),
      letter('Р', 'ръ', 'ер', 'р'),
      letter('С', 'съ', 'ес', 'с'),
      letter('Т', 'тъ', 'те', 'т'),
      letter('У', 'у'),
      letter('Ф', 'фъ', 'еф', 'ф'),
      letter('Х', 'хъ', 'ха', 'х'),
      letter('Ц', 'цъ', 'це', 'ц'),
      letter('Ч', 'чъ', 'че', 'ч'),
      letter('Ш', 'шъ', 'ша', 'ш'),
      letter('Щ', 'щъ', 'ща', 'щ'),
      letter('Ъ', 'ъ'),
      letter('Ь', 'ь', 'ер малък', 'ер-малък'),
      letter('Ю', 'ю'),
      letter('Я', 'я'),
    ],
    copy: {
      title: 'Игра с букви', subtitle: 'Да научим буквите!', start: 'Старт',
      prompt: 'Коя е тази буква?', listening: 'Слушам…', thinking: 'Слушам…',
      correct: 'Правилно!', goodJob: 'Браво!', incorrect: 'Не съвсем!',
      tryAgain: 'Не, опитай отново!', permission: 'Разреши достъп до микрофона, за да играеш.',
      unavailable: 'Разпознаването на реч не е налично на това устройство.',
      error: 'Не разбрах. Опитай отново!', chooseLanguage: 'Избери език',
      score: 'Точки', speakAgain: 'Опитай да кажеш отново', listenHint: 'Кажи буквата на глас',
      enterName: 'Въведи името си', namePrompt: 'Как се казваш?',
      namePlaceholder: 'Твоето име', save: 'Запази', cancel: 'Отказ',
      goodJobNamed: (name) => `Браво, ${name}!`,
    },
  },
  de: {
    code: 'de', label: 'Deutsch', locale: 'de-DE',
    letters: [
      letter('A', 'ah', 'a', 'kurzes a', 'langes a'),
      letter('B', 'beh', 'be', 'b'),
      letter('C', 'tseh', 'ce', 'c'),
      letter('D', 'deh', 'd'),
      letter('E', 'eh', 'e'),
      letter('F', 'eff', 'f'),
      letter('G', 'geh', 'g'),
      letter('H', 'ha', 'haa', 'h'),
      letter('I', 'ih', 'i'),
      letter('J', 'jot', 'j'),
      letter('K', 'kah', 'k'),
      letter('L', 'ell', 'el', 'l'),
      letter('M', 'emm', 'em', 'm'),
      letter('N', 'enn', 'en', 'n'),
      letter('O', 'oh', 'o'),
      letter('P', 'peh', 'p'),
      letter('Q', 'kuh', 'q'),
      letter('R', 'err', 'er', 'r'),
      letter('S', 'ess', 'es', 's'),
      letter('T', 'teh', 't'),
      letter('U', 'uh', 'u'),
      letter('V', 'fau', 'v'),
      letter('W', 'veh', 'we', 'w'),
      letter('X', 'iks', 'x'),
      letter('Y', 'ypsilon', 'üpsilon', 'y'),
      letter('Z', 'tsett', 'zett', 'z'),
      letter('Ä', 'ä', 'ae', 'äh'),
      letter('Ö', 'ö', 'oe', 'öh'),
      letter('Ü', 'ü', 'ue', 'üh'),
      letter('ẞ', 'eszett', 'eszett', 'scharfes s', 'ß'),
    ],
    copy: {
      title: 'Buchstaben-Spiel', subtitle: 'Lerne die Buchstaben!', start: 'Start',
      prompt: 'Welcher Buchstabe ist das?', listening: 'Ich höre zu …', thinking: 'Ich höre zu …',
      correct: 'Richtig!', goodJob: 'Gut gemacht!', incorrect: 'Noch nicht!',
      tryAgain: 'Nein, versuch es noch einmal!', permission: 'Bitte erlaube den Mikrofonzugriff.',
      unavailable: 'Spracherkennung ist auf diesem Gerät nicht verfügbar.',
      error: 'Das habe ich nicht verstanden. Versuch es noch einmal!', chooseLanguage: 'Sprache wählen',
      score: 'Punkte', speakAgain: 'Sprich noch einmal', listenHint: 'Sag den Buchstaben laut',
      enterName: 'Namen eingeben', namePrompt: 'Wie heißt du?',
      namePlaceholder: 'Dein Name', save: 'Speichern', cancel: 'Abbrechen',
      goodJobNamed: (name) => `Gut gemacht, ${name}!`,
    },
  },
}

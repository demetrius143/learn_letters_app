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
    incorrect: string
    praise: string[]
    wrongFeedback: string[]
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
  }
}

const letter = (char: string, name: string, ...aliases: string[]): LetterEntry => ({
  char, name, aliases: [name, ...aliases],
})

/**
 * Praise lines may contain a `{name}` placeholder. Without a name the vocative
 * is dropped cleanly ("Great job Mia!" → "Great job!"). There is deliberately no
 * comma before the name — it makes text-to-speech pause unnaturally.
 */
export function fillPraise(template: string, name: string): string {
  const trimmed = name.trim()
  if (trimmed) return template.replace(/\{name\}/g, trimmed)
  return template.replace(/\s*\{name\}/g, '').trim()
}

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
      correct: 'Correct!', incorrect: 'Not quite!',
      permission: 'Please allow microphone access to play.',
      unavailable: 'Speech recognition is not available on this device.',
      error: 'I didn’t catch that. Try once more!', chooseLanguage: 'Choose a language',
      score: 'Stars', speakAgain: 'Try speaking again', listenHint: 'Say the letter out loud',
      enterName: 'Enter your name', namePrompt: 'What should we call you?',
      namePlaceholder: 'Your name', save: 'Save', cancel: 'Cancel',
      praise: [
        'Great job {name}! You are a real genius!',
        'Wow, that was so fast {name}!',
        'Yes! You got it right {name}. Keep it going!',
        'Fantastic work {name}! That letter had no chance!',
        'Brilliant {name}! You are getting better and better!',
        'Amazing {name}! High five!',
        'Perfect {name}! You really know your letters!',
        'Superb {name}! That was a great answer!',
        'Wonderful {name}! I am so proud of you!',
        'Exactly right {name}! You are on fire!',
      ],
      wrongFeedback: [
        'That was incorrect, please try again.',
        'So close and yet so far!',
        'Nope, sorry, that was not even close.',
        'Not quite. Give it another try!',
        'Almost! You can do it.',
        'Oops, wrong letter. Try once more!',
        'That is not it, but you are learning!',
        'Good try! Let us hear it again.',
        'Not this time. One more go!',
        'Hmm, that was a different letter. Try again!',
      ],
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
      correct: 'Pravilno!', incorrect: 'Skoraj!',
      permission: 'Za igro dovoli dostop do mikrofona.',
      unavailable: 'Prepoznavanje govora v tej napravi ni na voljo.',
      error: 'Nisem dobro slišal. Poskusi še enkrat!', chooseLanguage: 'Izberi jezik',
      score: 'Zvezdice', speakAgain: 'Poskusi povedati še enkrat', listenHint: 'Na glas povej črko',
      enterName: 'Vnesi svoje ime', namePrompt: 'Kako ti je ime?',
      namePlaceholder: 'Tvoje ime', save: 'Shrani', cancel: 'Prekliči',
      praise: [
        'Odlično {name}! Pravi si genij!',
        'Vau, kako hitro {name}!',
        'Ja! Pravilno {name}. Kar tako naprej!',
        'Krasno delo {name}! Ta črka ni imela možnosti!',
        'Briljantno {name}! Vedno bolje ti gre!',
        'Neverjetno {name}! Daj petko!',
        'Popolno {name}! Črke res dobro poznaš!',
        'Super {name}! To je bil odličen odgovor!',
        'Čudovito {name}! Zelo dobro ti gre!',
        'Točno tako {name}! Kar letiš!',
      ],
      wrongFeedback: [
        'To ni bilo pravilno, poskusi znova.',
        'Tako blizu, pa vendar tako daleč!',
        'Ne, oprosti, to ni bilo niti blizu.',
        'Ne čisto. Poskusi še enkrat!',
        'Skoraj! Zmoreš.',
        'Ups, napačna črka. Poskusi ponovno!',
        'To ni prava črka, ampak se učiš!',
        'Dober poskus! Poslušajmo še enkrat.',
        'Tokrat ne. Še en poskus!',
        'Hmm, to je bila druga črka. Poskusi znova!',
      ],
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
      correct: 'Правилно!', incorrect: 'Не съвсем!',
      permission: 'Разреши достъп до микрофона, за да играеш.',
      unavailable: 'Разпознаването на реч не е налично на това устройство.',
      error: 'Не разбрах. Опитай отново!', chooseLanguage: 'Избери език',
      score: 'Точки', speakAgain: 'Опитай да кажеш отново', listenHint: 'Кажи буквата на глас',
      enterName: 'Въведи името си', namePrompt: 'Как се казваш?',
      namePlaceholder: 'Твоето име', save: 'Запази', cancel: 'Отказ',
      praise: [
        'Браво {name}! Направо си гений!',
        'Уау, колко бързо {name}!',
        'Да! Позна {name}. Продължавай така!',
        'Чудесна работа {name}! Тази буква нямаше шанс!',
        'Блестящо {name}! Справяш се все по-добре!',
        'Невероятно {name}! Дай ми пет!',
        'Перфектно {name}! Наистина знаеш буквите!',
        'Отлично {name}! Това беше страхотен отговор!',
        'Прекрасно {name}! Много се гордея с теб!',
        'Точно така {name}! Направо летиш!',
      ],
      wrongFeedback: [
        'Това не беше правилно, опитай отново.',
        'Толкова близо, а толкова далеч!',
        'Не, съжалявам, дори не беше близо.',
        'Не съвсем. Опитай още веднъж!',
        'Почти! Можеш да го направиш.',
        'Опа, грешна буква. Опитай пак!',
        'Не е това, но се учиш!',
        'Добър опит! Нека чуем отново.',
        'Този път не. Още един опит!',
        'Хм, това беше друга буква. Опитай отново!',
      ],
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
      correct: 'Richtig!', incorrect: 'Noch nicht!',
      permission: 'Bitte erlaube den Mikrofonzugriff.',
      unavailable: 'Spracherkennung ist auf diesem Gerät nicht verfügbar.',
      error: 'Das habe ich nicht verstanden. Versuch es noch einmal!', chooseLanguage: 'Sprache wählen',
      score: 'Punkte', speakAgain: 'Sprich noch einmal', listenHint: 'Sag den Buchstaben laut',
      enterName: 'Namen eingeben', namePrompt: 'Wie heißt du?',
      namePlaceholder: 'Dein Name', save: 'Speichern', cancel: 'Abbrechen',
      praise: [
        'Super {name}! Du bist ein echtes Genie!',
        'Wow, das war schnell {name}!',
        'Ja! Richtig {name}. Weiter so!',
        'Fantastische Arbeit {name}! Der Buchstabe hatte keine Chance!',
        'Brillant {name}! Du wirst immer besser!',
        'Unglaublich {name}! High five!',
        'Perfekt {name}! Du kennst deine Buchstaben wirklich!',
        'Ausgezeichnet {name}! Das war eine tolle Antwort!',
        'Wunderbar {name}! Ich bin so stolz auf dich!',
        'Genau richtig {name}! Du bist nicht zu stoppen!',
      ],
      wrongFeedback: [
        'Das war nicht richtig, versuch es noch einmal.',
        'So nah und doch so fern!',
        'Nein, sorry, das war nicht einmal knapp.',
        'Nicht ganz. Probier es noch einmal!',
        'Fast! Du schaffst das.',
        'Ups, falscher Buchstabe. Versuch es noch einmal!',
        'Das ist es nicht, aber du lernst dazu!',
        'Guter Versuch! Hör es dir noch einmal an.',
        'Diesmal nicht. Noch ein Versuch!',
        'Hmm, das war ein anderer Buchstabe. Versuch es noch einmal!',
      ],
    },
  },
}

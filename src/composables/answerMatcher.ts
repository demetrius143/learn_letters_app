import type { LanguagePack, LetterEntry } from '../data/languages'

/**
 * Normalizes ASR output without relying on exact punctuation or diacritics.
 * We keep the original Unicode letter in the target data; folding is only for
 * matching spoken letter names and their common ASR spellings.
 */
export function normalizeSpeech(value: string): string {
  return value
    .toLocaleLowerCase()
    // Preserve German umlaut identity while folding Slovenian accents.
    .replace(/ä/g, 'ae')
    .replace(/ö/g, 'oe')
    .replace(/ü/g, 'ue')
    .replace(/ß/g, 'ss')
    .normalize('NFD')
    // Fold Latin accents (č→c, é→e) but keep Cyrillic letters that are letters
    // in their own right (й, ё), which NFD also splits into base + mark.
    .replace(/(?<=[a-z])\p{Diacritic}+/gu, '')
    .normalize('NFC')
    .replace(/[’'`]/g, '')
    .replace(/[^a-zа-яё]+/giu, ' ')
    .trim()
    .replace(/\s+/g, ' ')
}

function levenshtein(a: string, b: string): number {
  const row = Array.from({ length: b.length + 1 }, (_, i) => i)
  for (let i = 1; i <= a.length; i++) {
    let previous = row[0]
    row[0] = i
    for (let j = 1; j <= b.length; j++) {
      const current = row[j]
      row[j] = Math.min(row[j] + 1, row[j - 1] + 1, previous + (a[i - 1] === b[j - 1] ? 0 : 1))
      previous = current
    }
  }
  return row[b.length]
}

function similarity(a: string, b: string): number {
  if (!a || !b) return 0
  return 1 - levenshtein(a, b) / Math.max(a.length, b.length)
}

function aliasesFor(entry: LetterEntry): string[] {
  return [...new Set([entry.char, entry.name, ...entry.aliases].map(normalizeSpeech).filter(Boolean))]
}

/**
 * Return the strongest letter candidate from a list of ASR alternatives.
 * Exact aliases win. Fuzzy matching is intentionally conservative and is
 * used only for longer spoken names, never for a one-character transcript.
 */
export function matchSpokenLetter(
  transcripts: string[],
  target: LetterEntry,
  pack: LanguagePack,
): { correct: boolean; bestGuess: string; confidence: number } {
  const targetAliases = aliasesFor(target)
  const allCandidates = pack.letters.map((entry) => ({
    entry,
    aliases: aliasesFor(entry),
  }))

  let best = { entry: pack.letters[0], score: 0, transcript: '' }

  for (const raw of transcripts) {
    const normalized = normalizeSpeech(raw)
    if (!normalized) continue
    const tokens = normalized.split(' ')
    for (const candidate of allCandidates) {
      for (const alias of candidate.aliases) {
        let score = 0
        if (normalized === alias) score = 1
        else if (alias.includes(' ') && ` ${normalized} `.includes(` ${alias} `)) score = 0.995
        else if (tokens.includes(alias)) score = 0.99
        else if (alias.length >= 2 && normalized.length >= 2) {
          const fuzzy = similarity(normalized, alias)
          if (fuzzy >= 0.78) score = fuzzy * 0.92
        }
        if (score > best.score) best = { entry: candidate.entry, score, transcript: raw }
      }
    }
  }

  const targetMatch = best.entry.char === target.char && best.score >= 0.72
  // The target-specific alias check is a second safety net for accent/phoneme variants.
  const targetAliasScore = transcripts.reduce((max, raw) => {
    const normalized = normalizeSpeech(raw)
    return Math.max(max, ...targetAliases.map((alias) =>
      normalized === alias ? 1 : (alias.length >= 2 ? similarity(normalized, alias) : 0),
    ))
  }, 0)

  const correct = targetMatch || targetAliasScore >= 0.76
  return {
    correct,
    bestGuess: best.score >= 0.72 ? best.entry.char : (targetAliasScore >= 0.76 ? target.char : ''),
    confidence: Math.max(best.score, targetAliasScore),
  }
}

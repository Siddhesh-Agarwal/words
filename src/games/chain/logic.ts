import { hashLabel, mulberry32, shuffle } from '@/core/seed'
import { SHARE_URL } from '@/core/share'
import type { ChainRound } from '@/games/chain/data'

export type RoundOutcome = 'clean' | 'hint' | 'failed'

const MAX_SCRAMBLE_ATTEMPTS = 26

/**
 * The one letter `current` holds beyond `previous`, or null when the two
 * multisets are not one-addition apart. Counts occurrences, never uses set
 * logic, so duplicate letters behave correctly.
 */
export function addedLetter(previous: string, current: string): string | null {
  if (current.length !== previous.length + 1) return null

  const counts = new Map<string, number>()
  for (const letter of previous) {
    counts.set(letter, (counts.get(letter) ?? 0) + 1)
  }

  let added: string | null = null
  for (const letter of current) {
    const remaining = counts.get(letter) ?? 0
    if (remaining > 0) {
      counts.set(letter, remaining - 1)
      continue
    }
    if (added !== null) return null
    added = letter
  }
  return added
}

/**
 * Seeded scramble of a round's letters. Rejects arrangements that spell a
 * valid answer by retrying with `${seedLabel}:${attempt}`; after
 * MAX_SCRAMBLE_ATTEMPTS it returns the last arrangement anyway (a 1-6-answer
 * round never blocks every permutation in practice).
 */
export function scrambleLetters(
  letters: string,
  seedLabel: string,
  forbidden: readonly string[],
): string {
  let label = seedLabel
  let result = letters
  for (let attempt = 0; attempt <= MAX_SCRAMBLE_ATTEMPTS; attempt += 1) {
    result = shuffle([...letters], mulberry32(hashLabel(label))).join('')
    if (!forbidden.includes(result)) return result
    label = `${seedLabel}:${attempt + 1}`
  }
  return result
}

/** Strict guess check: the hook normalizes input before calling. */
export function isValidGuess(guess: string, round: ChainRound): boolean {
  if (guess.length !== round.letters.length) return false
  if (guess !== guess.toLowerCase() || /^[a-z]+$/.test(guess) === false) {
    return false
  }
  return round.answers.includes(guess)
}

export function solvedCount(outcomes: readonly RoundOutcome[]): number {
  return outcomes.filter((outcome) => outcome !== 'failed').length
}

const OUTCOME_EMOJI: Record<RoundOutcome, string> = {
  clean: '🟩',
  hint: '🟨',
  failed: '🟥',
}

export function buildChainShare({
  puzzleNo,
  outcomes,
}: {
  puzzleNo: number
  outcomes: readonly RoundOutcome[]
}): string {
  const row = outcomes.map((outcome) => OUTCOME_EMOJI[outcome]).join('')
  return `Chain #${puzzleNo} · ${solvedCount(outcomes)}/5\n${row}\n${SHARE_URL}`
}

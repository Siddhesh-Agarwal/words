import type { ChainRound } from '@/games/chain/data'
import { isValidGuess } from '@/games/chain/logic'
import {
  applyOutcome,
  registerWrongGuess,
  type ChainState,
} from '@/games/chain/state'

export const MAX_WRONG_GUESSES = 3

export type SubmitOutcome =
  | { kind: 'incomplete'; state: ChainState; message: string }
  | { kind: 'wrong'; state: ChainState; message: string }
  | { kind: 'failed'; state: ChainState; message: string }
  | { kind: 'correct'; state: ChainState; message: string }

/**
 * The pure decision behind the Enter key. An empty or partial guess is
 * ignored — it must not burn one of the round's three guesses.
 */
export function resolveSubmit(
  guess: string,
  round: ChainRound,
  state: ChainState,
): SubmitOutcome {
  if (guess.length !== round.letters.length) {
    return {
      kind: 'incomplete',
      state,
      message: `Enter a ${round.letters.length}-letter word`,
    }
  }

  if (!isValidGuess(guess, round)) {
    const wrong = registerWrongGuess(state)

    if (wrong.wrongGuesses >= MAX_WRONG_GUESSES) {
      return {
        kind: 'failed',
        state: applyOutcome(wrong, 'failed'),
        message: `Round failed — one answer was "${round.answers[0]}"`,
      }
    }

    const left = MAX_WRONG_GUESSES - wrong.wrongGuesses
    return {
      kind: 'wrong',
      state: wrong,
      message: `Not a valid word, ${left} ${left === 1 ? 'guess' : 'guesses'} left`,
    }
  }

  const outcome = state.hintUsed ? 'hint' : 'clean'
  return {
    kind: 'correct',
    state: applyOutcome(state, outcome),
    message: `Correct, ${round.letters.length} letters`,
  }
}

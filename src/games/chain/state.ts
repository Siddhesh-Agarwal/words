import {
  browserStorage,
  readJson,
  type StorageLike,
  storageKey,
  writeJson,
} from '@/core/storage'
import { solvedCount, type RoundOutcome } from '@/games/chain/logic'

const ROUNDS_PER_CHAIN = 5
const MAX_WRONG_GUESSES = 3
const OUTCOMES: readonly string[] = ['clean', 'hint', 'failed']

export type ChainState = {
  puzzleNo: number
  /** Completed rounds; equals outcomes.length while unfinished. */
  roundIndex: number
  wrongGuesses: number
  hintUsed: boolean
  /** Current round's shuffle count; resets on advance so refreshes restore the scramble. */
  shuffleCount: number
  outcomes: RoundOutcome[]
  finished: boolean
}

export type ChainStats = {
  played: number
  solvedChains: number
  currentStreak: number
  maxStreak: number
  bestRounds: number | null
  lastPlayedPuzzleNo: number | null
}

export function createInitialState(puzzleNo: number): ChainState {
  return {
    puzzleNo,
    roundIndex: 0,
    wrongGuesses: 0,
    hintUsed: false,
    shuffleCount: 0,
    outcomes: [],
    finished: false,
  }
}

export function createInitialStats(): ChainStats {
  return {
    played: 0,
    solvedChains: 0,
    currentStreak: 0,
    maxStreak: 0,
    bestRounds: null,
    lastPlayedPuzzleNo: null,
  }
}

export function registerWrongGuess(state: ChainState): ChainState {
  return { ...state, wrongGuesses: state.wrongGuesses + 1 }
}

export function applyOutcome(
  state: ChainState,
  outcome: RoundOutcome,
): ChainState {
  const roundIndex = state.roundIndex + 1
  return {
    ...state,
    roundIndex,
    wrongGuesses: 0,
    hintUsed: false,
    shuffleCount: 0,
    outcomes: [...state.outcomes, outcome],
    finished: roundIndex === ROUNDS_PER_CHAIN,
  }
}

/**
 * Streak rule (owner decision): a day advances the streak only when all
 * five rounds are solved — a `failed` round breaks it, hints do not.
 */
export function recordResult(
  stats: ChainStats,
  puzzleNo: number,
  outcomes: readonly RoundOutcome[],
): ChainStats {
  if (stats.lastPlayedPuzzleNo === puzzleNo) return stats

  const won = outcomes.every((outcome) => outcome !== 'failed')
  const rounds = solvedCount(outcomes)
  const continues = stats.lastPlayedPuzzleNo === puzzleNo - 1
  const currentStreak = won ? (continues ? stats.currentStreak + 1 : 1) : 0

  return {
    played: stats.played + 1,
    solvedChains: stats.solvedChains + (won ? 1 : 0),
    currentStreak,
    maxStreak: Math.max(stats.maxStreak, currentStreak),
    bestRounds:
      stats.bestRounds === null ? rounds : Math.max(stats.bestRounds, rounds),
    lastPlayedPuzzleNo: puzzleNo,
  }
}

function isChainState(value: unknown, puzzleNo: number): value is ChainState {
  if (typeof value !== 'object' || value === null) return false
  const state = value as Partial<ChainState>
  const { roundIndex, wrongGuesses, shuffleCount, outcomes } = state

  if (state.puzzleNo !== puzzleNo) return false
  if (typeof state.hintUsed !== 'boolean') return false
  if (typeof state.finished !== 'boolean') return false
  if (typeof roundIndex !== 'number' || !Number.isInteger(roundIndex)) {
    return false
  }
  if (roundIndex < 0 || roundIndex > ROUNDS_PER_CHAIN) return false
  if (
    typeof wrongGuesses !== 'number' ||
    !Number.isInteger(wrongGuesses) ||
    wrongGuesses < 0 ||
    wrongGuesses > MAX_WRONG_GUESSES
  ) {
    return false
  }
  if (
    typeof shuffleCount !== 'number' ||
    !Number.isInteger(shuffleCount) ||
    shuffleCount < 0
  ) {
    return false
  }
  if (Array.isArray(outcomes) === false) return false
  if (outcomes.length !== roundIndex) return false
  if (outcomes.some((outcome) => OUTCOMES.includes(outcome) === false)) {
    return false
  }
  return state.finished === (roundIndex === ROUNDS_PER_CHAIN)
}

function isChainStats(value: unknown): value is ChainStats {
  if (typeof value !== 'object' || value === null) return false
  const stats = value as Partial<ChainStats>

  const integer = (candidate: unknown) =>
    typeof candidate === 'number' && Number.isInteger(candidate)

  return (
    integer(stats.played) &&
    integer(stats.solvedChains) &&
    integer(stats.currentStreak) &&
    integer(stats.maxStreak) &&
    (stats.bestRounds === null || integer(stats.bestRounds)) &&
    (stats.lastPlayedPuzzleNo === null || integer(stats.lastPlayedPuzzleNo))
  )
}

export function loadState(
  puzzleNo: number,
  storage: StorageLike | null = browserStorage(),
): ChainState {
  const raw = readJson<unknown>(storage, storageKey('chain', 'state'))
  return isChainState(raw, puzzleNo) ? raw : createInitialState(puzzleNo)
}

export function saveState(
  state: ChainState,
  storage: StorageLike | null = browserStorage(),
): boolean {
  return writeJson(storage, storageKey('chain', 'state'), state)
}

export function loadStats(
  storage: StorageLike | null = browserStorage(),
): ChainStats {
  const raw = readJson<unknown>(storage, storageKey('chain', 'stats'))
  return isChainStats(raw) ? raw : createInitialStats()
}

export function saveStats(
  stats: ChainStats,
  storage: StorageLike | null = browserStorage(),
): boolean {
  return writeJson(storage, storageKey('chain', 'stats'), stats)
}

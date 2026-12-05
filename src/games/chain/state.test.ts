import { describe, expect, it } from 'vitest'
import { type StorageLike, storageKey } from '@/core/storage'
import {
  applyOutcome,
  createInitialStats,
  createInitialState,
  type ChainState,
  type ChainStats,
  loadState,
  loadStats,
  recordResult,
  registerWrongGuess,
  saveState,
  saveStats,
} from '@/games/chain/state'

const STATE_KEY = storageKey('chain', 'state')
const STATS_KEY = storageKey('chain', 'stats')

function memoryStorage(): StorageLike {
  const data = new Map<string, string>()
  return {
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => data.set(key, value),
    removeItem: (key) => data.delete(key),
  }
}

const ALL_SOLVED: ChainState['outcomes'] = [
  'clean',
  'clean',
  'hint',
  'clean',
  'clean',
]

describe('chain state', () => {
  it('starts a fresh chain', () => {
    expect(createInitialState(5)).toEqual({
      puzzleNo: 5,
      roundIndex: 0,
      wrongGuesses: 0,
      hintUsed: false,
      shuffleCount: 0,
      outcomes: [],
      finished: false,
    })
  })

  it('counts wrong guesses', () => {
    expect(registerWrongGuess(createInitialState(0)).wrongGuesses).toBe(1)
  })

  it('advances rounds and resets per-round counters on an outcome', () => {
    const state = registerWrongGuess(createInitialState(0))
    const next = applyOutcome(state, 'hint')

    expect(next.roundIndex).toBe(1)
    expect(next.wrongGuesses).toBe(0)
    expect(next.hintUsed).toBe(false)
    expect(next.shuffleCount).toBe(0)
    expect(next.outcomes).toEqual(['hint'])
    expect(next.finished).toBe(false)
  })

  it('finishes after five outcomes', () => {
    let state = createInitialState(0)
    for (let round = 0; round < 5; round += 1) {
      state = applyOutcome(state, 'clean')
    }

    expect(state.finished).toBe(true)
    expect(state.roundIndex).toBe(5)
    expect(state.outcomes).toHaveLength(5)
  })

  it('round-trips through storage', () => {
    const storage = memoryStorage()
    const state = applyOutcome(
      registerWrongGuess(createInitialState(3)),
      'clean',
    )

    saveState(state, storage)
    expect(loadState(3, storage)).toEqual(state)
  })

  it('discards state saved for a different puzzle', () => {
    const storage = memoryStorage()
    saveState(createInitialState(4), storage)

    expect(loadState(5, storage)).toEqual(createInitialState(5))
  })

  it('discards corrupt state', () => {
    const storage = memoryStorage()
    const valid = applyOutcome(createInitialState(0), 'clean')

    const corrupt: Record<string, unknown>[] = [
      '{not json',
      null,
      { ...valid, roundIndex: 7 },
      { ...valid, wrongGuesses: 9 },
      { ...valid, shuffleCount: -1 },
      { ...valid, hintUsed: 'yes' },
      { ...valid, outcomes: ['clean', 'banana'] },
      { ...valid, outcomes: ['clean', 'clean'], roundIndex: 1 },
      { ...valid, finished: true, roundIndex: 1 },
      ['not', 'an', 'object'],
    ]

    for (const value of corrupt) {
      storage.setItem(STATE_KEY, JSON.stringify(value))
      expect(loadState(0, storage)).toEqual(createInitialState(0))
    }
  })

  it('returns fresh state when storage is unavailable', () => {
    expect(loadState(0, null)).toEqual(createInitialState(0))
  })
})

describe('chain stats', () => {
  it('starts empty', () => {
    expect(createInitialStats()).toEqual({
      played: 0,
      solvedChains: 0,
      currentStreak: 0,
      maxStreak: 0,
      bestRounds: null,
      lastPlayedPuzzleNo: null,
    })
  })

  it('advances the streak only when all five rounds are solved', () => {
    const first = recordResult(createInitialStats(), 5, ALL_SOLVED)
    expect(first.currentStreak).toBe(1)
    expect(first.played).toBe(1)
    expect(first.solvedChains).toBe(1)
    expect(first.bestRounds).toBe(5)

    const second = recordResult(first, 6, [
      'clean',
      'clean',
      'clean',
      'clean',
      'failed',
    ])
    expect(second.currentStreak).toBe(0)
    expect(second.played).toBe(2)
    expect(second.solvedChains).toBe(1)
    expect(second.bestRounds).toBe(5)
    expect(second.lastPlayedPuzzleNo).toBe(6)
  })

  it('continues a streak across hint-solved days', () => {
    const first = recordResult(createInitialStats(), 5, ALL_SOLVED)
    const second = recordResult(first, 6, [
      'hint',
      'hint',
      'hint',
      'hint',
      'hint',
    ])
    expect(second.currentStreak).toBe(2)
    expect(second.solvedChains).toBe(2)
  })

  it('resets the streak after a missed day', () => {
    const first = recordResult(createInitialStats(), 5, ALL_SOLVED)
    const third = recordResult(first, 7, ALL_SOLVED)
    expect(third.currentStreak).toBe(1)
    expect(third.maxStreak).toBe(1)
  })

  it('records a played day even when fully failed', () => {
    const stats = recordResult(createInitialStats(), 5, [
      'failed',
      'failed',
      'failed',
      'failed',
      'failed',
    ])
    expect(stats.played).toBe(1)
    expect(stats.solvedChains).toBe(0)
    expect(stats.currentStreak).toBe(0)
    expect(stats.bestRounds).toBe(0)
  })

  it('ignores a duplicate result for the same day', () => {
    const first = recordResult(createInitialStats(), 5, ALL_SOLVED)
    const again = recordResult(first, 5, ALL_SOLVED)
    expect(again).toBe(first)
  })

  it('round-trips and discards corrupt stats', () => {
    const storage = memoryStorage()
    const stats = recordResult(createInitialStats(), 5, ALL_SOLVED)
    saveStats(stats, storage)
    expect(loadStats(storage)).toEqual(stats)

    storage.setItem(STATS_KEY, '{"played": "lots"}')
    expect(loadStats(storage)).toEqual(createInitialStats())

    expect(loadStats(null)).toEqual(createInitialStats())
  })
})

describe('chain stats types', () => {
  it('keeps the stats shape narrow', () => {
    const stats: ChainStats = createInitialStats()
    expect(stats.bestRounds).toBeNull()
  })
})

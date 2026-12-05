import { beforeEach, describe, expect, it } from 'vitest'
import { createInitialStats } from '@/games/chain/state'
import {
  chainStatsStore,
  recordChainResult,
} from '@/games/chain/stats-store'

const ALL_SOLVED = [
  'clean',
  'clean',
  'hint',
  'clean',
  'clean',
] as const

beforeEach(() => {
  chainStatsStore.setState(() => createInitialStats())
})

describe('chain stats store', () => {
  it('records a fully solved chain', () => {
    recordChainResult(0, ALL_SOLVED)

    expect(chainStatsStore.state).toMatchObject({
      played: 1,
      solvedChains: 1,
      currentStreak: 1,
      bestRounds: 5,
      lastPlayedPuzzleNo: 0,
    })
  })

  it('does not record the same puzzle twice', () => {
    recordChainResult(0, ALL_SOLVED)
    recordChainResult(0, ALL_SOLVED)

    expect(chainStatsStore.state.played).toBe(1)
  })

  it('breaks the streak on a failed round', () => {
    recordChainResult(0, ALL_SOLVED)
    recordChainResult(1, ['clean', 'clean', 'clean', 'clean', 'failed'])

    expect(chainStatsStore.state.currentStreak).toBe(0)
    expect(chainStatsStore.state.solvedChains).toBe(1)
  })
})

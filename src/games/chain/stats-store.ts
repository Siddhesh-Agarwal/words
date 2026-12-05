import { Store } from '@tanstack/store'
import type { RoundOutcome } from '@/games/chain/logic'
import {
  type ChainStats,
  loadStats,
  recordResult,
  saveStats,
} from '@/games/chain/state'

export const chainStatsStore = new Store<ChainStats>(loadStats())

chainStatsStore.subscribe(() => {
  saveStats(chainStatsStore.state)
})

export function recordChainResult(
  puzzleNo: number,
  outcomes: readonly RoundOutcome[],
): void {
  const current = chainStatsStore.state
  const next = recordResult(current, puzzleNo, outcomes)
  if (next !== current) {
    chainStatsStore.setState(() => next)
  }
}

export type ChainRound = {
  letters: string
  answers: string[]
}

export type Chain = {
  rounds: ChainRound[]
}

/** Days in the committed schedule; `src/data/anagram-chains.json` must match. */
export const CHAIN_COUNT = 1000

let chainsPromise: Promise<Chain[]> | null = null

function loadChains(): Promise<Chain[]> {
  chainsPromise ??= import('@/data/anagram-chains.json').then(
    (module) => module.default as Chain[],
  )
  return chainsPromise
}

/** Today's chain; indexes the schedule directly (no modulo wraparound). */
export async function loadChain(puzzleNo: number): Promise<Chain> {
  if (!Number.isInteger(puzzleNo) || puzzleNo < 0 || puzzleNo >= CHAIN_COUNT) {
    throw new Error('Puzzle is outside the chain schedule')
  }

  const chains = await loadChains()
  const chain = chains[puzzleNo]
  if (!chain) {
    throw new Error('Puzzle is outside the chain schedule')
  }
  return chain
}

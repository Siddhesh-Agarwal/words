import { describe, expect, it } from 'vitest'
import chainsJson from '@/data/anagram-chains.json'
import { CHAIN_COUNT, type Chain } from '@/games/chain/data'
import { addedLetter } from '@/games/chain/logic'

const chains = chainsJson as Chain[]

const signature = (word: string) => [...word].sort().join('')

describe('Anagram chain data', () => {
  it('commits exactly the scheduled number of chains', () => {
    expect(chains).toHaveLength(CHAIN_COUNT)
  })

  it('gives every chain five rounds of growing length', () => {
    for (const chain of chains) {
      expect(chain.rounds).toHaveLength(5)
      chain.rounds.forEach((round, index) => {
        expect(round.letters).toHaveLength(4 + index)
      })
    }
  })

  it('keeps letters sorted and answers anagrammatic, sorted, and 1-6 per round', () => {
    for (const chain of chains) {
      for (const round of chain.rounds) {
        expect(signature(round.letters)).toBe(round.letters)
        expect(round.answers.length).toBeGreaterThanOrEqual(1)
        expect(round.answers.length).toBeLessThanOrEqual(6)
        expect(round.answers).toEqual([...round.answers].sort())
        for (const answer of round.answers) {
          expect(signature(answer)).toBe(round.letters)
        }
      }
    }
  })

  it('adds exactly one letter between consecutive rounds', () => {
    for (const chain of chains) {
      chain.rounds.forEach((round, index) => {
        if (index === 0) return
        const previous = chain.rounds[index - 1].letters
        expect(addedLetter(previous, round.letters)).not.toBeNull()
      })
    }
  })

  it('never repeats a chain or a start signature', () => {
    const chainKeys = new Set(
      chains.map((chain) => chain.rounds.map((round) => round.letters).join(' ')),
    )
    expect(chainKeys.size).toBe(chains.length)

    const starts = new Set(chains.map((chain) => chain.rounds[0].letters))
    expect(starts.size).toBe(chains.length)
  })
})

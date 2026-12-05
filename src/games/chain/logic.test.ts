import { describe, expect, it } from 'vitest'
import type { ChainRound } from '@/games/chain/data'
import {
  addedLetter,
  buildChainShare,
  isValidGuess,
  scrambleLetters,
  solvedCount,
} from '@/games/chain/logic'

const ROUND: ChainRound = {
  letters: 'aert',
  answers: ['rate', 'tare', 'tear'],
}

describe('addedLetter', () => {
  it('reports the single added letter', () => {
    expect(addedLetter('aert', 'aerst')).toBe('s')
    expect(addedLetter('opst', 'opstz')).toBe('z')
  })

  it('counts duplicate letters', () => {
    expect(addedLetter('opst', 'opstt')).toBe('t')
  })

  it('rejects other shapes', () => {
    expect(addedLetter('aert', 'aert')).toBeNull()
    expect(addedLetter('aert', 'aers')).toBeNull()
    expect(addedLetter('aert', 'aerss')).toBeNull()
    expect(addedLetter('aert', 'aerstuv')).toBeNull()
  })
})

describe('scrambleLetters', () => {
  it('is deterministic for a seed label', () => {
    const first = scrambleLetters('aert', 'chain:1:0:0', ROUND.answers)
    const second = scrambleLetters('aert', 'chain:1:0:0', ROUND.answers)
    expect(first).toBe(second)
  })

  it('produces a permutation of the letters', () => {
    const result = scrambleLetters('aderst', 'chain:1:2:0', ['stared'])
    expect([...result].sort().join('')).toBe('aderst')
  })

  it('never spells a valid answer', () => {
    expect(scrambleLetters('ab', 'label', ['ab'])).toBe('ba')
  })

  it('still returns a permutation when every arrangement is an answer', () => {
    const result = scrambleLetters('ab', 'label', ['ab', 'ba'])
    expect([...result].sort().join('')).toBe('ab')
  })
})

describe('isValidGuess', () => {
  it('accepts any listed anagram', () => {
    expect(isValidGuess('tear', ROUND)).toBe(true)
    expect(isValidGuess('rate', ROUND)).toBe(true)
  })

  it('rejects non-lowercase, non-letters, wrong lengths, and unknown words', () => {
    expect(isValidGuess('TARE', ROUND)).toBe(false)
    expect(isValidGuess('ta er', ROUND)).toBe(false)
    expect(isValidGuess('rates', ROUND)).toBe(false)
    expect(isValidGuess('note', ROUND)).toBe(false)
  })
})

describe('solvedCount', () => {
  it('counts clean and hint as solved', () => {
    expect(
      solvedCount(['clean', 'hint', 'failed', 'clean', 'failed']),
    ).toBe(3)
    expect(solvedCount([])).toBe(0)
  })
})

describe('buildChainShare', () => {
  it('reports a fully clean chain', () => {
    expect(
      buildChainShare({
        puzzleNo: 12,
        outcomes: ['clean', 'clean', 'clean', 'clean', 'clean'],
      }),
    ).toBe('Chain #12 · 5/5\n🟩🟩🟩🟩🟩\nwords.siddhesh.cc')
  })

  it('counts hint solves and failures separately', () => {
    expect(
      buildChainShare({
        puzzleNo: 12,
        outcomes: ['clean', 'clean', 'hint', 'clean', 'failed'],
      }),
    ).toBe('Chain #12 · 4/5\n🟩🟩🟨🟩🟥\nwords.siddhesh.cc')
  })

  it('reports a fully failed chain', () => {
    expect(
      buildChainShare({
        puzzleNo: 12,
        outcomes: ['failed', 'failed', 'failed', 'failed', 'failed'],
      }),
    ).toBe('Chain #12 · 0/5\n🟥🟥🟥🟥🟥\nwords.siddhesh.cc')
  })
})

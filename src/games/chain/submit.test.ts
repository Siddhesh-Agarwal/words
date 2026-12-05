import { describe, expect, it } from 'vitest'
import type { ChainRound } from '@/games/chain/data'
import { createInitialState } from '@/games/chain/state'
import { resolveSubmit } from '@/games/chain/submit'

const ROUND: ChainRound = {
  letters: 'aert',
  answers: ['rate', 'tare', 'tear'],
}

describe('resolveSubmit', () => {
  it('does not burn a guess on an empty or partial guess', () => {
    const state = createInitialState(0)

    const empty = resolveSubmit('', ROUND, state)
    expect(empty.kind).toBe('incomplete')
    expect(empty.message).toBe('Enter a 4-letter word')
    expect(empty.state).toBe(state)

    const partial = resolveSubmit('te', ROUND, state)
    expect(partial.kind).toBe('incomplete')
    expect(partial.state).toBe(state)

    // The counter is untouched by the ignored submits.
    const wrong = resolveSubmit('toes', ROUND, state)
    expect(wrong.kind).toBe('wrong')
    expect(wrong.state.wrongGuesses).toBe(1)
    expect(wrong.message).toBe('Not a valid word, 2 guesses left')
  })

  it('pluralizes the last guess', () => {
    const once = resolveSubmit('toes', ROUND, createInitialState(0))
    const twice = resolveSubmit('toes', ROUND, once.state)
    expect(twice.kind).toBe('wrong')
    expect(twice.state.wrongGuesses).toBe(2)
    expect(twice.message).toBe('Not a valid word, 1 guess left')
  })

  it('fails the round on the third wrong guess and advances', () => {
    let state = createInitialState(0)
    state = resolveSubmit('toes', ROUND, state).state
    state = resolveSubmit('toes', ROUND, state).state

    const third = resolveSubmit('toes', ROUND, state)
    expect(third.kind).toBe('failed')
    expect(third.state.roundIndex).toBe(1)
    expect(third.state.outcomes).toEqual(['failed'])
    expect(third.state.wrongGuesses).toBe(0)
    expect(third.message).toBe('Round failed — one answer was "rate"')
  })

  it('marks a clean round', () => {
    const result = resolveSubmit('tear', ROUND, createInitialState(0))
    expect(result.kind).toBe('correct')
    expect(result.state.outcomes).toEqual(['clean'])
    expect(result.state.hintUsed).toBe(false)
    expect(result.message).toBe('Correct, 4 letters')
  })

  it('marks a hint-solved round', () => {
    const hinted = { ...createInitialState(0), hintUsed: true }
    const result = resolveSubmit('tear', ROUND, hinted)
    expect(result.kind).toBe('correct')
    expect(result.state.outcomes).toEqual(['hint'])
  })
})

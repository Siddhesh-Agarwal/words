import { describe, expect, it } from 'vitest'
import {
  EPOCHS,
  type GameId,
  parsePuzzleOverride,
  puzzleNumberFor,
  puzzleWeekday,
  resolvePuzzleNumber,
} from '@/core/date'

describe('puzzle dates', () => {
  it('starts each game at its own epoch', () => {
    for (const game of Object.keys(EPOCHS) as GameId[]) {
      const [year, month, day] = EPOCHS[game].split('-').map(Number)
      expect(
        puzzleNumberFor(game, new Date(Date.UTC(year, month - 1, day, 12))),
      ).toBe(0)
      expect(
        puzzleNumberFor(
          game,
          new Date(Date.UTC(year, month - 1, day + 1, 0, 0, 1)),
        ),
      ).toBe(1)
      expect(
        puzzleNumberFor(
          game,
          new Date(Date.UTC(year, month - 1, day - 1, 23, 59)),
        ),
      ).toBe(-1)
    }
  })

  it('flips at 00:00 UTC', () => {
    const [year, month, day] = EPOCHS.wordle.split('-').map(Number)
    expect(
      puzzleNumberFor(
        'wordle',
        new Date(Date.UTC(year, month - 1, day - 1, 23, 59, 59)),
      ),
    ).toBe(-1)
    expect(
      puzzleNumberFor('wordle', new Date(Date.UTC(year, month - 1, day))),
    ).toBe(0)
  })

  it('maps puzzle numbers to Monday-first weekdays', () => {
    const [year, month, day] = EPOCHS.wordle.split('-').map(Number)
    const epochWeekday =
      (new Date(Date.UTC(year, month - 1, day)).getUTCDay() + 6) % 7
    for (let offset = 0; offset < 7; offset += 1) {
      expect(puzzleWeekday('wordle', offset)).toBe((epochWeekday + offset) % 7)
    }
  })

  it('maps puzzle 0 to the epoch day', () => {
    for (const game of Object.keys(EPOCHS) as GameId[]) {
      const [year, month, day] = EPOCHS[game].split('-').map(Number)
      const epochWeekday =
        (new Date(Date.UTC(year, month - 1, day)).getUTCDay() + 6) % 7
      expect(puzzleWeekday(game, 0)).toBe(epochWeekday)
      expect(puzzleWeekday(game, 1)).toBe((epochWeekday + 1) % 7)
    }
  })

  it('agrees with the date-to-puzzle-number mapping', () => {
    const [year, month, day] = EPOCHS.wordle.split('-').map(Number)
    const date = new Date(Date.UTC(year, month - 1, day + 7))
    expect(puzzleNumberFor('wordle', date)).toBe(7)
    expect(puzzleWeekday('wordle', 7)).toBe(puzzleWeekday('wordle', 0))
  })

  it('starts the chain at its own launch epoch', () => {
    expect(
      puzzleNumberFor('chain', new Date(Date.UTC(2026, 10, 24, 23, 59))),
    ).toBe(-1)
    expect(
      puzzleNumberFor('chain', new Date(Date.UTC(2026, 10, 25))),
    ).toBe(0)
    expect(
      puzzleNumberFor('chain', new Date(Date.UTC(2026, 11, 5))),
    ).toBe(10)
  })

  it('parses valid dev overrides', () => {
    expect(parsePuzzleOverride('?puzzle=12')).toBe(12)
    expect(parsePuzzleOverride('?puzzle=0')).toBe(0)
    expect(parsePuzzleOverride('?puzzle=-1')).toBeNull()
    expect(parsePuzzleOverride('?puzzle=abc')).toBeNull()
    expect(parsePuzzleOverride('?foo=1')).toBeNull()
  })

  it('applies the override only when allowed', () => {
    const now = new Date(Date.UTC(2026, 10, 20))
    expect(
      resolvePuzzleNumber('wordle', {
        now,
        search: '?puzzle=12',
        allowOverride: true,
      }),
    ).toBe(12)
    expect(
      resolvePuzzleNumber('wordle', {
        now,
        search: '?puzzle=12',
        allowOverride: false,
      }),
    ).toBe(puzzleNumberFor('wordle', now))
  })
})

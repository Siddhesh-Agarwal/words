import { describe, expect, it } from 'vitest'
import { EPOCHS, type GameId } from '@/core/date'
import {
  canonicalUrlFor,
  normalizePath,
  PAGE_PATHS,
  pageMetaFor,
  SITE_URL,
} from '@/core/seo'

describe('seo paths', () => {
  it('normalizes trailing slashes, duplicate separators, query, and hash', () => {
    const cases: [string, string][] = [
      ['/', '/'],
      ['', '/'],
      ['game/wordle', '/game/wordle'],
      ['/game/wordle/', '/game/wordle'],
      ['//game//wordle', '/game/wordle'],
      ['/game/wordle?puzzle=42', '/game/wordle'],
      ['/game/wordle#board', '/game/wordle'],
    ]

    for (const [input, expected] of cases) {
      expect(normalizePath(input)).toBe(expected)
    }
  })

  it('builds canonicals against the site origin', () => {
    expect(canonicalUrlFor('/')).toBe(`${SITE_URL}/`)
    expect(canonicalUrlFor('/game/word-ladder/')).toBe(
      `${SITE_URL}/game/word-ladder`,
    )
  })
})

describe('page metadata', () => {
  it('indexes every page the app serves', () => {
    expect(PAGE_PATHS).toContain('/')

    for (const game of Object.keys(EPOCHS) as GameId[]) {
      const meta = pageMetaFor(`/game/${game}`)
      expect(meta.noindex).toBe(false)
      expect(meta.canonical).toBe(`${SITE_URL}/game/${game}`)
      expect(meta.title.length).toBeGreaterThan(0)
      expect(meta.description.length).toBeGreaterThan(0)
    }
  })

  it('gives every indexed page its own title', () => {
    const titles = PAGE_PATHS.map((path) => pageMetaFor(path).title)
    expect(new Set(titles).size).toBe(titles.length)
  })

  it('marks unknown paths as noindex but keeps their canonical', () => {
    const meta = pageMetaFor('/game/not-a-game?puzzle=3')
    expect(meta.noindex).toBe(true)
    expect(meta.canonical).toBe(`${SITE_URL}/game/not-a-game`)
  })
})

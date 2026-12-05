import type { GameId } from '@/core/date'

export const SITE_URL = 'https://words.siddhesh.cc'

export type PageMeta = {
  title: string
  description: string
  canonical: string
  noindex: boolean
}

type PageCopy = {
  title: string
  description: string
}

const NOT_FOUND_TITLE = 'Page not found — words'

const HOME_COPY: PageCopy = {
  title: 'words — daily Wordle, Word Ladder, Cryptogram & Anagram Chain',
  description:
    'Four daily word puzzles — Wordle, Word Ladder, Cryptogram, and Anagram Chain. The same puzzles for everyone, reset at 00:00 UTC.',
}

// Keyed by GameId so adding a game fails to compile until it has page copy.
const GAME_COPY = {
  wordle: {
    title: 'Daily Wordle — words',
    description:
      'Guess the five-letter word in six tries. The same puzzle for everyone, reset at 00:00 UTC.',
  },
  'word-ladder': {
    title: 'Daily Word Ladder — words',
    description:
      'Change one letter at a time to turn the start word into the end word. The same ladder for everyone, every day.',
  },
  cryptogram: {
    title: 'Daily Cryptogram — words',
    description:
      'Crack a substitution cipher to reveal a quote, proverb, or line of code. A new cryptogram every day.',
  },
  chain: {
    title: 'Daily Anagram Chain — words',
    description:
      'Rearrange the letters, then solve again with one more letter each round. A new chain every day.',
  },
} as const satisfies Record<GameId, PageCopy>

const GAME_PATHS = Object.entries(GAME_COPY).map(([game, copy]) => [
  `/game/${game}`,
  copy,
]) as [string, PageCopy][]

const PAGES: Record<string, PageCopy> = {
  '/': HOME_COPY,
  ...Object.fromEntries(GAME_PATHS),
}

/** Paths that exist in the app and should be indexed. */
export const PAGE_PATHS: readonly string[] = Object.keys(PAGES)

/** Collapses empty segments and drops query/hash so `?puzzle=3` never leaks into a canonical URL. */
export function normalizePath(pathname: string): string {
  const [pathOnly = '/'] = pathname.split(/[?#]/)
  const segments = pathOnly.split('/').filter((segment) => segment.length > 0)
  return segments.length === 0 ? '/' : `/${segments.join('/')}`
}

export function canonicalUrlFor(pathname: string): string {
  const path = normalizePath(pathname)
  return path === '/' ? `${SITE_URL}/` : `${SITE_URL}${path}`
}

/**
 * Metadata for a pathname. Unknown paths are marked `noindex` because SPA
 * fallback serves them with a 200 status, which would otherwise be indexed as
 * duplicate content.
 */
export function pageMetaFor(pathname: string): PageMeta {
  const path = normalizePath(pathname)
  const copy = PAGES[path]

  if (copy === undefined) {
    return {
      title: NOT_FOUND_TITLE,
      description:
        'That page does not exist. Wordle, Word Ladder, Cryptogram, and Anagram Chain are waiting on the home page.',
      canonical: canonicalUrlFor(path),
      noindex: true,
    }
  }

  return {
    title: copy.title,
    description: copy.description,
    canonical: canonicalUrlFor(path),
    noindex: false,
  }
}

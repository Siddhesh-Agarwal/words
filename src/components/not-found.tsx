import { Link } from '@tanstack/react-router'
import { GameCard } from '@/components/game-card'
import { Button, buttonVariants } from '@/components/ui/button'
import {
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'

const GAMES = [
  { to: '/game/wordle', label: 'Wordle' },
  { to: '/game/word-ladder', label: 'Word Ladder' },
  { to: '/game/cryptogram', label: 'Cryptogram' },
] as const

export function NotFound() {
  return (
    <GameCard>
      <CardHeader>
        <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-muted-foreground">
          Error 404
        </p>
        <CardTitle role="heading" aria-level={1}>
          This page isn't in the puzzle book
        </CardTitle>
        <CardDescription>
          The address you followed doesn't lead to a puzzle. The three daily
          games are still where you left them.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-2">
        <Button asChild className="w-fit">
          <Link to="/">Back to today's puzzles</Link>
        </Button>
        <nav aria-label="Games" className="flex flex-wrap items-center gap-1">
          {GAMES.map((game) => (
            <Link
              key={game.to}
              to={game.to}
              className={buttonVariants({ variant: 'ghost', size: 'sm' })}
            >
              {game.label}
            </Link>
          ))}
        </nav>
      </CardContent>
    </GameCard>
  )
}

import {
  DeleteIcon,
  LightbulbIcon,
  Share2Icon,
  ShuffleIcon,
} from 'lucide-react'
import { useEffect } from 'react'
import { cn } from 'cn'
import { GameCard } from '@/components/game-card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import { HelpDialog } from '@/games/chain/components/help-dialog'
import { LetterRow } from '@/games/chain/components/letter-row'
import { ProgressStrip } from '@/games/chain/components/progress-strip'
import { ResultsPanel } from '@/games/chain/components/results-panel'
import { StatsDialog } from '@/games/chain/components/stats-dialog'
import { useChainGame } from '@/games/chain/use-chain-game'
import { MAX_WRONG_GUESSES } from '@/games/chain/submit'

const SLOT_KEYS = [
  'slot-0',
  'slot-1',
  'slot-2',
  'slot-3',
  'slot-4',
  'slot-5',
  'slot-6',
  'slot-7',
]

export function ChainPage() {
  const game = useChainGame()

  useEffect(() => {
    if (!game.launchReady || game.state?.finished) return

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return
      const active = document.activeElement
      if (active?.closest('[role="dialog"]')) return

      if (event.key === 'Backspace') {
        event.preventDefault()
        game.handleInput(game.guess.slice(0, -1))
        return
      }
      if (event.key === 'Enter') {
        // A focused control keeps its own Enter activation.
        const active = document.activeElement
        if (
          active instanceof HTMLElement &&
          active.closest('button, a, input, select, textarea')
        ) {
          return
        }
        event.preventDefault()
        game.submit()
        return
      }
      if (event.key.length === 1 && /[a-z]/i.test(event.key)) {
        event.preventDefault()
        game.handleInput(game.guess + event.key)
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [game])

  if (game.exhausted) {
    return (
      <GameCard>
        <CardHeader>
          <CardTitle role="heading" aria-level={1}>
            Anagram Chain
          </CardTitle>
          <CardDescription>The chain schedule is complete.</CardDescription>
        </CardHeader>
      </GameCard>
    )
  }

  if (!game.launchReady) {
    return (
      <GameCard>
        <CardHeader>
          <CardTitle role="heading" aria-level={1}>
            Anagram Chain
          </CardTitle>
          <CardDescription>The first chain starts soon.</CardDescription>
        </CardHeader>
      </GameCard>
    )
  }

  if (game.error) {
    return (
      <GameCard>
        <CardHeader>
          <CardTitle role="heading" aria-level={1}>
            Anagram Chain
          </CardTitle>
          <CardDescription>{game.error}</CardDescription>
        </CardHeader>
      </GameCard>
    )
  }

  if (game.loading || !game.chain || !game.state) {
    return (
      <GameCard>
        <CardHeader>
          <CardTitle role="heading" aria-level={1}>
            Anagram Chain
          </CardTitle>
          <CardDescription>Loading today's chain…</CardDescription>
        </CardHeader>
      </GameCard>
    )
  }

  const state = game.state
  const finished = state.finished
  const roundLength = finished
    ? 0
    : game.chain.rounds[state.roundIndex].letters.length

  const header = (
    <CardHeader>
      <CardTitle role="heading" aria-level={1}>
        Anagram Chain
      </CardTitle>
      <CardDescription className="font-mono text-[11px] uppercase tracking-[0.2em]">
        Puzzle #{game.puzzleNo}
      </CardDescription>
      <CardAction>
        <div className="flex items-center gap-1">
          <HelpDialog />
          <StatsDialog stats={game.stats} />
        </div>
      </CardAction>
    </CardHeader>
  )

  if (finished) {
    return (
      <GameCard>
        {header}
        <CardContent className="flex flex-col gap-5">
          <div className="flex items-center justify-between gap-2">
            <Badge variant="secondary">Round 5/5</Badge>
            <span className="text-xs text-muted-foreground">
              {game.message}
            </span>
          </div>
          <ProgressStrip outcomes={state.outcomes} currentIndex={5} />
          <Separator />
          <ResultsPanel chain={game.chain} outcomes={state.outcomes} />
        </CardContent>
        <CardFooter className="flex flex-col items-center gap-2">
          <Button
            type="button"
            onClick={() => void game.share()}
            disabled={game.sharePending}
          >
            <Share2Icon data-icon="inline-start" />
            {game.sharePending ? 'Sharing…' : 'Share'}
          </Button>
          <p
            aria-live="polite"
            className="min-h-5 text-center text-sm text-muted-foreground"
          >
            {game.message}
          </p>
        </CardFooter>
      </GameCard>
    )
  }

  return (
    <GameCard>
      {header}
      <CardContent className="flex flex-col gap-5">
        <div className="flex items-center justify-between gap-2">
          <Badge variant="secondary">
            Round {state.roundIndex + 1}/5
          </Badge>
          <div className="flex items-center gap-2">
            {game.hintLetter ? <Badge variant="outline">Hint used</Badge> : null}
            <span className="text-xs text-muted-foreground">
              {roundLength} letters ·{' '}
              {MAX_WRONG_GUESSES - state.wrongGuesses}{' '}
              {MAX_WRONG_GUESSES - state.wrongGuesses === 1
                ? 'guess'
                : 'guesses'}{' '}
              left
            </span>
          </div>
        </div>

        <ProgressStrip
          outcomes={state.outcomes}
          currentIndex={state.roundIndex}
        />

        <div className="flex flex-col gap-3">
          <LetterRow
            scramble={game.currentScramble}
            added={game.addedLetter}
            onTapLetter={(letter) => game.handleInput(game.guess + letter)}
            disabled={false}
          />
          <fieldset
            key={state.wrongGuesses}
            className={cn(
              'grid gap-1.5',
              state.wrongGuesses > 0 && 'chain-shake',
            )}
            style={{
              gridTemplateColumns: `repeat(${roundLength}, minmax(0, 1fr))`,
            }}
          >
            <legend className="sr-only">
              Guess: {game.guess ? [...game.guess].join(' ') : 'empty'}
            </legend>
            {Array.from({ length: roundLength }, (_, index) => (
              <span
                key={SLOT_KEYS[index]}
                aria-hidden="true"
                className={cn(
                  'flex aspect-square items-center justify-center rounded-md border font-mono text-xl uppercase',
                  index < game.guess.length
                    ? 'border-foreground bg-secondary text-secondary-foreground'
                    : 'border-border bg-background text-foreground',
                )}
              >
                {game.guess[index] ?? ''}
              </span>
            ))}
          </fieldset>
        </div>

        <div className="flex flex-col gap-2">
          <div className="grid grid-cols-2 gap-2">
            <Button type="button" variant="outline" onClick={game.shuffle}>
              <ShuffleIcon data-icon="inline-start" />
              Shuffle
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={game.hint}
              disabled={state.hintUsed}
            >
              <LightbulbIcon data-icon="inline-start" />
              Hint
            </Button>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => game.handleInput(game.guess.slice(0, -1))}
            >
              <DeleteIcon data-icon="inline-start" />
              Backspace
            </Button>
            <Button type="button" onClick={game.submit}>
              Enter
            </Button>
          </div>
        </div>
      </CardContent>

      <CardFooter className="flex flex-col items-center gap-2">
        <p
          aria-live="polite"
          className="min-h-5 text-center text-sm text-muted-foreground"
        >
          {game.message}
        </p>
      </CardFooter>
    </GameCard>
  )
}

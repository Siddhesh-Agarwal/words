import { cn } from 'cn'
import type { Chain } from '@/games/chain/data'
import type { RoundOutcome } from '@/games/chain/logic'

const OUTCOME_WORD: Record<RoundOutcome, { text: string; classes: string }> = {
  clean: { text: 'solved', classes: 'border-correct text-correct' },
  hint: { text: 'hint', classes: 'border-accent text-accent' },
  failed: { text: 'failed', classes: 'border-destructive text-destructive' },
}

type ResultsPanelProps = {
  chain: Chain
  outcomes: readonly RoundOutcome[]
}

/** The completion reward: every round with all of its valid answers. */
export function ResultsPanel({ chain, outcomes }: ResultsPanelProps) {
  return (
    <ol className="flex flex-col gap-3" aria-label="Round answers">
      {chain.rounds.map((round, index) => {
        const outcome = OUTCOME_WORD[outcomes[index] ?? 'failed']
        return (
          <li key={round.letters} className="flex flex-col gap-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-xs uppercase tracking-wider text-muted-foreground">
                Round {index + 1}
              </span>
              <span className="font-mono text-sm font-semibold uppercase tracking-widest">
                {[...round.letters].join(' ')}
              </span>
              <span
                className={cn(
                  'rounded-sm border px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-wider',
                  outcome.classes,
                )}
              >
                {outcome.text}
              </span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {round.answers.map((answer) => (
                <span
                  key={answer}
                  className="rounded-sm border border-border bg-background px-2 py-0.5 font-mono text-xs uppercase tracking-wider text-foreground"
                >
                  {answer}
                </span>
              ))}
            </div>
          </li>
        )
      })}
    </ol>
  )
}

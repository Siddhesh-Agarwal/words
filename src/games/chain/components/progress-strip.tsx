import { CheckIcon, LightbulbIcon, XIcon, type LucideIcon } from 'lucide-react'
import { cn } from 'cn'
import type { RoundOutcome } from '@/games/chain/logic'

const OUTCOME_META: Record<
  RoundOutcome,
  { icon: LucideIcon; label: string; classes: string }
> = {
  clean: {
    icon: CheckIcon,
    label: 'solved',
    classes: 'border-correct bg-correct text-primary-foreground',
  },
  hint: {
    icon: LightbulbIcon,
    label: 'solved with hint',
    classes: 'border-accent bg-accent text-accent-foreground',
  },
  failed: {
    icon: XIcon,
    label: 'failed',
    classes: 'border-destructive bg-destructive text-destructive-foreground',
  },
}

const ROUND_KEYS = ['round-0', 'round-1', 'round-2', 'round-3', 'round-4']

type ProgressStripProps = {
  outcomes: readonly RoundOutcome[]
  currentIndex: number
}

/** One slot per round: an outcome icon, or the in-progress number. */
export function ProgressStrip({
  outcomes,
  currentIndex,
}: ProgressStripProps) {
  return (
    <ol className="grid grid-cols-5 gap-1.5" aria-label="Round results">
      {Array.from({ length: 5 }, (_, index) => {
        const outcome = outcomes[index]

        if (!outcome) {
          const current = index === currentIndex
          return (
            <li
              key={ROUND_KEYS[index]}
              aria-label={`Round ${index + 1}, ${current ? 'in progress' : 'not started'}`}
              className={cn(
                'flex h-7 items-center justify-center rounded-sm border font-mono text-xs',
                current
                  ? 'border-foreground bg-secondary text-secondary-foreground'
                  : 'border-border bg-background text-muted-foreground',
              )}
            >
              {index + 1}
            </li>
          )
        }

        const meta = OUTCOME_META[outcome]
        const Icon = meta.icon
        return (
          <li
            key={ROUND_KEYS[index]}
            aria-label={`Round ${index + 1}, ${meta.label}`}
            className={cn(
              'flex h-7 items-center justify-center rounded-sm border-2',
              meta.classes,
            )}
          >
            <Icon aria-hidden="true" className="size-4" />
          </li>
        )
      })}
    </ol>
  )
}

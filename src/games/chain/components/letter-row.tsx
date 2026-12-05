import { cn } from 'cn'

const SLOT_KEYS = [
  'tile-0',
  'tile-1',
  'tile-2',
  'tile-3',
  'tile-4',
  'tile-5',
  'tile-6',
  'tile-7',
]

type LetterRowProps = {
  scramble: string
  added: string | null
  onTapLetter: (letter: string) => void
  disabled: boolean
}

/**
 * The round's letters as tappable tiles. The letter added this round is
 * highlighted and carries a "+" badge — never colour alone.
 */
export function LetterRow({
  scramble,
  added,
  onTapLetter,
  disabled,
}: LetterRowProps) {
  const addedIndex = added === null ? -1 : scramble.indexOf(added)

  return (
    <fieldset
      className="grid gap-1.5"
      style={{
        gridTemplateColumns: `repeat(${scramble.length}, minmax(0, 1fr))`,
      }}
    >
      <legend className="sr-only">Round letters</legend>
      {[...scramble].map((letter, index) => {
        const isNew = index === addedIndex

        return (
          <button
            key={SLOT_KEYS[index]}
            type="button"
            disabled={disabled}
            onClick={() => onTapLetter(letter)}
            aria-label={
              isNew ? `Letter ${letter}, new this round` : `Letter ${letter}`
            }
            className={cn(
              'relative flex aspect-square items-center justify-center rounded-md border-2 font-mono text-xl font-semibold uppercase',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card',
              isNew
                ? 'border-accent bg-accent text-accent-foreground'
                : 'border-foreground bg-background text-foreground',
            )}
          >
            {letter}
            {isNew ? (
              <span
                aria-hidden="true"
                className="absolute -top-2 -right-2 flex size-4 items-center justify-center rounded-full border border-foreground bg-card text-[10px] font-bold leading-none"
              >
                +
              </span>
            ) : null}
          </button>
        )
      })}
    </fieldset>
  )
}

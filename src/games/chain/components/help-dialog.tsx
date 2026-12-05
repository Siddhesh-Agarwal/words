import { CircleHelpIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'

export function HelpDialog() {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="ghost" size="icon-sm" aria-label="How to play">
          <CircleHelpIcon />
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>How to play</DialogTitle>
          <DialogDescription>
            Rearrange the letters into a word, five rounds in a row.
          </DialogDescription>
        </DialogHeader>

        <ul className="flex list-disc flex-col gap-2 pl-5 text-sm">
          <li>
            Each round shows a scrambled set of letters; any dictionary word
            using exactly those letters counts.
          </li>
          <li>
            Every round adds one new letter (marked +) to the previous round's
            letters.
          </li>
          <li>Tap the tiles or type on a keyboard to build your guess.</li>
          <li>
            Three wrong guesses and the round is revealed — the chain
            continues with the new letter anyway.
          </li>
          <li>
            One optional hint per round reveals the first letter of one valid
            answer.
          </li>
          <li>
            Solved rounds score green, hint-solved rounds yellow, failed
            rounds red.
          </li>
        </ul>

        <p className="text-sm text-muted-foreground">
          Shuffle the letters as often as you like.
        </p>
      </DialogContent>
    </Dialog>
  )
}

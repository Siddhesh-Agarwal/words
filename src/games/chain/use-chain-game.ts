import { useStore } from '@tanstack/react-store'
import { useCallback, useEffect, useState } from 'react'
import { toast } from 'sonner'
import { resolvePuzzleNumber } from '@/core/date'
import { shareText } from '@/core/share'
import { CHAIN_COUNT, type Chain, loadChain } from '@/games/chain/data'
import {
  addedLetter,
  buildChainShare,
  isValidGuess,
  solvedCount,
  scrambleLetters,
} from '@/games/chain/logic'
import {
  applyOutcome,
  type ChainState,
  type ChainStats,
  loadState,
  registerWrongGuess,
  saveState,
} from '@/games/chain/state'
import { chainStatsStore, recordChainResult } from '@/games/chain/stats-store'

const MAX_WRONG_GUESSES = 3

export type ChainGame = {
  puzzleNo: number
  launchReady: boolean
  exhausted: boolean
  loading: boolean
  error: string | null
  chain: Chain | null
  state: ChainState | null
  stats: ChainStats
  currentScramble: string
  addedLetter: string | null
  guess: string
  message: string
  hintLetter: string | null
  wrongGuesses: number
  sharePending: boolean
  handleInput: (value: string) => void
  submit: () => void
  shuffle: () => void
  hint: () => void
  share: () => Promise<void>
}

export function useChainGame(): ChainGame {
  const [puzzleNo] = useState(() =>
    resolvePuzzleNumber('chain', {
      search: typeof window === 'undefined' ? '' : window.location.search,
    }),
  )
  const launchReady = puzzleNo >= 0 && puzzleNo < CHAIN_COUNT
  const exhausted = puzzleNo >= CHAIN_COUNT
  const [chain, setChain] = useState<Chain | null>(null)
  const [state, setState] = useState<ChainState | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [guess, setGuess] = useState('')
  const [message, setMessage] = useState('')
  const [sharePending, setSharePending] = useState(false)
  const stats = useStore(chainStatsStore)

  useEffect(() => {
    let cancelled = false

    setChain(null)
    setState(null)
    setError(null)
    setGuess('')
    setMessage('')

    if (!launchReady) {
      setLoading(false)
      return
    }

    setLoading(true)
    loadChain(puzzleNo)
      .then((nextChain) => {
        if (cancelled) return
        const nextState = loadState(puzzleNo)
        setChain(nextChain)
        setState(nextState)
        setLoading(false)

        if (nextState.finished) {
          setMessage(
            `Chain complete · ${solvedCount(nextState.outcomes)}/5`,
          )
        }
      })
      .catch((nextError: unknown) => {
        if (cancelled) return
        setError(
          nextError instanceof Error
            ? nextError.message
            : 'Could not load this chain.',
        )
        setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [launchReady, puzzleNo])

  const round =
    chain && state && !state.finished ? chain.rounds[state.roundIndex] : null
  const previousLetters =
    chain && state && state.roundIndex > 0
      ? chain.rounds[state.roundIndex - 1].letters
      : null

  const currentScramble = round
    ? scrambleLetters(
        round.letters,
        `chain:${puzzleNo}:${state?.roundIndex ?? 0}:${state?.shuffleCount ?? 0}`,
        round.answers,
      )
    : ''

  const added = round && previousLetters
    ? addedLetter(previousLetters, round.letters)
    : null

  const hintLetter = round && state?.hintUsed ? round.answers[0][0] : null

  const handleInput = useCallback(
    (value: string) => {
      if (!round || !state) return
      setMessage('')
      setGuess(
        value
          .toLowerCase()
          .replace(/[^a-z]/g, '')
          .slice(0, round.letters.length),
      )
    },
    [round, state],
  )

  const submit = useCallback(() => {
    if (!round || !state) return

    if (!isValidGuess(guess, round)) {
      const wrong = registerWrongGuess(state)
      setState(wrong)
      saveState(wrong)

      if (wrong.wrongGuesses >= MAX_WRONG_GUESSES) {
        const next = applyOutcome(wrong, 'failed')
        setState(next)
        saveState(next)
        setGuess('')
        if (next.finished) {
          recordChainResult(puzzleNo, next.outcomes)
          setMessage(`Chain complete · ${solvedCount(next.outcomes)}/5`)
        } else {
          setMessage(`Round failed — one answer was "${round.answers[0]}"`)
        }
        return
      }

      setMessage(
        `Not a valid word, ${MAX_WRONG_GUESSES - wrong.wrongGuesses} guesses left`,
      )
      return
    }

    const outcome = state.hintUsed ? 'hint' : 'clean'
    const next = applyOutcome(state, outcome)
    setState(next)
    saveState(next)
    setGuess('')

    if (next.finished) {
      recordChainResult(puzzleNo, next.outcomes)
      setMessage(`Chain complete · ${solvedCount(next.outcomes)}/5`)
    } else {
      setMessage(`Correct, ${round.letters.length} letters`)
    }
  }, [guess, puzzleNo, round, state])

  const shuffle = useCallback(() => {
    if (!round || !state) return
    const next = { ...state, shuffleCount: state.shuffleCount + 1 }
    setState(next)
    saveState(next)
  }, [round, state])

  const hint = useCallback(() => {
    if (!round || !state || state.hintUsed) return
    const next = { ...state, hintUsed: true }
    setState(next)
    saveState(next)
    setMessage(`Hint: an answer starts with "${round.answers[0][0]}"`)
  }, [round, state])

  const share = useCallback(async () => {
    if (!chain || !state?.finished) return

    setSharePending(true)
    const result = await shareText(
      `Chain #${puzzleNo}`,
      buildChainShare({ puzzleNo, outcomes: state.outcomes }),
    )
    setSharePending(false)

    if (result === 'copied') toast.success('Copied to clipboard')
    if (result === 'shared') toast.success('Shared')
    if (result === 'failed') toast.error('Could not share')
  }, [chain, puzzleNo, state])

  return {
    puzzleNo,
    launchReady,
    exhausted,
    loading,
    error,
    chain,
    state,
    stats,
    currentScramble,
    addedLetter: added,
    guess,
    message,
    hintLetter,
    wrongGuesses: state?.wrongGuesses ?? 0,
    sharePending,
    handleInput,
    submit,
    shuffle,
    hint,
    share,
  }
}

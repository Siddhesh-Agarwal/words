import { createFileRoute } from '@tanstack/react-router'
import { ChainPage } from '@/games/chain/chain-page'

export const Route = createFileRoute('/game/chain')({
  component: ChainPage,
})

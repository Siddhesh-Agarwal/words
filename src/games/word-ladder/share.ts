import { SHARE_URL } from '@/core/share'

export type LadderShareInput = {
  puzzleNo: number
  steps: number
  par: number
}

export function buildLadderShare({
  puzzleNo,
  steps,
  par,
}: LadderShareInput): string {
  return `Ladder #${puzzleNo} · ${steps} steps (par ${par})\n${SHARE_URL}`
}

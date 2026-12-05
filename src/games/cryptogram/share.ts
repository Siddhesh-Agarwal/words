import { SHARE_URL } from '@/core/share'

export type CryptogramShareInput = {
  puzzleNo: number
  hintsUsed: number
}

export function buildCryptogramShare({
  puzzleNo,
  hintsUsed,
}: CryptogramShareInput): string {
  if (hintsUsed <= 0) {
    return `Cryptogram #${puzzleNo} · solved\n${SHARE_URL}`
  }

  return `Cryptogram #${puzzleNo} · solved · ${hintsUsed} ${
    hintsUsed === 1 ? 'hint' : 'hints'
  }\n${SHARE_URL}`
}

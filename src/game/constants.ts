import type { PieceType } from './types'

export const ROWS = 6
export const COLS = 5

export const KING_DIRS = [
  [-1, -1], [-1, 0], [-1, 1],
  [ 0, -1],          [ 0, 1],
  [ 1, -1], [ 1, 0], [ 1, 1],
] as const

export const KNIGHT_MOVES = [
  [-2, -1], [-2, 1],
  [-1, -2], [-1, 2],
  [ 1, -2], [ 1, 2],
  [ 2, -1], [ 2, 1],
] as const

export const GOLD_DIRS_P1 = [
  [-1, -1], [-1, 0], [-1, 1],
  [ 0, -1],          [ 0, 1],
  [ 1,  0],
] as const

export const GOLD_DIRS_P2 = [
  [ 1, -1], [ 1, 0], [ 1, 1],
  [ 0, -1],          [ 0, 1],
  [-1,  0],
] as const

export const PIECE_INFO: Record<PieceType, { icon: string; name: string; nameP2?: string }> = {
  king:          { icon: '👑', name: 'キング', nameP2: 'キング' },
  devil:         { icon: '👿', name: 'デビル' },
  angel:         { icon: '👼', name: 'エンジェル' },
  tengu:         { icon: '👺', name: '天狗' },
  witch:         { icon: '🧙‍♀️', name: 'ウィッチ' },
  vampire:       { icon: '🧛', name: '吸血鬼' },
  ghost:         { icon: '👻', name: 'ゴースト' },
  skeleton:       { icon: '💀', name: 'スケルトン' },
  elf:           { icon: '🧝', name: 'エルフ' },
  'high-elf':    { icon: '🧝‍♂️', name: 'ハイエルフ' },
  koi:            { icon: '🐟', name: 'コイ' },
  dragon:         { icon: '🐉', name: '龍' },
}

export const P1_BACK_ROW: PieceType[] = ['tengu', 'devil', 'king', 'angel', 'witch']
export const P2_BACK_ROW: PieceType[] = ['witch', 'angel', 'king', 'devil', 'tengu']

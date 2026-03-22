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

// Gold General (金) moves for Player 1 (forward is up)
export const GOLD_DIRS_P1 = [
  [-1, -1], [-1, 0], [-1, 1], // forward directions
  [ 0, -1],          [ 0, 1], // left and right
  [ 1,  0],                   // backward (no diagonals)
] as const

// Gold General (金) moves for Player 2 (forward is down)
export const GOLD_DIRS_P2 = [
  [ 1, -1], [ 1, 0], [ 1, 1], // forward directions
  [ 0, -1],          [ 0, 1], // left and right
  [-1,  0],                   // backward (no diagonals)
] as const

export const PIECE_INFO: Record<PieceType, { icon: string; name: string; nameP2?: string }> = {
  king:          { icon: '👑', name: 'サトシ', nameP2: 'シゲル' },
  devil:         { icon: '👿', name: 'デビル' },
  angel:         { icon: '👼', name: 'エンジェル' },
  tengu:         { icon: '👺', name: '天狗' },
  witch:         { icon: '🧙‍♀️', name: 'ウィッチ' },
  vampire:       { icon: '🧛', name: 'ヴァンパイア' },
  latias:        { icon: '💗', name: 'ラティアス' },
  latios:        { icon: '💙', name: 'ラティオス' },
  elf:           { icon: '🧝', name: 'エルフ' },
  'high-elf':    { icon: '🧝‍♂️', name: 'ハイエルフ' },
  koiking:       { icon: '🐟', name: 'コイキング' },
  gyarados:      { icon: '🐉', name: 'ギャラドス' },
}

// Initial back-row layout (index = column)
export const P1_BACK_ROW: PieceType[] = ['tengu', 'devil', 'king', 'angel', 'witch']
export const P2_BACK_ROW: PieceType[] = ['witch', 'angel', 'king', 'devil', 'tengu']

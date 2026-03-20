import { ROWS, COLS, KING_DIRS, KNIGHT_MOVES, GOLD_DIRS_P1, GOLD_DIRS_P2 } from './constants'
import type { Board, MoveOption, PlayerNum, Position } from './types'

export function inBounds(r: number, c: number): boolean {
  return r >= 0 && r < ROWS && c >= 0 && c < COLS
}

export function isFriend(board: Board, r: number, c: number, player: PlayerNum): boolean {
  const p = board[r]?.[c]
  return !!p && p.player === player
}

export function isEnemy(board: Board, r: number, c: number, player: PlayerNum): boolean {
  const p = board[r]?.[c]
  return !!p && p.player !== player
}

export function isProtected(board: Board, r: number, c: number): boolean {
  const p = board[r]?.[c]
  return !!p && !!p.protection && p.protection > 0
}

export function kingMoves(
  board: Board,
  r: number,
  c: number,
  player: PlayerNum,
  noCapture = false,
): MoveOption[] {
  return KING_DIRS.flatMap(([dr, dc]) => {
    const nr = r + dr
    const nc = c + dc
    if (!inBounds(nr, nc)) return []
    if (isFriend(board, nr, nc, player)) return []
    if (noCapture && isEnemy(board, nr, nc, player)) return []
    if (isProtected(board, nr, nc)) return []
    return [{ row: nr, col: nc, capture: isEnemy(board, nr, nc, player) }]
  })
}

export function goldMoves(board: Board, r: number, c: number, player: PlayerNum): MoveOption[] {
  const dirs = player === 1 ? GOLD_DIRS_P1 : GOLD_DIRS_P2
  return dirs.flatMap(([dr, dc]) => {
    const nr = r + dr
    const nc = c + dc
    if (!inBounds(nr, nc)) return []
    if (isFriend(board, nr, nc, player)) return []
    if (isProtected(board, nr, nc)) return []
    return [{ row: nr, col: nc, capture: isEnemy(board, nr, nc, player) }]
  })
}

export function knightMoves(board: Board, r: number, c: number, player: PlayerNum): MoveOption[] {
  return KNIGHT_MOVES.flatMap(([dr, dc]) => {
    const nr = r + dr
    const nc = c + dc
    if (!inBounds(nr, nc) || isFriend(board, nr, nc, player)) return []
    if (isProtected(board, nr, nc)) return []
    return [{ row: nr, col: nc, capture: isEnemy(board, nr, nc, player) }]
  })
}

export function queenMoves(board: Board, r: number, c: number, player: PlayerNum): MoveOption[] {
  const result: MoveOption[] = []
  for (const [dr, dc] of KING_DIRS) {
    let nr = r + dr
    let nc = c + dc
    while (inBounds(nr, nc)) {
      if (isFriend(board, nr, nc, player)) break
      if (isProtected(board, nr, nc)) break
      result.push({ row: nr, col: nc, capture: isEnemy(board, nr, nc, player) })
      if (isEnemy(board, nr, nc, player)) break
      nr += dr
      nc += dc
    }
  }
  return result
}

export function koikingMoves(board: Board, r: number, c: number, player: PlayerNum): MoveOption[] {
  const nr = r + (player === 1 ? -1 : 1)
  if (!inBounds(nr, c) || isFriend(board, nr, c, player)) return []
  if (isProtected(board, nr, c)) return []
  return [{ row: nr, col: c, capture: isEnemy(board, nr, c, player) }]
}

export function getValidMoves(
  board: Board,
  pos: Position,
  opts: { useSpecial?: boolean; noCapture?: boolean } = {},
): MoveOption[] {
  const piece = board[pos.row][pos.col]
  if (!piece) return []

  const { player: p, type, specialUsed } = piece
  const { useSpecial = false, noCapture = false } = opts

  switch (type) {
    case 'king':
      return kingMoves(board, pos.row, pos.col, p)
    case 'hooh':
      return useSpecial && !specialUsed
        ? knightMoves(board, pos.row, pos.col, p)
        : kingMoves(board, pos.row, pos.col, p)
    case 'lugia':
      return useSpecial && !specialUsed
        ? kingMoves(board, pos.row, pos.col, p)
        : knightMoves(board, pos.row, pos.col, p)
    case 'dialga':
      return kingMoves(board, pos.row, pos.col, p, noCapture)
    case 'palkia':
      return kingMoves(board, pos.row, pos.col, p)
    case 'giratina':
      return kingMoves(board, pos.row, pos.col, p)
    case 'latias':
      return knightMoves(board, pos.row, pos.col, p)
    case 'latios':
      return kingMoves(board, pos.row, pos.col, p)
    case 'rayquaza':
      return kingMoves(board, pos.row, pos.col, p)
    case 'mega-rayquaza':
      return queenMoves(board, pos.row, pos.col, p)
    case 'koiking':
      return koikingMoves(board, pos.row, pos.col, p)
    case 'gyarados':
      return goldMoves(board, pos.row, pos.col, p)
    default:
      return []
  }
}

export function getFriendlyPositions(
  board: Board,
  player: PlayerNum,
  exclude: Position,
): MoveOption[] {
  const result: MoveOption[] = []
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      if (
        board[r][c]?.player === player &&
        !(r === exclude.row && c === exclude.col)
      ) {
        result.push({ row: r, col: c, capture: false, swap: true })
      }
    }
  }
  return result
}

export function getFrontRowTargets(
  board: Board,
  pos: Position,
  player: PlayerNum,
): Position[] {
  const fr = player === 1 ? pos.row - 1 : pos.row + 1
  if (!inBounds(fr, 0)) return []
  const result: Position[] = []
  for (let c = 0; c < COLS; c++) {
    if (isEnemy(board, fr, c, player)) result.push({ row: fr, col: c })
  }
  return result
}

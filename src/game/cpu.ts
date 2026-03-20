import { ROWS, COLS } from './constants'
import { getValidMoves, getFriendlyPositions, getFrontRowTargets } from './moves'
import type { Board, GameAction, GameState, PieceType, PlayerNum, Position } from './types'

const PIECE_VALUE: Record<PieceType, number> = {
  king: 10000,
  gyarados: 50,
  'mega-rayquaza': 50,
  hooh: 30,
  lugia: 30,
  dialga: 30,
  palkia: 30,
  giratina: 30,
  latias: 30,
  latios: 30,
  rayquaza: 30,
  koiking: 10,
}

type ScoredOption = { score: number; actions: GameAction[] }

function findEnemyKing(board: Board, cpuPlayer: PlayerNum): Position | null {
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const p = board[r][c]
      if (p?.type === 'king' && p.player !== cpuPlayer) return { row: r, col: c }
    }
  }
  return null
}

function kingDist(a: Position, b: Position): number {
  return Math.max(Math.abs(a.row - b.row), Math.abs(a.col - b.col))
}

function simulateMove(board: Board, from: Position, to: Position): Board {
  const b = board.map(row => row.map(cell => (cell ? { ...cell } : null)))
  b[to.row][to.col] = b[from.row][from.col]
  b[from.row][from.col] = null
  return b
}

function pickBest(options: ScoredOption[]): GameAction[] {
  if (options.length === 0) return []
  let best = options[0]
  for (const opt of options) {
    if (opt.score > best.score) best = opt
  }
  return best.actions
}

export function getCpuActions(state: GameState, cpuPlayer: PlayerNum): GameAction[] {
  const options: ScoredOption[] = []
  const board = state.board
  const enemyKing = findEnemyKing(board, cpuPlayer)

  // ── Board piece moves ────────────────────────────────────────────────────
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const piece = board[r][c]
      if (!piece || piece.player !== cpuPlayer) continue
      const pos: Position = { row: r, col: c }

      // Gyarados: front row sweep
      if (piece.type === 'gyarados') {
        const targets = getFrontRowTargets(board, pos, cpuPlayer)
        if (targets.length > 0) {
          const sweepScore = targets.reduce((sum, t) => {
            const p = board[t.row][t.col]
            return sum + (p ? PIECE_VALUE[p.type] : 0)
          }, 0)
          options.push({
            score: sweepScore + Math.random() * 0.5,
            actions: [
              { type: 'CELL_CLICK', row: r, col: c },
              { type: 'GYARADOS_FRONT_ROW' },
            ],
          })
        }
      }

      // Normal moves
      const normalMoves = getValidMoves(board, pos)
      for (const move of normalMoves) {
        const captured = board[move.row][move.col]
        let score = captured ? PIECE_VALUE[captured.type] : 0

        // Koiking evolves in promotion zone
        if (piece.type === 'koiking') {
          const evolves = cpuPlayer === 1 ? move.row <= 1 : move.row >= 4
          if (evolves) score += 20
        }
        // Approach enemy king when not capturing
        if (enemyKing && !captured) {
          const curDist = kingDist(pos, enemyKing)
          const newDist = kingDist(move, enemyKing)
          if (newDist < curDist) score += 2
        }

        const actions: GameAction[] = [
          { type: 'CELL_CLICK', row: r, col: c },
          { type: 'CELL_CLICK', row: move.row, col: move.col },
        ]

        // Dialga: plan 2nd non-capturing move
        if (piece.type === 'dialga') {
          const boardAfter = simulateMove(board, pos, { row: move.row, col: move.col })
          const move2opts = getValidMoves(boardAfter, move, { noCapture: true })
          if (move2opts.length > 0) {
            let best2 = move2opts[0]
            if (enemyKing) {
              for (const m2 of move2opts) {
                if (kingDist(m2, enemyKing) < kingDist(best2, enemyKing)) best2 = m2
              }
            }
            actions.push({ type: 'CELL_CLICK', row: best2.row, col: best2.col })
            score += 1
          } else {
            actions.push({ type: 'SKIP_DIALGA2' })
          }
        }

        options.push({ score: score + 1 + Math.random() * 0.5, actions })
      }

      // Special moves (hooh: knight, lugia: king)
      if ((piece.type === 'hooh' || piece.type === 'lugia') && !piece.specialUsed) {
        const specialMoves = getValidMoves(board, pos, { useSpecial: true })
        for (const move of specialMoves) {
          const captured = board[move.row][move.col]
          let score = captured ? PIECE_VALUE[captured.type] + 5 : 3
          if (enemyKing && kingDist(move, enemyKing) <= 1) score += 50
          options.push({
            score: score + Math.random() * 0.5,
            actions: [
              { type: 'CELL_CLICK', row: r, col: c },
              { type: 'TOGGLE_SPECIAL' },
              { type: 'CELL_CLICK', row: move.row, col: move.col },
            ],
          })
        }
      }

      // Palkia swap: move palkia forward by swapping with a friendly
      if (piece.type === 'palkia') {
        const friendlies = getFriendlyPositions(board, cpuPlayer, pos)
        for (const target of friendlies) {
          const forward = cpuPlayer === 1 ? target.row < r : target.row > r
          if (forward) {
            options.push({
              score: 5 + Math.random() * 0.5,
              actions: [
                { type: 'CELL_CLICK', row: r, col: c },
                { type: 'ENTER_PALKIA_SWAP' },
                { type: 'CELL_CLICK', row: target.row, col: target.col },
              ],
            })
          }
        }
      }

      // Rayquaza: mega evolution when advantageous
      if (piece.type === 'rayquaza' && !piece.specialUsed) {
        // Consider mega evolving when near enemy king or when there are multiple enemies in range
        let shouldMegaEvolve = false

        if (enemyKing && kingDist(pos, enemyKing) <= 3) {
          // Close to enemy king - mega evolution gives queen movement for strong attacks
          shouldMegaEvolve = true
        } else {
          // Count nearby enemies
          let nearbyEnemies = 0
          for (let er = 0; er < ROWS; er++) {
            for (let ec = 0; ec < COLS; ec++) {
              const enemy = board[er][ec]
              if (enemy && enemy.player !== cpuPlayer) {
                if (kingDist(pos, { row: er, col: ec }) <= 2) nearbyEnemies++
              }
            }
          }
          if (nearbyEnemies >= 2) shouldMegaEvolve = true
        }

        if (shouldMegaEvolve) {
          options.push({
            score: 15 + Math.random() * 0.5, // Good priority for mega evolution
            actions: [
              { type: 'CELL_CLICK', row: r, col: c },
              { type: 'RAYQUAZA_MEGA_EVOLVE' },
            ],
          })
        }
      }

      // Giratina: CPU doesn't use protection ability to avoid turn conflicts
      // Instead, CPU will prioritize moving giratina to safety
      if (piece.type === 'giratina') {
        // Check if giratina is under threat by any enemy piece
        let isUnderThreat = false
        for (let er = 0; er < ROWS; er++) {
          for (let ec = 0; ec < COLS; ec++) {
            const enemy = board[er][ec]
            if (!enemy || enemy.player === cpuPlayer) continue
            const enemyMoves = getValidMoves(board, { row: er, col: ec })
            if (enemyMoves.some(m => m.row === r && m.col === c && m.capture)) {
              isUnderThreat = true
              break
            }
          }
          if (isUnderThreat) break
        }

        // If under threat, boost score for moving to safety
        if (isUnderThreat) {
          const escapeMoves = getValidMoves(board, pos)
          for (const move of escapeMoves) {
            // Check if this move gets out of danger
            let isSafe = true
            for (let er = 0; er < ROWS; er++) {
              for (let ec = 0; ec < COLS; ec++) {
                const enemy = board[er][ec]
                if (!enemy || enemy.player === cpuPlayer) continue
                const afterBoard = simulateMove(board, pos, move)
                const enemyMovesAfter = getValidMoves(afterBoard, { row: er, col: ec })
                if (enemyMovesAfter.some(m => m.row === move.row && m.col === move.col && m.capture)) {
                  isSafe = false
                  break
                }
              }
              if (!isSafe) break
            }
            if (isSafe) {
              // High priority to escape to safety
              options.push({
                score: 20 + Math.random() * 0.5,
                actions: [
                  { type: 'CELL_CLICK', row: r, col: c },
                  { type: 'CELL_CLICK', row: move.row, col: move.col },
                ],
              })
            }
          }
        }
      }
    }
  }

  // ── Drop captured pieces ─────────────────────────────────────────────────
  const capturedPieces = state.captured[cpuPlayer]
  if (capturedPieces.length > 0) {
    const emptyCells: Position[] = []
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        if (!board[r][c]) emptyCells.push({ row: r, col: c })
      }
    }
    const usedTypes = new Set<string>()
    for (const piece of capturedPieces) {
      if (usedTypes.has(piece.type)) continue
      usedTypes.add(piece.type)
      for (const cell of emptyCells) {
        let score = 0
        if (piece.type === 'koiking') {
          const evolves = cpuPlayer === 1 ? cell.row <= 1 : cell.row >= 4
          if (evolves) score += 20
        }
        if (enemyKing) score += Math.max(0, 5 - kingDist(cell, enemyKing))
        options.push({
          score: score + 0.5 + Math.random() * 0.5,
          actions: [
            { type: 'SELECT_DROP', piece },
            { type: 'CELL_CLICK', row: cell.row, col: cell.col },
          ],
        })
      }
    }
  }

  // ── Revive Latias pieces ─────────────────────────────────────────────────
  const revivalPieces = state.revivals[cpuPlayer]
  if (revivalPieces.length > 0) {
    const emptyCells: Position[] = []
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        if (!board[r][c]) emptyCells.push({ row: r, col: c })
      }
    }
    for (const piece of revivalPieces) {
      for (const cell of emptyCells) {
        let score = PIECE_VALUE[piece.type] * 0.8 // Revival is valuable (knight piece)
        if (enemyKing) score += Math.max(0, 5 - kingDist(cell, enemyKing))
        options.push({
          score: score + Math.random() * 0.5,
          actions: [
            { type: 'SELECT_REVIVE', piece },
            { type: 'CELL_CLICK', row: cell.row, col: cell.col },
          ],
        })
      }
    }
  }

  return pickBest(options)
}

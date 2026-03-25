import { ROWS, COLS } from './constants'
import { getValidMoves, getFriendlyPositions, getFrontRowTargets, inBounds } from './moves'
import { cloneBoard } from './reducer'
import type { Board, GameAction, GameState, PieceType, PlayerNum, Position } from './types'

// Piece values for AI evaluation
const PIECE_VALUE: Record<PieceType, number> = {
  king: 10000,
  'high-elf': 50,
  dragon: 35,
  devil: 30,
  angel: 30,
  tengu: 30,
  witch: 30,
  vampire: 30,
  ghost: 30,
  skeleton: 30,
  elf: 30,
  koi: 10,
}

// Risk calculation constants
const SIGNIFICANT_RISK_THRESHOLD = 10 // Pieces with risk above this are considered "in danger"
const DRAGON_SWEEP_RISK_MULTIPLIER = 0.5 // Risk multiplier for dragon sweep vulnerability
const MAX_DRAGON_SWEEP_RISK = 30 // Maximum risk penalty from dragon sweep
const UNDEFENDED_PIECE_RISK_MULTIPLIER = 0.3 // Risk multiplier for undefended pieces
const DEFENDED_PIECE_RISK_MULTIPLIER = 0.1 // Risk multiplier for defended pieces (trade risk)
const RISK_REDUCTION_BONUS_MULTIPLIER = 0.5 // Bonus multiplier for escaping danger

// Scoring bonuses
const CHECK_BONUS = 50 // Bonus for putting opponent in check
const KING_ESCAPE_CHECK_BONUS = 100 // High bonus for king escaping check
const KOI_EVOLUTION_BONUS = 20 // Bonus for evolving koi to dragon
const ELF_AWAKENING_SCORE = 15 // Base score for elf awakening
const VAMPIRE_PROTECTION_SCORE = 40 // Score for vampire protection ability
const APPROACH_KING_BONUS = 2 // Bonus for moving closer to enemy king
const TENGU_SECOND_MOVE_BONUS = 1 // Small bonus for tengu's second move
const SPECIAL_MOVE_BONUS = 3 // Bonus for special moves without capture
const SPECIAL_MOVE_CAPTURE_BONUS = 5 // Bonus for special moves with capture
const WITCH_SWAP_BASE_SCORE = 5 // Base score for witch swap
const KING_PROXIMITY_BONUS_BASE = 5 // Base for calculating proximity bonus
const REVIVAL_VALUE_MULTIPLIER = 0.8 // Multiplier for revival value (revival is valuable but not full piece value)
const ADJACENT_KING_BONUS = 50 // Large bonus for being adjacent to enemy king with special move

// Distance thresholds
const ELF_AWAKENING_KING_DISTANCE = 3 // Distance to enemy king to consider elf awakening
const ELF_AWAKENING_MIN_NEARBY_ENEMIES = 2 // Minimum nearby enemies to consider elf awakening
const ELF_AWAKENING_SCAN_RADIUS = 2 // Scan radius for nearby enemies
const ADJACENT_KING_DISTANCE = 1 // Distance considered "adjacent" to king

// Randomization
const SCORE_RANDOMIZATION_FACTOR = 0.5 // Add random 0-0.5 to scores for variety

type ScoredOption = { score: number; actions: GameAction[] }

function findKing(board: Board, player: PlayerNum): Position | null {
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const p = board[r][c]
      if (p?.type === 'king' && p.player === player) return { row: r, col: c }
    }
  }
  return null
}

function findEnemyKing(board: Board, cpuPlayer: PlayerNum): Position | null {
  return findKing(board, cpuPlayer === 1 ? 2 : 1)
}

function isUnderAttack(board: Board, pos: Position, player: PlayerNum): boolean {
  const opponent = player === 1 ? 2 : 1
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const piece = board[r][c]
      if (!piece || piece.player !== opponent) continue

      const moves = getValidMoves(board, { row: r, col: c })
      if (moves.some(m => m.row === pos.row && m.col === pos.col && m.capture)) {
        return true
      }

      if ((piece.type === 'devil' || piece.type === 'angel') && !piece.specialUsed) {
        const specialMoves = getValidMoves(board, { row: r, col: c }, { useSpecial: true })
        if (specialMoves.some(m => m.row === pos.row && m.col === pos.col && m.capture)) {
          return true
        }
      }
    }
  }
  return false
}

function isInCheck(board: Board, player: PlayerNum): boolean {
  const kingPos = findKing(board, player)
  if (!kingPos) return false
  return isUnderAttack(board, kingPos, player)
}

function wouldLeaveKingInCheck(
  board: Board,
  from: Position,
  to: Position,
  player: PlayerNum,
): boolean {
  const boardAfter = simulateMove(board, from, to)
  return isInCheck(boardAfter, player)
}

function isVulnerableToDragonSweep(
  board: Board,
  pos: Position,
  player: PlayerNum,
): boolean {
  const opponentPlayer = player === 1 ? 2 : 1
  const dragonRow = opponentPlayer === 1 ? pos.row + 1 : pos.row - 1
  if (!inBounds(dragonRow, 0)) return false

  for (let c = 0; c < COLS; c++) {
    const piece = board[dragonRow][c]
    if (piece?.type === 'dragon' && piece.player === opponentPlayer) {
      return true
    }
  }
  return false
}

function calculatePositionRisk(
  board: Board,
  pos: Position,
  pieceType: PieceType,
  player: PlayerNum,
): number {
  let risk = 0
  const pieceValue = PIECE_VALUE[pieceType]

  if (isVulnerableToDragonSweep(board, pos, player)) {
    risk += Math.min(pieceValue * DRAGON_SWEEP_RISK_MULTIPLIER, MAX_DRAGON_SWEEP_RISK)
  }

  if (isUnderAttack(board, pos, player)) {
    let isDefended = false
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const friendly = board[r][c]
        if (!friendly || friendly.player !== player) continue
        const moves = getValidMoves(board, { row: r, col: c })
        if (moves.some(m => m.row === pos.row && m.col === pos.col)) {
          isDefended = true
          break
        }
      }
      if (isDefended) break
    }

    if (!isDefended) {
      risk += pieceValue * UNDEFENDED_PIECE_RISK_MULTIPLIER
    } else {
      risk += pieceValue * DEFENDED_PIECE_RISK_MULTIPLIER
    }
  }

  return risk
}

function calculateMoveRisk(
  board: Board,
  pos: Position,
  pieceType: PieceType,
  player: PlayerNum,
): number {
  return calculatePositionRisk(board, pos, pieceType, player)
}

function kingDist(a: Position, b: Position): number {
  return Math.max(Math.abs(a.row - b.row), Math.abs(a.col - b.col))
}

function simulateMove(board: Board, from: Position, to: Position): Board {
  const b = cloneBoard(board)
  b[to.row][to.col] = b[from.row][from.col]
  b[from.row][from.col] = null
  return b
}

// Evaluate all board piece moves including special abilities
function evaluateBoardMoves(
  cpuPlayer: PlayerNum,
  board: Board,
  enemyKing: Position | null,
  inCheck: boolean,
): ScoredOption[] {
  const options: ScoredOption[] = []

  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const piece = board[r][c]
      if (!piece || piece.player !== cpuPlayer) continue
      const pos: Position = { row: r, col: c }

      const currentRisk = calculatePositionRisk(board, pos, piece.type, cpuPlayer)
      const isInDanger = currentRisk > SIGNIFICANT_RISK_THRESHOLD

      if (piece.type === 'dragon') {
        const targets = getFrontRowTargets(board, pos, cpuPlayer)
        if (targets.length > 0) {
          const fr = cpuPlayer === 1 ? r - 1 : r + 1
          const boardAfter = cloneBoard(board)
          for (let c = 0; c < COLS; c++) {
            const target = boardAfter[fr][c]
            if (target && target.player !== cpuPlayer) {
              boardAfter[fr][c] = null
            }
          }

          if (isInCheck(boardAfter, cpuPlayer)) {
            continue
          }

          const sweepScore = targets.reduce((sum, t) => {
            const p = board[t.row][t.col]
            return sum + (p ? PIECE_VALUE[p.type] : 0)
          }, 0)

          const opponentInCheck = isInCheck(boardAfter, cpuPlayer === 1 ? 2 : 1)
          const finalScore = sweepScore + (opponentInCheck ? CHECK_BONUS : 0)

          options.push({
            score: finalScore + Math.random() * SCORE_RANDOMIZATION_FACTOR,
            actions: [
              { type: 'CELL_CLICK', row: r, col: c },
              { type: 'DRAGON_FRONT_ROW' },
            ],
          })
        }
      }

      const normalMoves = getValidMoves(board, pos)
      for (const move of normalMoves) {
        if (wouldLeaveKingInCheck(board, pos, move, cpuPlayer)) {
          continue
        }

        const captured = board[move.row][move.col]
        let score = captured ? PIECE_VALUE[captured.type] : 0

        if (inCheck && piece.type === 'king') {
          score += KING_ESCAPE_CHECK_BONUS
        }

        const boardAfter = simulateMove(board, pos, move)
        const opponentInCheck = isInCheck(boardAfter, cpuPlayer === 1 ? 2 : 1)
        if (opponentInCheck) {
          score += CHECK_BONUS
        }

        const vulnerability = calculateMoveRisk(boardAfter, move, piece.type, cpuPlayer)
        score -= vulnerability

        // Bonus for escaping danger - prioritize moving endangered pieces to safety
        if (isInDanger) {
          const riskReduction = currentRisk - vulnerability
          if (riskReduction > 0) {
            score += riskReduction * RISK_REDUCTION_BONUS_MULTIPLIER
          }
        }

        if (piece.type === 'koi') {
          const evolves = cpuPlayer === 1 ? move.row <= 1 : move.row >= 4
          if (evolves) score += KOI_EVOLUTION_BONUS
        }
        if (enemyKing && !captured) {
          const curDist = kingDist(pos, enemyKing)
          const newDist = kingDist(move, enemyKing)
          if (newDist < curDist) score += APPROACH_KING_BONUS
        }

        const actions: GameAction[] = [
          { type: 'CELL_CLICK', row: r, col: c },
          { type: 'CELL_CLICK', row: move.row, col: move.col },
        ]

        if (piece.type === 'tengu' && !captured) {
          const move2opts = getValidMoves(boardAfter, move, { noCapture: true })
          if (move2opts.length > 0) {
            let best2 = move2opts[0]
            let bestScore = -1000
            for (const m2 of move2opts) {
              const boardAfter2 = simulateMove(boardAfter, move, m2)
              if (isInCheck(boardAfter2, cpuPlayer)) continue

              const vulnerability2 = calculateMoveRisk(boardAfter2, m2, 'tengu', cpuPlayer)
              let moveScore = 0
              if (enemyKing) moveScore = 10 - kingDist(m2, enemyKing)
              moveScore -= vulnerability2

              if (moveScore > bestScore) {
                bestScore = moveScore
                best2 = m2
              }
            }
            actions.push({ type: 'CELL_CLICK', row: best2.row, col: best2.col })
            score += TENGU_SECOND_MOVE_BONUS
          } else {
            actions.push({ type: 'SKIP_TENGU2' })
          }
        }

        options.push({ score: score + 1 + Math.random() * SCORE_RANDOMIZATION_FACTOR, actions })
      }

      if ((piece.type === 'devil' || piece.type === 'angel') && !piece.specialUsed) {
        const specialMoves = getValidMoves(board, pos, { useSpecial: true })
        for (const move of specialMoves) {
          if (wouldLeaveKingInCheck(board, pos, move, cpuPlayer)) {
            continue
          }

          const captured = board[move.row][move.col]
          let score = captured ? PIECE_VALUE[captured.type] + SPECIAL_MOVE_CAPTURE_BONUS : SPECIAL_MOVE_BONUS

          const boardAfter = simulateMove(board, pos, move)
          const opponentInCheck = isInCheck(boardAfter, cpuPlayer === 1 ? 2 : 1)
          if (opponentInCheck) {
            score += CHECK_BONUS
          }

          const vulnerability = calculateMoveRisk(boardAfter, move, piece.type, cpuPlayer)
          score -= vulnerability

          // Bonus for escaping danger with special moves
          if (isInDanger) {
            const riskReduction = currentRisk - vulnerability
            if (riskReduction > 0) {
              score += riskReduction * RISK_REDUCTION_BONUS_MULTIPLIER
            }
          }

          if (enemyKing && kingDist(move, enemyKing) <= ADJACENT_KING_DISTANCE) score += ADJACENT_KING_BONUS
          options.push({
            score: score + Math.random() * SCORE_RANDOMIZATION_FACTOR,
            actions: [
              { type: 'CELL_CLICK', row: r, col: c },
              { type: 'TOGGLE_SPECIAL' },
              { type: 'CELL_CLICK', row: move.row, col: move.col },
            ],
          })
        }
      }

      if (piece.type === 'witch') {
        const friendlies = getFriendlyPositions(board, cpuPlayer, pos)
        for (const target of friendlies) {
          const boardAfter = cloneBoard(board)
          const a = boardAfter[r][c]
          const b = boardAfter[target.row][target.col]
          boardAfter[r][c] = b
          boardAfter[target.row][target.col] = a

          if (isInCheck(boardAfter, cpuPlayer)) {
            continue
          }

          const forward = cpuPlayer === 1 ? target.row < r : target.row > r
          if (forward) {
            let score = WITCH_SWAP_BASE_SCORE
            const opponentInCheck = isInCheck(boardAfter, cpuPlayer === 1 ? 2 : 1)
            if (opponentInCheck) score += CHECK_BONUS

            options.push({
              score: score + Math.random() * SCORE_RANDOMIZATION_FACTOR,
              actions: [
                { type: 'CELL_CLICK', row: r, col: c },
                { type: 'ENTER_WITCH_SWAP' },
                { type: 'CELL_CLICK', row: target.row, col: target.col },
              ],
            })
          }
        }
      }

      if (piece.type === 'elf' && !piece.specialUsed) {
        // Awakening doesn't move pieces, so it won't change check status
        // But only awaken if not currently in check (want to escape first)
        if (!inCheck) {
          let shouldAwakening = false

          if (enemyKing && kingDist(pos, enemyKing) <= ELF_AWAKENING_KING_DISTANCE) {
            // Close to enemy king - awakening gives queen movement for strong attacks
            shouldAwakening = true
          } else {
            let nearbyEnemies = 0
            for (let er = 0; er < ROWS; er++) {
              for (let ec = 0; ec < COLS; ec++) {
                const enemy = board[er][ec]
                if (enemy && enemy.player !== cpuPlayer) {
                  if (kingDist(pos, { row: er, col: ec }) <= ELF_AWAKENING_SCAN_RADIUS) nearbyEnemies++
                }
              }
            }
            if (nearbyEnemies >= ELF_AWAKENING_MIN_NEARBY_ENEMIES) shouldAwakening = true
          }

          if (shouldAwakening) {
            options.push({
              score: ELF_AWAKENING_SCORE + Math.random() * SCORE_RANDOMIZATION_FACTOR,
              actions: [
                { type: 'CELL_CLICK', row: r, col: c },
                { type: 'ELF_AWAKEN' },
              ],
            })
          }
        }
      }

      if (piece.type === 'vampire' && !piece.specialUsed) {
        const isUnderThreat = isUnderAttack(board, pos, cpuPlayer)

        if (isUnderThreat) {
          options.push({
            score: VAMPIRE_PROTECTION_SCORE + Math.random() * SCORE_RANDOMIZATION_FACTOR,
            actions: [
              { type: 'CELL_CLICK', row: r, col: c },
              { type: 'VAMPIRE_PROTECT' },
            ],
          })
        }
      }
    }
  }

  return options
}

function evaluateDrops(
  state: GameState,
  cpuPlayer: PlayerNum,
  board: Board,
  enemyKing: Position | null,
): ScoredOption[] {
  const options: ScoredOption[] = []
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
        // Skip positions where Koi can't move (back row)
        if (piece.type === 'koi') {
          const isBackRow = cpuPlayer === 1 ? cell.row === 0 : cell.row === ROWS - 1
          if (isBackRow) continue
        }

        const boardAfter = cloneBoard(board)
        boardAfter[cell.row][cell.col] = { ...piece, player: cpuPlayer, specialUsed: false }

        if (isInCheck(boardAfter, cpuPlayer)) {
          continue
        }

        let score = 0
        if (piece.type === 'koi') {
          const evolves = cpuPlayer === 1 ? cell.row <= 1 : cell.row >= 4
          if (evolves) score += KOI_EVOLUTION_BONUS
        }
        if (enemyKing) score += Math.max(0, KING_PROXIMITY_BONUS_BASE - kingDist(cell, enemyKing))

        const opponentInCheck = isInCheck(boardAfter, cpuPlayer === 1 ? 2 : 1)
        if (opponentInCheck) score += CHECK_BONUS

        const vulnerability = calculateMoveRisk(boardAfter, cell, piece.type, cpuPlayer)
        score -= vulnerability

        options.push({
          score: score + 0.5 + Math.random() * SCORE_RANDOMIZATION_FACTOR,
          actions: [
            { type: 'SELECT_DROP', piece },
            { type: 'CELL_CLICK', row: cell.row, col: cell.col },
          ],
        })
      }
    }
  }

  return options
}

function evaluateRevivals(
  state: GameState,
  cpuPlayer: PlayerNum,
  board: Board,
  enemyKing: Position | null,
): ScoredOption[] {
  const options: ScoredOption[] = []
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
        const boardAfter = cloneBoard(board)
        boardAfter[cell.row][cell.col] = { ...piece, specialUsed: false, protection: 0 }

        if (isInCheck(boardAfter, cpuPlayer)) {
          continue
        }

        let score = PIECE_VALUE[piece.type] * REVIVAL_VALUE_MULTIPLIER
        if (enemyKing) score += Math.max(0, KING_PROXIMITY_BONUS_BASE - kingDist(cell, enemyKing))

        const opponentInCheck = isInCheck(boardAfter, cpuPlayer === 1 ? 2 : 1)
        if (opponentInCheck) score += CHECK_BONUS

        const vulnerability = calculateMoveRisk(boardAfter, cell, piece.type, cpuPlayer)
        score -= vulnerability

        options.push({
          score: score + Math.random() * SCORE_RANDOMIZATION_FACTOR,
          actions: [
            { type: 'SELECT_REVIVE', piece },
            { type: 'CELL_CLICK', row: cell.row, col: cell.col },
          ],
        })
      }
    }
  }

  return options
}

function selectBestOption(options: ScoredOption[]): GameAction[] {
  if (options.length === 0) return []
  let best = options[0]
  for (const opt of options) {
    if (opt.score > best.score) best = opt
  }
  return best.actions
}

export function getCpuActions(state: GameState, cpuPlayer: PlayerNum): GameAction[] {
  const board = state.board
  const enemyKing = findEnemyKing(board, cpuPlayer)
  const inCheck = isInCheck(board, cpuPlayer)

  const options: ScoredOption[] = [
    ...evaluateBoardMoves(cpuPlayer, board, enemyKing, inCheck),
    ...evaluateDrops(state, cpuPlayer, board, enemyKing),
    ...evaluateRevivals(state, cpuPlayer, board, enemyKing),
  ]

  const bestActions = selectBestOption(options)

  // If no legal moves and in check, CPU is in checkmate - resign
  if (bestActions.length === 0 && inCheck) {
    return [{ type: 'RESIGN' }]
  }

  return bestActions
}

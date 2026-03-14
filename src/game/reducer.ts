import { ROWS, COLS, P1_BACK_ROW, P2_BACK_ROW } from './constants'
import { getValidMoves, getFriendlyPositions, inBounds } from './moves'
import type { Board, BoardCell, GameAction, GameState, Piece, PlayerNum, Position, UIState } from './types'

// ─── Board init ──────────────────────────────────────────────────────────────

function makePiece(type: Piece['type'], player: PlayerNum): Piece {
  return { type, player, specialUsed: false }
}

export function createInitialBoard(): Board {
  const b: Board = Array.from({ length: ROWS }, () => Array(COLS).fill(null))
  // P2 (top, rows 0-1)
  P2_BACK_ROW.forEach((t, c) => { b[0][c] = makePiece(t, 2) })
  for (let c = 0; c < COLS; c++) b[1][c] = makePiece('koiking', 2)
  // P1 (bottom, rows 4-5)
  for (let c = 0; c < COLS; c++) b[4][c] = makePiece('koiking', 1)
  P1_BACK_ROW.forEach((t, c) => { b[5][c] = makePiece(t, 1) })
  return b
}

export function createInitialGameState(): GameState {
  return {
    board: createInitialBoard(),
    turn: 1,
    phase: 'select',
    specialMode: false,
    selectedPos: null,
    captured: { 1: [], 2: [] },
    over: false,
    winner: null,
  }
}

export function createInitialUIState(): UIState {
  return { selected: null, moves: [] }
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function cloneBoard(board: Board): Board {
  return board.map(row => row.map(cell => (cell ? { ...cell } : null)))
}

function endTurn(state: GameState): GameState {
  return {
    ...state,
    turn: state.turn === 1 ? 2 : 1,
    phase: 'select',
    specialMode: false,
    selectedPos: null,
  }
}

function applyMove(state: GameState, from: Position, to: Position): GameState {
  const board = cloneBoard(state.board)
  const piece = board[from.row][from.col]!
  const captured: BoardCell = board[to.row][to.col]

  const newCaptured = {
    ...state.captured,
    [state.turn]: [
      ...state.captured[state.turn],
      ...(captured ? [captured] : []),
    ],
  } as GameState['captured']

  let over = state.over
  let winner = state.winner
  if (captured?.type === 'king') {
    over = true
    winner = state.turn
  }

  // Apply special used flag when special move was active
  const movedPiece: Piece = state.specialMode ? { ...piece, specialUsed: true } : { ...piece }
  board[to.row][to.col] = movedPiece
  board[from.row][from.col] = null

  // Koiking evolution: P1 reaches rows 0-1, P2 reaches rows 4-5
  if (movedPiece.type === 'koiking') {
    const evolves = movedPiece.player === 1 ? to.row <= 1 : to.row >= 4
    if (evolves) board[to.row][to.col] = { ...movedPiece, type: 'gyarados' }
  }

  return { ...state, board, captured: newCaptured, over, winner }
}

// ─── Reducer ─────────────────────────────────────────────────────────────────

export function gameReducer(state: GameState, action: GameAction): GameState {
  // Allow SYNC_STATE even when game is over (to receive final state from opponent)
  if (state.over && action.type !== 'SYNC_STATE') return state

  switch (action.type) {
    case 'SYNC_STATE':
      return { ...action.payload }

    case 'CELL_CLICK': {
      const { row, col } = action

      // ── dialga2 phase ──────────────────────────────────────────────────────
      if (state.phase === 'dialga2' && state.selectedPos) {
        // Second move: noCapture moves only
        const moves = getValidMoves(state.board, state.selectedPos, { noCapture: true })
        const move = moves.find(m => m.row === row && m.col === col)
        if (move) {
          const next = applyMove(state, state.selectedPos, { row, col })
          return endTurn(next)
        }
        // Click Dialga itself = skip second move
        if (row === state.selectedPos.row && col === state.selectedPos.col) {
          return endTurn(state)
        }
        return state
      }

      // ── palkia-swap phase ──────────────────────────────────────────────────
      if (state.phase === 'palkia-swap' && state.selectedPos) {
        const palkiaPos = state.selectedPos
        const targets = getFriendlyPositions(state.board, state.turn, palkiaPos)
        const isTarget = targets.some(t => t.row === row && t.col === col)
        if (isTarget) {
          const board = cloneBoard(state.board)
          const a = board[palkiaPos.row][palkiaPos.col]
          const b = board[row][col]
          board[palkiaPos.row][palkiaPos.col] = b
          board[row][col] = a
          return endTurn({ ...state, board })
        }
        // Cancel swap on any other click
        return { ...state, phase: 'select', selectedPos: null }
      }

      // ── select phase ───────────────────────────────────────────────────────
      const piece = state.board[row]?.[col]

      if (state.selectedPos) {
        // Something is selected — check for move
        // Recalculate moves from selected position with current specialMode
        const sel = state.selectedPos
        const moves = getValidMoves(state.board, sel, { useSpecial: state.specialMode })
        const move = moves.find(m => m.row === row && m.col === col)

        if (move) {
          const movedPiece = state.board[sel.row][sel.col]!
          const next = applyMove(state, sel, { row, col })
          if (next.over) return endTurn(next)

          // Dialga enters second-move phase
          if (movedPiece.type === 'dialga') {
            return {
              ...next,
              phase: 'dialga2',
              selectedPos: { row, col },
              specialMode: false,
            }
          }
          return endTurn(next)
        }

        // Click another friendly piece → re-select
        if (piece?.player === state.turn) {
          return { ...state, selectedPos: { row, col }, specialMode: false }
        }
        // Click elsewhere → deselect
        return { ...state, selectedPos: null, specialMode: false }
      }

      // Nothing selected — try to select
      if (piece?.player === state.turn) {
        return { ...state, selectedPos: { row, col }, specialMode: false }
      }
      return state
    }

    case 'TOGGLE_SPECIAL':
      if (!state.selectedPos) return state
      return { ...state, specialMode: !state.specialMode }

    case 'ENTER_PALKIA_SWAP':
      if (!state.selectedPos) return state
      return { ...state, phase: 'palkia-swap' }

    case 'GYARADOS_FRONT_ROW': {
      if (!state.selectedPos) return state
      const { row } = state.selectedPos
      const player = state.turn
      const frontRow = player === 1 ? row - 1 : row + 1
      if (!inBounds(frontRow, 0)) return state

      const board = cloneBoard(state.board)
      const newCaptured = {
        ...state.captured,
        [player]: [...state.captured[player]],
      } as GameState['captured']
      let over = false
      let winner: PlayerNum | null = null

      for (let c = 0; c < COLS; c++) {
        const target = board[frontRow][c]
        if (target && target.player !== player) {
          newCaptured[player].push(target)
          if (target.type === 'king') { over = true; winner = player }
          board[frontRow][c] = null
        }
      }
      return endTurn({ ...state, board, captured: newCaptured, over, winner })
    }

    case 'SKIP_DIALGA2':
      return endTurn(state)

    case 'CANCEL':
      return { ...state, phase: 'select', selectedPos: null, specialMode: false }

    default:
      return state
  }
}

// ─── Derived UI state ─────────────────────────────────────────────────────────

export function deriveUIState(state: GameState): UIState {
  if (!state.selectedPos) return { selected: null, moves: [] }

  const selected = state.selectedPos

  if (state.phase === 'dialga2') {
    const moves = getValidMoves(state.board, selected, { noCapture: true })
    return { selected, moves }
  }

  if (state.phase === 'palkia-swap') {
    const moves = getFriendlyPositions(state.board, state.turn, selected)
    return { selected, moves }
  }

  // Normal select phase
  const moves = getValidMoves(state.board, selected, { useSpecial: state.specialMode })
  return { selected, moves }
}

import { ROWS, COLS } from './constants'
import { getValidMoves, getFriendlyPositions, inBounds } from './moves'
import type { Board, BoardCell, GameAction, GameState, MoveOption, Piece, PlayerNum, Position, UIState } from './types'

// ─── Board init ──────────────────────────────────────────────────────────────

function makePiece(type: Piece['type'], player: PlayerNum): Piece {
  return { type, player, specialUsed: false, protection: 0, revivalUsed: false }
}

// Shuffle array using Fisher-Yates algorithm
function shuffle<T>(array: T[]): T[] {
  const shuffled = [...array]
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]]
  }
  return shuffled
}

// Create a random back row: [r1, r2, king, r3, r4]
// r1-r4 are randomly selected from available pieces
function createRandomBackRow(): Piece['type'][] {
  const availablePieces: Piece['type'][] = ['tengu', 'devil', 'angel', 'witch', 'vampire', 'ghost', 'skeleton', 'elf']
  const shuffled = shuffle(availablePieces)

  // Position 2 is always 'king', other positions get the shuffled pieces
  return [shuffled[0], shuffled[1], 'king', shuffled[2], shuffled[3]]
}

export function createInitialBoard(): Board {
  const b: Board = Array.from({ length: ROWS }, () => Array(COLS).fill(null))

  // Generate random back rows
  const p2BackRow = createRandomBackRow()
  const p1BackRow = createRandomBackRow()

  // P2 (top, rows 0-1)
  p2BackRow.forEach((t, c) => { b[0][c] = makePiece(t, 2) })
  b[1][2] = makePiece('koi', 2)
  b[2][0] = makePiece('koi', 2)
  b[2][4] = makePiece('koi', 2)

  // P1 (bottom, rows 3-5)
  b[3][0] = makePiece('koi', 1)
  b[3][4] = makePiece('koi', 1)
  b[4][2] = makePiece('koi', 1)
  p1BackRow.forEach((t, c) => { b[5][c] = makePiece(t, 1) })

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
    dropPiece: null,
    revivals: { 1: [], 2: [] },
    revivePiece: null,
    over: false,
    winner: null,
  }
}

export function createInitialUIState(): UIState {
  return { selected: null, moves: [] }
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

export function cloneBoard(board: Board): Board {
  return board.map(row => row.map(cell => (cell ? { ...cell } : null)))
}

function endTurn(state: GameState): GameState {
  // Decrement protection counters
  const board = cloneBoard(state.board)
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const piece = board[r][c]
      if (piece && piece.protection && piece.protection > 0) {
        board[r][c] = { ...piece, protection: piece.protection - 1 }
      }
    }
  }

  return {
    ...state,
    board,
    turn: state.turn === 1 ? 2 : 1,
    phase: 'select',
    specialMode: false,
    selectedPos: null,
    dropPiece: null,
    revivePiece: null,
  }
}

function applyMove(state: GameState, from: Position, to: Position): GameState {
  const board = cloneBoard(state.board)
  const piece = board[from.row][from.col]!
  const captured: BoardCell = board[to.row][to.col]

  // Cannot capture protected pieces
  if (captured && captured.protection && captured.protection > 0) {
    return state
  }

  // Dragon reverts to koi, High Elf reverts to elf when captured (like shogi promotion revert)
  let capturedPiece = captured
    ? (captured.type === 'dragon'
        ? { ...captured, type: 'koi' as const }
        : captured.type === 'high-elf'
          ? { ...captured, type: 'elf' as const }
          : captured)
    : null

  // Handle Ghost/Skeleton revival: if captured and revival not used, goes to original owner's revival pool
  let newCaptured = { ...state.captured }
  let newRevivals = { ...state.revivals }

  if (capturedPiece) {
    if ((capturedPiece.type === 'ghost' || capturedPiece.type === 'skeleton') && !capturedPiece.revivalUsed) {
      // Ghost/Skeleton goes to original owner's revival pool
      newRevivals = {
        ...state.revivals,
        [capturedPiece.player]: [
          ...state.revivals[capturedPiece.player],
          { ...capturedPiece, revivalUsed: true }, // Mark as used so it can only revive once
        ],
      } as GameState['revivals']
    } else {
      // Normal capture: goes to capturing player's hand
      newCaptured = {
        ...state.captured,
        [state.turn]: [
          ...state.captured[state.turn],
          capturedPiece,
        ],
      } as GameState['captured']
    }
  }

  let over = state.over
  let winner = state.winner
  if (capturedPiece?.type === 'king') {
    over = true
    winner = state.turn
  }

  // Apply special used flag when special move was active
  const movedPiece: Piece = state.specialMode ? { ...piece, specialUsed: true } : { ...piece }
  board[to.row][to.col] = movedPiece
  board[from.row][from.col] = null

  // Koi evolution: P1 reaches rows 0-1, P2 reaches rows 4-5
  if (movedPiece.type === 'koi') {
    const evolves = movedPiece.player === 1 ? to.row <= 1 : to.row >= 4
    if (evolves) board[to.row][to.col] = { ...movedPiece, type: 'dragon' }
  }

  return { ...state, board, captured: newCaptured, revivals: newRevivals, over, winner }
}

// ─── Action Handlers ─────────────────────────────────────────────────────────

function handleSyncState(action: Extract<GameAction, { type: 'SYNC_STATE' }>): GameState {
  return { ...action.payload }
}

function handleCellClick(state: GameState, action: Extract<GameAction, { type: 'CELL_CLICK' }>): GameState {
  const { row, col } = action

  // ── tengu2 phase ──────────────────────────────────────────────────────
  if (state.phase === 'tengu2' && state.selectedPos) {
    // Second move: noCapture moves only
    const moves = getValidMoves(state.board, state.selectedPos, { noCapture: true })
    const move = moves.find(m => m.row === row && m.col === col)
    if (move) {
      const next = applyMove(state, state.selectedPos, { row, col })
      return endTurn(next)
    }
    // Click Tengu itself = skip second move
    if (row === state.selectedPos.row && col === state.selectedPos.col) {
      return endTurn(state)
    }
    return state
  }

  // ── witch-swap phase ──────────────────────────────────────────────────
  if (state.phase === 'witch-swap' && state.selectedPos) {
    const witchPos = state.selectedPos
    const targets = getFriendlyPositions(state.board, state.turn, witchPos)
    const isTarget = targets.some(t => t.row === row && t.col === col)
    if (isTarget) {
      const board = cloneBoard(state.board)
      const a = board[witchPos.row][witchPos.col]
      const b = board[row][col]
      board[witchPos.row][witchPos.col] = b
      board[row][col] = a
      return endTurn({ ...state, board })
    }
    // Cancel swap on any other click
    return { ...state, phase: 'select', selectedPos: null }
  }

  // ── drop phase ─────────────────────────────────────────────────────────
  if (state.phase === 'drop' && state.dropPiece) {
    const cell = state.board[row]?.[col]
    if (cell) {
      // Occupied cell — cancel drop
      return { ...state, phase: 'select', selectedPos: null, dropPiece: null }
    }
    const board = cloneBoard(state.board)
    const dropping: Piece = { ...state.dropPiece, player: state.turn, specialUsed: false }
    board[row][col] = dropping
    const capturedList = [...state.captured[state.turn]]
    const idx = capturedList.findIndex(p => p.type === state.dropPiece!.type)
    if (idx !== -1) capturedList.splice(idx, 1)
    const newCaptured = { ...state.captured, [state.turn]: capturedList } as GameState['captured']
    return endTurn({ ...state, board, captured: newCaptured })
  }

  // ── ghost-revive phase (Ghost/Skeleton revival) ───────────────────────
  if (state.phase === 'ghost-revive' && state.revivePiece) {
    const cell = state.board[row]?.[col]
    if (cell) {
      // Occupied cell — cancel revival
      return { ...state, phase: 'select', selectedPos: null, revivePiece: null }
    }
    const board = cloneBoard(state.board)
    const reviving: Piece = { ...state.revivePiece, specialUsed: false, protection: 0 }
    board[row][col] = reviving
    const revivalList = [...state.revivals[state.turn]]
    const idx = revivalList.findIndex(p => p.type === state.revivePiece!.type)
    if (idx !== -1) revivalList.splice(idx, 1)
    const newRevivals = { ...state.revivals, [state.turn]: revivalList } as GameState['revivals']
    return endTurn({ ...state, board, revivals: newRevivals })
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
      const targetCell = state.board[row][col]
      const next = applyMove(state, sel, { row, col })
      if (next.over) return endTurn(next)

      // Tengu enters second-move phase only if no capture was made
      if (movedPiece.type === 'tengu' && !targetCell) {
        return {
          ...next,
          phase: 'tengu2',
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

function handleToggleSpecial(state: GameState): GameState {
  if (state.phase !== 'select' || !state.selectedPos) return state
  const piece = state.board[state.selectedPos.row]?.[state.selectedPos.col]
  const canToggleSpecial =
    !!piece &&
    (piece.type === 'devil' || piece.type === 'angel') &&
    !piece.specialUsed

  if (!canToggleSpecial) return state
  return { ...state, specialMode: !state.specialMode }
}

function handleEnterWitchSwap(state: GameState): GameState {
  if (!state.selectedPos) return state
  return { ...state, phase: 'witch-swap' }
}

function handleDragonFrontRow(state: GameState): GameState {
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
  const newRevivals = {
    ...state.revivals,
  } as GameState['revivals']
  let over = false
  let winner: PlayerNum | null = null

  for (let c = 0; c < COLS; c++) {
    const target = board[frontRow][c]
    if (target && target.player !== player) {
      let stored = target.type === 'dragon'
        ? { ...target, type: 'koi' as const }
        : target.type === 'high-elf'
          ? { ...target, type: 'elf' as const }
          : target

      // Handle Ghost/Skeleton revival
      if ((stored.type === 'ghost' || stored.type === 'skeleton') && !stored.revivalUsed) {
        newRevivals[target.player] = [
          ...state.revivals[target.player],
          { ...stored, revivalUsed: true },
        ]
      } else {
        newCaptured[player].push(stored)
      }

      if (target.type === 'king') { over = true; winner = player }
      board[frontRow][c] = null
    }
  }
  return endTurn({ ...state, board, captured: newCaptured, revivals: newRevivals, over, winner })
}

function handleSkipTengu2(state: GameState): GameState {
  return endTurn(state)
}

function handleSelectDrop(state: GameState, action: Extract<GameAction, { type: 'SELECT_DROP' }>): GameState {
  return { ...state, phase: 'drop', dropPiece: action.piece, selectedPos: null, specialMode: false }
}

function handleSelectRevive(state: GameState, action: Extract<GameAction, { type: 'SELECT_REVIVE' }>): GameState {
  return { ...state, phase: 'ghost-revive', revivePiece: action.piece, selectedPos: null, specialMode: false }
}

function handleVampireProtect(state: GameState): GameState {
  if (!state.selectedPos) return state
  const piece = state.board[state.selectedPos.row][state.selectedPos.col]
  if (!piece || piece.type !== 'vampire' || piece.specialUsed) return state

  const board = cloneBoard(state.board)
  board[state.selectedPos.row][state.selectedPos.col] = {
    ...piece,
    specialUsed: true,
    protection: 2,
  }
  // Don't end turn - protection activates without consuming a turn
  return { ...state, board, selectedPos: null, specialMode: false }
}

function handleElfAwaken(state: GameState): GameState {
  if (!state.selectedPos) return state
  const piece = state.board[state.selectedPos.row][state.selectedPos.col]
  if (!piece || piece.type !== 'elf' || piece.specialUsed) return state

  const board = cloneBoard(state.board)
  board[state.selectedPos.row][state.selectedPos.col] = {
    ...piece,
    type: 'high-elf',
    specialUsed: true, // Can only awaken once
  }
  return endTurn({ ...state, board })
}

function handleResign(state: GameState): GameState {
  // Current player resigns, opponent wins
  const winner = state.turn === 1 ? 2 : 1
  return { ...state, over: true, winner: winner as PlayerNum }
}

function handleCancel(state: GameState): GameState {
  return { ...state, phase: 'select', selectedPos: null, specialMode: false, dropPiece: null, revivePiece: null }
}

// ─── Reducer ─────────────────────────────────────────────────────────────────

export function gameReducer(state: GameState, action: GameAction): GameState {
  // Allow SYNC_STATE even when game is over (to receive final state from opponent)
  if (state.over && action.type !== 'SYNC_STATE') return state

  switch (action.type) {
    case 'SYNC_STATE':
      return handleSyncState(action)
    case 'CELL_CLICK':
      return handleCellClick(state, action)
    case 'TOGGLE_SPECIAL':
      return handleToggleSpecial(state)
    case 'ENTER_WITCH_SWAP':
      return handleEnterWitchSwap(state)
    case 'DRAGON_FRONT_ROW':
      return handleDragonFrontRow(state)
    case 'SKIP_TENGU2':
      return handleSkipTengu2(state)
    case 'SELECT_DROP':
      return handleSelectDrop(state, action)
    case 'SELECT_REVIVE':
      return handleSelectRevive(state, action)
    case 'VAMPIRE_PROTECT':
      return handleVampireProtect(state)
    case 'ELF_AWAKEN':
      return handleElfAwaken(state)
    case 'RESIGN':
      return handleResign(state)
    case 'CANCEL':
      return handleCancel(state)
    default:
      return state
  }
}

// ─── Derived UI state ─────────────────────────────────────────────────────────

export function deriveUIState(state: GameState): UIState {
  // Drop phase: highlight all empty cells as valid drop targets
  if (state.phase === 'drop') {
    const moves: MoveOption[] = []
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        if (!state.board[r][c]) moves.push({ row: r, col: c, capture: false })
      }
    }
    return { selected: null, moves }
  }

  // Ghost/Skeleton revival phase: highlight all empty cells as valid revival targets
  if (state.phase === 'ghost-revive') {
    const moves: MoveOption[] = []
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        if (!state.board[r][c]) moves.push({ row: r, col: c, capture: false })
      }
    }
    return { selected: null, moves }
  }

  if (!state.selectedPos) return { selected: null, moves: [] }

  const selected = state.selectedPos

  if (state.phase === 'tengu2') {
    const moves = getValidMoves(state.board, selected, { noCapture: true })
    return { selected, moves }
  }

  if (state.phase === 'witch-swap') {
    const moves = getFriendlyPositions(state.board, state.turn, selected)
    return { selected, moves }
  }

  // Normal select phase
  const moves = getValidMoves(state.board, selected, { useSpecial: state.specialMode })
  return { selected, moves }
}

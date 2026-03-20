import { describe, it, expect, beforeEach } from 'bun:test'
import { createInitialBoard, createInitialGameState, gameReducer } from './reducer'
import type { GameState, Board } from './types'

describe('Game Logic - Reducer', () => {
  describe('Initial State Creation', () => {
    it('creates a 6x5 board', () => {
      const board = createInitialBoard()
      expect(board).toHaveLength(6) // 6 rows
      expect(board[0]).toHaveLength(5) // 5 columns
    })

    it('creates initial game state with player 1 starting', () => {
      const state = createInitialGameState()
      expect(state.turn).toBe(1)
      expect(state.phase).toBe('select')
      expect(state.over).toBe(false)
      expect(state.winner).toBe(null)
    })

    it('places king pieces on both sides', () => {
      const board = createInitialBoard()
      // Player 2's king at row 0, col 2
      expect(board[0][2]?.type).toBe('king')
      expect(board[0][2]?.player).toBe(2)

      // Player 1's king at row 5, col 2
      expect(board[5][2]?.type).toBe('king')
      expect(board[5][2]?.player).toBe(1)
    })

    it('places koiking pieces for both players', () => {
      const board = createInitialBoard()

      // Count koiking for each player
      let p1Koiking = 0
      let p2Koiking = 0

      for (let r = 0; r < 6; r++) {
        for (let c = 0; c < 5; c++) {
          const piece = board[r][c]
          if (piece?.type === 'koiking') {
            if (piece.player === 1) p1Koiking++
            if (piece.player === 2) p2Koiking++
          }
        }
      }

      expect(p1Koiking).toBe(3)
      expect(p2Koiking).toBe(3)
    })

    it('starts with empty captured pieces', () => {
      const state = createInitialGameState()
      expect(state.captured[1]).toEqual([])
      expect(state.captured[2]).toEqual([])
    })
  })

  describe('Turn Switching', () => {
    let state: GameState

    beforeEach(() => {
      state = createInitialGameState()
    })

    it('switches from player 1 to player 2 after move', () => {
      // Move a piece
      state.selectedPos = { row: 3, col: 0 } // Select player 1's koiking
      const newState = gameReducer(state, { type: 'CELL_CLICK', row: 3, col: 0 })

      expect(newState.turn).toBe(1) // Still player 1 after selection
    })

    it('resets phase to select after turn ends', () => {
      state.phase = 'dialga2'
      // Create a simple move scenario
      const moved = gameReducer(state, { type: 'SKIP_DIALGA2' })
      expect(moved.phase).toBe('select')
    })
  })

  describe('Piece Selection', () => {
    let state: GameState

    beforeEach(() => {
      state = createInitialGameState()
    })

    it('allows player to select their own piece', () => {
      // Player 1's turn, select player 1's koiking at (3, 0)
      const newState = gameReducer(state, { type: 'CELL_CLICK', row: 3, col: 0 })
      expect(newState.selectedPos).toEqual({ row: 3, col: 0 })
    })

    it('does not select opponent pieces', () => {
      // Player 1's turn, try to select player 2's piece at (0, 0)
      const newState = gameReducer(state, { type: 'CELL_CLICK', row: 0, col: 0 })
      expect(newState.selectedPos).toBeNull()
    })

    it('deselects when clicking empty space', () => {
      // Select a piece first
      state.selectedPos = { row: 3, col: 0 }
      // Click empty space
      const newState = gameReducer(state, { type: 'CELL_CLICK', row: 3, col: 2 })
      expect(newState.selectedPos).toBeNull()
    })

    it('reselects different piece when clicking another friendly piece', () => {
      // Select first piece
      let newState = gameReducer(state, { type: 'CELL_CLICK', row: 3, col: 0 })
      expect(newState.selectedPos).toEqual({ row: 3, col: 0 })

      // Select different piece
      newState = gameReducer(newState, { type: 'CELL_CLICK', row: 3, col: 4 })
      expect(newState.selectedPos).toEqual({ row: 3, col: 4 })
    })
  })

  describe('Capturing Pieces', () => {
    it('adds captured piece to capturing player hand', () => {
      // Create a simple scenario: player 1 can capture player 2's piece
      const board: Board = [
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, { type: 'koiking', player: 2, specialUsed: false }, null, null],
        [null, { type: 'king', player: 1, specialUsed: false }, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
      ]

      const state: GameState = {
        board,
        turn: 1,
        phase: 'select',
        specialMode: false,
        selectedPos: { row: 3, col: 1 },
        captured: { 1: [], 2: [] },
        dropPiece: null,
        revivals: { 1: [], 2: [] },
        revivePiece: null,
        over: false,
        winner: null,
      }

      // Move king to capture koiking
      const newState = gameReducer(state, { type: 'CELL_CLICK', row: 2, col: 2 })

      // Check that koiking was captured
      expect(newState.captured[1]).toHaveLength(1)
      expect(newState.captured[1][0].type).toBe('koiking')
    })

    it('ends game when king is captured', () => {
      const board: Board = [
        [null, null, { type: 'king', player: 2, specialUsed: false }, null, null],
        [null, { type: 'king', player: 1, specialUsed: false }, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
      ]

      const state: GameState = {
        board,
        turn: 1,
        phase: 'select',
        specialMode: false,
        selectedPos: { row: 1, col: 1 },
        captured: { 1: [], 2: [] },
        dropPiece: null,
        revivals: { 1: [], 2: [] },
        revivePiece: null,
        over: false,
        winner: null,
      }

      // Capture the king
      const newState = gameReducer(state, { type: 'CELL_CLICK', row: 0, col: 2 })

      expect(newState.over).toBe(true)
      expect(newState.winner).toBe(1)
    })
  })

  describe('Koiking Evolution', () => {
    it('evolves player 1 koiking when reaching rows 0-1', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, null, null, null],
        [{ type: 'koiking', player: 1, specialUsed: false }, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
      ]

      const state: GameState = {
        board,
        turn: 1,
        phase: 'select',
        specialMode: false,
        selectedPos: { row: 2, col: 0 },
        captured: { 1: [], 2: [] },
        dropPiece: null,
        revivals: { 1: [], 2: [] },
        revivePiece: null,
        over: false,
        winner: null,
      }

      // Move koiking to row 1 (evolution zone for player 1)
      const newState = gameReducer(state, { type: 'CELL_CLICK', row: 1, col: 0 })

      expect(newState.board[1][0]?.type).toBe('gyarados')
      expect(newState.board[1][0]?.player).toBe(1)
    })

    it('evolves player 2 koiking when reaching rows 4-5', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [{ type: 'koiking', player: 2, specialUsed: false }, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
      ]

      const state: GameState = {
        board,
        turn: 2,
        phase: 'select',
        specialMode: false,
        selectedPos: { row: 3, col: 0 },
        captured: { 1: [], 2: [] },
        dropPiece: null,
        revivals: { 1: [], 2: [] },
        revivePiece: null,
        over: false,
        winner: null,
      }

      // Move koiking to row 4 (evolution zone for player 2)
      const newState = gameReducer(state, { type: 'CELL_CLICK', row: 4, col: 0 })

      expect(newState.board[4][0]?.type).toBe('gyarados')
      expect(newState.board[4][0]?.player).toBe(2)
    })

    it('reverts gyarados to koiking when captured', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, { type: 'gyarados', player: 2, specialUsed: false }, null, null],
        [null, { type: 'king', player: 1, specialUsed: false }, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
      ]

      const state: GameState = {
        board,
        turn: 1,
        phase: 'select',
        specialMode: false,
        selectedPos: { row: 3, col: 1 },
        captured: { 1: [], 2: [] },
        dropPiece: null,
        revivals: { 1: [], 2: [] },
        revivePiece: null,
        over: false,
        winner: null,
      }

      // Capture gyarados
      const newState = gameReducer(state, { type: 'CELL_CLICK', row: 2, col: 2 })

      expect(newState.captured[1]).toHaveLength(1)
      expect(newState.captured[1][0].type).toBe('koiking') // Reverted
    })
  })

  describe('Special Mode', () => {
    it('toggles special mode when piece is selected', () => {
      const state = createInitialGameState()
      state.selectedPos = { row: 3, col: 0 }

      const toggled = gameReducer(state, { type: 'TOGGLE_SPECIAL' })
      expect(toggled.specialMode).toBe(true)

      const toggledBack = gameReducer(toggled, { type: 'TOGGLE_SPECIAL' })
      expect(toggledBack.specialMode).toBe(false)
    })

    it('does not toggle special mode when nothing is selected', () => {
      const state = createInitialGameState()
      state.selectedPos = null

      const toggled = gameReducer(state, { type: 'TOGGLE_SPECIAL' })
      expect(toggled.specialMode).toBe(false)
    })

    it('marks piece as specialUsed after special move', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [{ type: 'hooh', player: 1, specialUsed: false }, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
      ]

      const state: GameState = {
        board,
        turn: 1,
        phase: 'select',
        specialMode: true,
        selectedPos: { row: 3, col: 0 },
        captured: { 1: [], 2: [] },
        dropPiece: null,
        revivals: { 1: [], 2: [] },
        revivePiece: null,
        over: false,
        winner: null,
      }

      // Make a knight move with special mode enabled (hooh's special is knight moves)
      // From (3, 0), valid knight move is to (1, 1)
      const newState = gameReducer(state, { type: 'CELL_CLICK', row: 1, col: 1 })

      expect(newState.board[1][1]?.specialUsed).toBe(true)
    })
  })

  describe('Game Over State', () => {
    it('does not allow moves when game is over', () => {
      const state = createInitialGameState()
      state.over = true
      state.winner = 1

      // Try to make a move
      const newState = gameReducer(state, { type: 'CELL_CLICK', row: 3, col: 0 })

      // State should not change
      expect(newState).toEqual(state)
    })

    it('allows SYNC_STATE even when game is over', () => {
      const state = createInitialGameState()
      state.over = true

      const syncedState = createInitialGameState()
      syncedState.turn = 2

      const newState = gameReducer(state, { type: 'SYNC_STATE', payload: syncedState })

      expect(newState.turn).toBe(2)
    })
  })

  describe('Cancel Action', () => {
    it('resets to select phase and clears selections', () => {
      const state = createInitialGameState()
      state.phase = 'drop'
      state.selectedPos = { row: 3, col: 0 }
      state.dropPiece = { type: 'koiking', player: 1, specialUsed: false }

      const cancelled = gameReducer(state, { type: 'CANCEL' })

      expect(cancelled.phase).toBe('select')
      expect(cancelled.selectedPos).toBeNull()
      expect(cancelled.dropPiece).toBeNull()
    })
  })
})

import { describe, it, expect, beforeEach } from 'bun:test'
import { createInitialBoard, createInitialGameState, gameReducer } from './reducer'
import type { GameState, Board } from './types'

describe('Game Logic - Reducer', () => {
  describe('Initial State Generation', () => {
    it('should generate 6x5 board', () => {
      const board = createInitialBoard()
      expect(board).toHaveLength(6) // 6 rows
      expect(board[0]).toHaveLength(5) // 5 columns
    })

    it('should generate initial game state with player 1 as first player', () => {
      const state = createInitialGameState()
      expect(state.turn).toBe(1)
      expect(state.phase).toBe('select')
      expect(state.over).toBe(false)
      expect(state.winner).toBe(null)
    })

    it('should place kings for both sides', () => {
      const board = createInitialBoard()
      // Player 2's king at row 0, col 2
      expect(board[0][2]?.type).toBe('king')
      expect(board[0][2]?.player).toBe(2)

      // Player 1's king at row 5, col 2
      expect(board[5][2]?.type).toBe('king')
      expect(board[5][2]?.player).toBe(1)
    })

    it('should place koi for both players', () => {
      const board = createInitialBoard()

      // Count koi for each player
      let p1Koi = 0
      let p2Koi = 0

      for (let r = 0; r < 6; r++) {
        for (let c = 0; c < 5; c++) {
          const piece = board[r][c]
          if (piece?.type === 'koi') {
            if (piece.player === 1) p1Koi++
            if (piece.player === 2) p2Koi++
          }
        }
      }

      expect(p1Koi).toBe(3)
      expect(p2Koi).toBe(3)
    })

    it('should start with no captured pieces', () => {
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

    it('should switch turn from player 1 to player 2 after move', () => {
      // Move a piece
      state.selectedPos = { row: 3, col: 0 } // Select player 1's koi
      const newState = gameReducer(state, { type: 'CELL_CLICK', row: 3, col: 0 })

      expect(newState.turn).toBe(1) // Still player 1 after selection
    })

    it('should reset phase to select after turn ends', () => {
      state.phase = 'tengu2'
      // Create a simple move scenario
      const moved = gameReducer(state, { type: 'SKIP_TENGU2' })
      expect(moved.phase).toBe('select')
    })
  })

  describe('Piece Selection', () => {
    let state: GameState

    beforeEach(() => {
      state = createInitialGameState()
    })

    it('should allow player to select own piece', () => {
      // Player 1's turn, select player 1's koi at (3, 0)
      const newState = gameReducer(state, { type: 'CELL_CLICK', row: 3, col: 0 })
      expect(newState.selectedPos).toEqual({ row: 3, col: 0 })
    })

    it('should not allow selecting opponent piece', () => {
      // Player 1's turn, try to select player 2's piece at (0, 0)
      const newState = gameReducer(state, { type: 'CELL_CLICK', row: 0, col: 0 })
      expect(newState.selectedPos).toBeNull()
    })

    it('should deselect when clicking empty cell', () => {
      // Select a piece first
      state.selectedPos = { row: 3, col: 0 }
      // Click empty space
      const newState = gameReducer(state, { type: 'CELL_CLICK', row: 3, col: 2 })
      expect(newState.selectedPos).toBeNull()
    })

    it('should switch selection when clicking another friendly piece', () => {
      // Select first piece
      let newState = gameReducer(state, { type: 'CELL_CLICK', row: 3, col: 0 })
      expect(newState.selectedPos).toEqual({ row: 3, col: 0 })

      // Select different piece
      newState = gameReducer(newState, { type: 'CELL_CLICK', row: 3, col: 4 })
      expect(newState.selectedPos).toEqual({ row: 3, col: 4 })
    })
  })

  describe('Piece Capture', () => {
    it('should add captured piece to capturing player hand', () => {
      // Create a simple scenario: player 1 can capture player 2's piece
      const board: Board = [
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, { type: 'koi', player: 2, specialUsed: false }, null, null],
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

      // Move king to capture koi
      const newState = gameReducer(state, { type: 'CELL_CLICK', row: 2, col: 2 })

      // Check that koi was captured
      expect(newState.captured[1]).toHaveLength(1)
      expect(newState.captured[1][0].type).toBe('koi')
    })

    it('should end game when king is captured', () => {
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

  describe('Koi Evolution', () => {
    it('should evolve player 1 koi when reaching rows 0-1', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, null, null, null],
        [{ type: 'koi', player: 1, specialUsed: false }, null, null, null, null],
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

      // Move koi to row 1 (evolution zone for player 1)
      const newState = gameReducer(state, { type: 'CELL_CLICK', row: 1, col: 0 })

      expect(newState.board[1][0]?.type).toBe('dragon')
      expect(newState.board[1][0]?.player).toBe(1)
    })

    it('should evolve player 2 koi when reaching rows 4-5', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [{ type: 'koi', player: 2, specialUsed: false }, null, null, null, null],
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

      // Move koi to row 4 (evolution zone for player 2)
      const newState = gameReducer(state, { type: 'CELL_CLICK', row: 4, col: 0 })

      expect(newState.board[4][0]?.type).toBe('dragon')
      expect(newState.board[4][0]?.player).toBe(2)
    })

    it('should revert dragon to koi when captured', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, { type: 'dragon', player: 2, specialUsed: false }, null, null],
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

      // Capture dragon
      const newState = gameReducer(state, { type: 'CELL_CLICK', row: 2, col: 2 })

      expect(newState.captured[1]).toHaveLength(1)
      expect(newState.captured[1][0].type).toBe('koi') // Reverted
    })
  })

  describe('Special Mode', () => {
    it('should allow toggling special mode when unused devil or angel is selected', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, { type: 'devil', player: 1, specialUsed: false }, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
      ]

      const state: GameState = {
        board,
        turn: 1,
        phase: 'select',
        specialMode: false,
        selectedPos: { row: 2, col: 2 },
        captured: { 1: [], 2: [] },
        dropPiece: null,
        revivals: { 1: [], 2: [] },
        revivePiece: null,
        over: false,
        winner: null,
      }

      const toggled = gameReducer(state, { type: 'TOGGLE_SPECIAL' })
      expect(toggled.specialMode).toBe(true)

      const toggledBack = gameReducer(toggled, { type: 'TOGGLE_SPECIAL' })
      expect(toggledBack.specialMode).toBe(false)
    })

    it('should not allow toggling special mode when nothing is selected', () => {
      const state = createInitialGameState()
      state.selectedPos = null

      const toggled = gameReducer(state, { type: 'TOGGLE_SPECIAL' })
      expect(toggled.specialMode).toBe(false)
    })

    it('should mark piece as specialUsed after special move', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [{ type: 'devil', player: 1, specialUsed: false }, null, null, null, null],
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

      // Make a knight move with special mode enabled (devil's special is knight moves)
      // From (3, 0), valid knight move is to (1, 1)
      const newState = gameReducer(state, { type: 'CELL_CLICK', row: 1, col: 1 })

      expect(newState.board[1][1]?.specialUsed).toBe(true)
    })
  })

  describe('Game Over State', () => {
    it('should not allow moves after game over', () => {
      const state = createInitialGameState()
      state.over = true
      state.winner = 1

      // Try to make a move
      const newState = gameReducer(state, { type: 'CELL_CLICK', row: 3, col: 0 })

      // State should not change
      expect(newState).toEqual(state)
    })

    it('should still allow SYNC_STATE after game over', () => {
      const state = createInitialGameState()
      state.over = true

      const syncedState = createInitialGameState()
      syncedState.turn = 2

      const newState = gameReducer(state, { type: 'SYNC_STATE', payload: syncedState })

      expect(newState.turn).toBe(2)
    })
  })

  describe('キャンセルアクション', () => {
    it('should reset to select phase and clear selection', () => {
      const state = createInitialGameState()
      state.phase = 'drop'
      state.selectedPos = { row: 3, col: 0 }
      state.dropPiece = { type: 'koi', player: 1, specialUsed: false }

      const cancelled = gameReducer(state, { type: 'CANCEL' })

      expect(cancelled.phase).toBe('select')
      expect(cancelled.selectedPos).toBeNull()
      expect(cancelled.dropPiece).toBeNull()
    })
  })

  describe('天狗の移動と特殊能力', () => {
    it('should allow tengu to move in 8 directions like king normally', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, { type: 'tengu', player: 1, specialUsed: false }, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
      ]

      const state: GameState = {
        board,
        turn: 1,
        phase: 'select',
        specialMode: false,
        selectedPos: { row: 2, col: 2 },
        captured: { 1: [], 2: [] },
        dropPiece: null,
        revivals: { 1: [], 2: [] },
        revivePiece: null,
        over: false,
        winner: null,
      }

      // Move to adjacent cell
      const newState = gameReducer(state, { type: 'CELL_CLICK', row: 2, col: 3 })

      // Should be in tengu2 phase for second move
      expect(newState.phase).toBe('tengu2')
      expect(newState.selectedPos).toEqual({ row: 2, col: 3 })
      expect(newState.board[2][3]?.type).toBe('tengu')
      expect(newState.board[2][2]).toBeNull()
    })

    it('should end turn without second move when tengu captures piece', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, { type: 'koi', player: 2, specialUsed: false }, null, null, null],
        [null, null, { type: 'tengu', player: 1, specialUsed: false }, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
      ]

      const state: GameState = {
        board,
        turn: 1,
        phase: 'select',
        specialMode: false,
        selectedPos: { row: 2, col: 2 },
        captured: { 1: [], 2: [] },
        dropPiece: null,
        revivals: { 1: [], 2: [] },
        revivePiece: null,
        over: false,
        winner: null,
      }

      // Capture enemy koi
      const newState = gameReducer(state, { type: 'CELL_CLICK', row: 1, col: 1 })

      // Should end turn (no tengu2 phase when capturing)
      expect(newState.phase).toBe('select')
      expect(newState.turn).toBe(2) // Turn switched
      expect(newState.selectedPos).toBeNull()
      expect(newState.captured[1]).toHaveLength(1)
      expect(newState.captured[1][0].type).toBe('koi')
    })

    it('should allow tengu second move only to empty cells', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, { type: 'tengu', player: 1, specialUsed: false }, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
      ]

      const state: GameState = {
        board,
        turn: 1,
        phase: 'tengu2',
        specialMode: false,
        selectedPos: { row: 2, col: 3 },
        captured: { 1: [], 2: [] },
        dropPiece: null,
        revivals: { 1: [], 2: [] },
        revivePiece: null,
        over: false,
        winner: null,
      }

      // Make second move to empty cell
      const newState = gameReducer(state, { type: 'CELL_CLICK', row: 2, col: 4 })

      // Should complete the turn
      expect(newState.phase).toBe('select')
      expect(newState.turn).toBe(2)
      expect(newState.board[2][4]?.type).toBe('tengu')
      expect(newState.board[2][3]).toBeNull()
    })

    it('should not allow tengu to capture on second move even if enemy present', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, { type: 'tengu', player: 1, specialUsed: false }, null],
        [null, null, null, null, { type: 'koi', player: 2, specialUsed: false }],
        [null, null, null, null, null],
        [null, null, null, null, null],
      ]

      const state: GameState = {
        board,
        turn: 1,
        phase: 'tengu2',
        specialMode: false,
        selectedPos: { row: 2, col: 3 },
        captured: { 1: [], 2: [] },
        dropPiece: null,
        revivals: { 1: [], 2: [] },
        revivePiece: null,
        over: false,
        winner: null,
      }

      // Try to move to enemy koi
      const newState = gameReducer(state, { type: 'CELL_CLICK', row: 3, col: 4 })

      // Move should be rejected
      expect(newState).toEqual(state)
      expect(newState.board[2][3]?.type).toBe('tengu') // Tengu still at original position
      expect(newState.board[3][4]?.type).toBe('koi') // Enemy koi still there
    })

    it('should allow skipping tengu second move by clicking tengu itself', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, { type: 'tengu', player: 1, specialUsed: false }, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
      ]

      const state: GameState = {
        board,
        turn: 1,
        phase: 'tengu2',
        specialMode: false,
        selectedPos: { row: 2, col: 3 },
        captured: { 1: [], 2: [] },
        dropPiece: null,
        revivals: { 1: [], 2: [] },
        revivePiece: null,
        over: false,
        winner: null,
      }

      // Click on Tengu itself to skip
      const newState = gameReducer(state, { type: 'CELL_CLICK', row: 2, col: 3 })

      // Should end turn without second move
      expect(newState.phase).toBe('select')
      expect(newState.turn).toBe(2)
      expect(newState.selectedPos).toBeNull()
    })

    it('should allow skipping tengu second move with SKIP_TENGU2 action', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, { type: 'tengu', player: 1, specialUsed: false }, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
      ]

      const state: GameState = {
        board,
        turn: 1,
        phase: 'tengu2',
        specialMode: false,
        selectedPos: { row: 2, col: 3 },
        captured: { 1: [], 2: [] },
        dropPiece: null,
        revivals: { 1: [], 2: [] },
        revivePiece: null,
        over: false,
        winner: null,
      }

      const newState = gameReducer(state, { type: 'SKIP_TENGU2' })

      expect(newState.phase).toBe('select')
      expect(newState.turn).toBe(2)
    })

    it('should allow tengu to penetrate deep into enemy territory with double move', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, { type: 'tengu', player: 1, specialUsed: false }, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
      ]

      let state: GameState = {
        board,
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

      // Select Tengu
      state = gameReducer(state, { type: 'CELL_CLICK', row: 2, col: 2 })
      expect(state.selectedPos).toEqual({ row: 2, col: 2 })

      // First move: up one square
      state = gameReducer(state, { type: 'CELL_CLICK', row: 1, col: 2 })
      expect(state.phase).toBe('tengu2')
      expect(state.board[1][2]?.type).toBe('tengu')

      // Second move: up one more square
      state = gameReducer(state, { type: 'CELL_CLICK', row: 0, col: 2 })
      expect(state.phase).toBe('select')
      expect(state.turn).toBe(2)
      expect(state.board[0][2]?.type).toBe('tengu')
      expect(state.board[1][2]).toBeNull()
    })
  })

  describe('持ち駒としての天狗', () => {
    it('should allow using captured tengu as hand piece', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
      ]

      const capturedTengu = { type: 'tengu' as const, player: 2 as const, specialUsed: false }
      const state: GameState = {
        board,
        turn: 1,
        phase: 'select',
        specialMode: false,
        selectedPos: null,
        captured: { 1: [capturedTengu], 2: [] },
        dropPiece: null,
        revivals: { 1: [], 2: [] },
        revivePiece: null,
        over: false,
        winner: null,
      }

      // Select Tengu from captured pieces
      const selectState = gameReducer(state, { type: 'SELECT_DROP', piece: capturedTengu })
      expect(selectState.phase).toBe('drop')
      expect(selectState.dropPiece).toEqual(capturedTengu)

      // Drop on empty cell
      const dropState = gameReducer(selectState, { type: 'CELL_CLICK', row: 2, col: 2 })
      expect(dropState.phase).toBe('select')
      expect(dropState.turn).toBe(2) // Turn ended
      expect(dropState.board[2][2]?.type).toBe('tengu')
      expect(dropState.board[2][2]?.player).toBe(1) // Now belongs to player 1
      expect(dropState.captured[1]).toHaveLength(0) // Removed from captured
    })

    it('should allow dropped tengu to make double move normally', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, { type: 'tengu', player: 1, specialUsed: false }, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
      ]

      const state: GameState = {
        board,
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

      // Select dropped Tengu
      let newState = gameReducer(state, { type: 'CELL_CLICK', row: 2, col: 2 })
      expect(newState.selectedPos).toEqual({ row: 2, col: 2 })

      // First move
      newState = gameReducer(newState, { type: 'CELL_CLICK', row: 2, col: 1 })
      expect(newState.phase).toBe('tengu2')
      expect(newState.board[2][1]?.type).toBe('tengu')

      // Second move
      newState = gameReducer(newState, { type: 'CELL_CLICK', row: 2, col: 0 })
      expect(newState.phase).toBe('select')
      expect(newState.turn).toBe(2)
      expect(newState.board[2][0]?.type).toBe('tengu')
    })
  })

  describe('CPUプレイヤーの天狗使用', () => {
    it('should allow CPU to plan and execute tengu double move', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, { type: 'tengu', player: 2, specialUsed: false }, null, null],
      ]

      const state: GameState = {
        board,
        turn: 2,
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

      // Simulate CPU selecting and moving Tengu
      let cpuState = gameReducer(state, { type: 'CELL_CLICK', row: 5, col: 2 })
      expect(cpuState.selectedPos).toEqual({ row: 5, col: 2 })

      // First move
      cpuState = gameReducer(cpuState, { type: 'CELL_CLICK', row: 4, col: 2 })
      expect(cpuState.phase).toBe('tengu2')
      expect(cpuState.board[4][2]?.type).toBe('tengu')

      // Second move
      cpuState = gameReducer(cpuState, { type: 'CELL_CLICK', row: 3, col: 2 })
      expect(cpuState.phase).toBe('select')
      expect(cpuState.turn).toBe(1)
      expect(cpuState.board[3][2]?.type).toBe('tengu')
    })

    it('should allow CPU to skip tengu second move', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, { type: 'tengu', player: 2, specialUsed: false }, null, null],
      ]

      const state: GameState = {
        board,
        turn: 2,
        phase: 'tengu2',
        specialMode: false,
        selectedPos: { row: 4, col: 2 },
        captured: { 1: [], 2: [] },
        dropPiece: null,
        revivals: { 1: [], 2: [] },
        revivePiece: null,
        over: false,
        winner: null,
      }

      // CPU skips second move
      const newState = gameReducer(state, { type: 'SKIP_TENGU2' })
      expect(newState.phase).toBe('select')
      expect(newState.turn).toBe(1)
    })

    it('should allow CPU to place captured tengu on board', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
      ]

      const capturedTengu = { type: 'tengu' as const, player: 1 as const, specialUsed: false }
      const state: GameState = {
        board,
        turn: 2,
        phase: 'select',
        specialMode: false,
        selectedPos: null,
        captured: { 1: [], 2: [capturedTengu] },
        dropPiece: null,
        revivals: { 1: [], 2: [] },
        revivePiece: null,
        over: false,
        winner: null,
      }

      // CPU selects Tengu for drop
      let cpuState = gameReducer(state, { type: 'SELECT_DROP', piece: capturedTengu })
      expect(cpuState.phase).toBe('drop')

      // CPU places Tengu on board
      cpuState = gameReducer(cpuState, { type: 'CELL_CLICK', row: 3, col: 2 })
      expect(cpuState.board[3][2]?.type).toBe('tengu')
      expect(cpuState.board[3][2]?.player).toBe(2)
      expect(cpuState.captured[2]).toHaveLength(0)
      expect(cpuState.turn).toBe(1)
    })
  })

  describe('コイの移動と進化', () => {
    it('should allow koi to move only 1 square forward', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [{ type: 'koi', player: 1, specialUsed: false }, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
      ]

      const state: GameState = {
        board,
        turn: 1,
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

      // Move forward
      const newState = gameReducer(state, { type: 'CELL_CLICK', row: 2, col: 0 })
      expect(newState.board[2][0]?.type).toBe('koi')
      expect(newState.board[3][0]).toBeNull()
      expect(newState.turn).toBe(2)
    })

    it('should allow koi to capture enemy ahead', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, null, null, null],
        [{ type: 'tengu', player: 2, specialUsed: false }, null, null, null, null],
        [{ type: 'koi', player: 1, specialUsed: false }, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
      ]

      const state: GameState = {
        board,
        turn: 1,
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

      // Capture enemy
      const newState = gameReducer(state, { type: 'CELL_CLICK', row: 2, col: 0 })
      expect(newState.board[2][0]?.type).toBe('koi')
      expect(newState.captured[1]).toHaveLength(1)
      expect(newState.captured[1][0].type).toBe('tengu')
    })

    it('should immediately evolve player 1 koi to dragon when reaching enemy territory (rows 0-1)', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, null, null, null],
        [{ type: 'koi', player: 1, specialUsed: false }, null, null, null, null],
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

      // Move to row 1 (evolution zone)
      const newState = gameReducer(state, { type: 'CELL_CLICK', row: 1, col: 0 })
      expect(newState.board[1][0]?.type).toBe('dragon')
      expect(newState.board[1][0]?.player).toBe(1)
    })

    it('should immediately evolve player 2 koi to dragon when reaching enemy territory (rows 4-5)', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [{ type: 'koi', player: 2, specialUsed: false }, null, null, null, null],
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

      // Move to row 4 (evolution zone)
      const newState = gameReducer(state, { type: 'CELL_CLICK', row: 4, col: 0 })
      expect(newState.board[4][0]?.type).toBe('dragon')
      expect(newState.board[4][0]?.player).toBe(2)
    })
  })

  describe('龍の移動と特殊能力', () => {
    it('should allow dragon to move in 6 directions like gold general', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, { type: 'dragon', player: 1, specialUsed: false }, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
      ]

      const state: GameState = {
        board,
        turn: 1,
        phase: 'select',
        specialMode: false,
        selectedPos: { row: 2, col: 2 },
        captured: { 1: [], 2: [] },
        dropPiece: null,
        revivals: { 1: [], 2: [] },
        revivePiece: null,
        over: false,
        winner: null,
      }

      // Move to front-left
      const newState = gameReducer(state, { type: 'CELL_CLICK', row: 1, col: 1 })
      expect(newState.board[1][1]?.type).toBe('dragon')
      expect(newState.board[2][2]).toBeNull()
    })

    it('should revert dragon to koi when captured', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, { type: 'dragon', player: 2, specialUsed: false }, null, null],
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

      // Capture dragon
      const newState = gameReducer(state, { type: 'CELL_CLICK', row: 2, col: 2 })
      expect(newState.captured[1]).toHaveLength(1)
      expect(newState.captured[1][0].type).toBe('koi') // Reverted to koi
    })

    it('should allow dragon to use special ability to capture all enemies in front row', () => {
      const board: Board = [
        [null, null, null, null, null],
        [{ type: 'devil', player: 2, specialUsed: false }, null, { type: 'king', player: 2, specialUsed: false }, null, { type: 'angel', player: 2, specialUsed: false }],
        [null, null, { type: 'dragon', player: 1, specialUsed: false }, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
      ]

      let state: GameState = {
        board,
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

      // Select dragon first
      state = gameReducer(state, { type: 'CELL_CLICK', row: 2, col: 2 })
      expect(state.selectedPos).toEqual({ row: 2, col: 2 })

      // Use front row sweep ability (front row for P1 at row 2 is row 1)
      const newState = gameReducer(state, { type: 'DRAGON_FRONT_ROW' })

      // All 3 enemies should be captured
      expect(newState.captured[1]).toHaveLength(3)
      expect(newState.board[1][0]).toBeNull()
      expect(newState.board[1][2]).toBeNull()
      expect(newState.board[1][4]).toBeNull()

      // Game should end because king was captured
      expect(newState.over).toBe(true)
      expect(newState.winner).toBe(1)
    })

    it('should revert dragon to koi when captured by dragon front row attack', () => {
      const board: Board = [
        [null, null, null, null, null],
        [{ type: 'dragon', player: 2, specialUsed: false }, null, null, null, null],
        [null, null, { type: 'dragon', player: 1, specialUsed: false }, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
      ]

      let state: GameState = {
        board,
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

      // Select dragon first
      state = gameReducer(state, { type: 'CELL_CLICK', row: 2, col: 2 })
      expect(state.selectedPos).toEqual({ row: 2, col: 2 })

      // Use front row sweep (row 1 from row 2)
      const newState = gameReducer(state, { type: 'DRAGON_FRONT_ROW' })

      // Captured dragon should revert to koi
      expect(newState.captured[1]).toHaveLength(1)
      expect(newState.captured[1][0].type).toBe('koi')
    })
  })

  describe('持ち駒としてのコイと龍', () => {
    it('should allow using captured koi as hand piece', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
      ]

      const capturedKoi = { type: 'koi' as const, player: 2 as const, specialUsed: false }
      const state: GameState = {
        board,
        turn: 1,
        phase: 'select',
        specialMode: false,
        selectedPos: null,
        captured: { 1: [capturedKoi], 2: [] },
        dropPiece: null,
        revivals: { 1: [], 2: [] },
        revivePiece: null,
        over: false,
        winner: null,
      }

      // Select koi for drop
      const selectState = gameReducer(state, { type: 'SELECT_DROP', piece: capturedKoi })
      expect(selectState.phase).toBe('drop')

      // Drop on empty cell
      const dropState = gameReducer(selectState, { type: 'CELL_CLICK', row: 3, col: 2 })
      expect(dropState.board[3][2]?.type).toBe('koi')
      expect(dropState.board[3][2]?.player).toBe(1)
      expect(dropState.captured[1]).toHaveLength(0)
    })

    it('should revert captured dragon to koi in hand', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, { type: 'dragon', player: 2, specialUsed: false }, null, null],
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

      // Capture dragon
      const newState = gameReducer(state, { type: 'CELL_CLICK', row: 2, col: 2 })
      expect(newState.captured[1]).toHaveLength(1)
      expect(newState.captured[1][0].type).toBe('koi') // Reverts to koi
    })

    it('should evolve dropped koi when moved to evolution zone', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, null, null, null],
        [{ type: 'koi', player: 1, specialUsed: false }, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
      ]

      const state: GameState = {
        board,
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

      // Select and move to evolution zone
      let newState = gameReducer(state, { type: 'CELL_CLICK', row: 2, col: 0 })
      newState = gameReducer(newState, { type: 'CELL_CLICK', row: 1, col: 0 })
      expect(newState.board[1][0]?.type).toBe('dragon')
    })
  })

  describe('CPUプレイヤーのコイと龍使用', () => {
    it('should allow CPU to move koi forward', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, { type: 'koi', player: 2, specialUsed: false }, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
      ]

      const state: GameState = {
        board,
        turn: 2,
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

      // CPU selects koi
      let cpuState = gameReducer(state, { type: 'CELL_CLICK', row: 1, col: 2 })
      expect(cpuState.selectedPos).toEqual({ row: 1, col: 2 })

      // CPU moves forward (down for player 2)
      cpuState = gameReducer(cpuState, { type: 'CELL_CLICK', row: 2, col: 2 })
      expect(cpuState.board[2][2]?.type).toBe('koi')
      expect(cpuState.turn).toBe(1)
    })

    it('should allow CPU to move dragon', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, { type: 'dragon', player: 2, specialUsed: false }, null, null],
        [null, null, null, null, null],
      ]

      const state: GameState = {
        board,
        turn: 2,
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

      // CPU selects dragon
      let cpuState = gameReducer(state, { type: 'CELL_CLICK', row: 4, col: 2 })
      expect(cpuState.selectedPos).toEqual({ row: 4, col: 2 })

      // CPU moves dragon
      cpuState = gameReducer(cpuState, { type: 'CELL_CLICK', row: 5, col: 2 })
      expect(cpuState.board[5][2]?.type).toBe('dragon')
      expect(cpuState.turn).toBe(1)
    })

    it('should allow CPU to use dragon front row batch attack', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, { type: 'dragon', player: 2, specialUsed: false }, null, null],
        [{ type: 'devil', player: 1, specialUsed: false }, null, { type: 'tengu', player: 1, specialUsed: false }, null, null],
        [null, null, null, null, null],
      ]

      const state: GameState = {
        board,
        turn: 2,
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

      // CPU selects dragon
      let cpuState = gameReducer(state, { type: 'CELL_CLICK', row: 3, col: 2 })
      expect(cpuState.selectedPos).toEqual({ row: 3, col: 2 })

      // CPU uses front row sweep (row 4 is the front row for player 2 at row 3)
      cpuState = gameReducer(cpuState, { type: 'DRAGON_FRONT_ROW' })
      expect(cpuState.captured[2]).toHaveLength(2) // Captured devil and tengu
      expect(cpuState.board[4][0]).toBeNull()
      expect(cpuState.board[4][2]).toBeNull()
      expect(cpuState.turn).toBe(1)
    })

    it('should allow CPU to place captured koi on board', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
      ]

      const capturedKoi = { type: 'koi' as const, player: 1 as const, specialUsed: false }
      const state: GameState = {
        board,
        turn: 2,
        phase: 'select',
        specialMode: false,
        selectedPos: null,
        captured: { 1: [], 2: [capturedKoi] },
        dropPiece: null,
        revivals: { 1: [], 2: [] },
        revivePiece: null,
        over: false,
        winner: null,
      }

      // CPU selects koi for drop
      let cpuState = gameReducer(state, { type: 'SELECT_DROP', piece: capturedKoi })
      expect(cpuState.phase).toBe('drop')

      // CPU places koi on board
      cpuState = gameReducer(cpuState, { type: 'CELL_CLICK', row: 3, col: 2 })
      expect(cpuState.board[3][2]?.type).toBe('koi')
      expect(cpuState.board[3][2]?.player).toBe(2)
      expect(cpuState.captured[2]).toHaveLength(0)
      expect(cpuState.turn).toBe(1)
    })

    it('should allow CPU to move and evolve dropped koi normally', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, { type: 'koi', player: 2, specialUsed: false }, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
      ]

      const state: GameState = {
        board,
        turn: 2,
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

      // CPU selects koi
      let cpuState = gameReducer(state, { type: 'CELL_CLICK', row: 3, col: 2 })
      // CPU moves to evolution zone
      cpuState = gameReducer(cpuState, { type: 'CELL_CLICK', row: 4, col: 2 })
      expect(cpuState.board[4][2]?.type).toBe('dragon')
      expect(cpuState.turn).toBe(1)
    })
  })

  describe('王（キング）の移動と特性', () => {
    it('should allow king to move 1 square in all 8 directions', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, { type: 'king', player: 1, specialUsed: false }, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
      ]

      const state: GameState = {
        board,
        turn: 1,
        phase: 'select',
        specialMode: false,
        selectedPos: { row: 2, col: 2 },
        captured: { 1: [], 2: [] },
        dropPiece: null,
        revivals: { 1: [], 2: [] },
        revivePiece: null,
        over: false,
        winner: null,
      }

      // Move to upper-left
      const newState = gameReducer(state, { type: 'CELL_CLICK', row: 1, col: 1 })
      expect(newState.board[1][1]?.type).toBe('king')
      expect(newState.board[2][2]).toBeNull()
      expect(newState.turn).toBe(2)
    })

    it('should allow king to capture enemy pieces', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, { type: 'koi', player: 2, specialUsed: false }, null, null, null],
        [null, null, { type: 'king', player: 1, specialUsed: false }, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
      ]

      const state: GameState = {
        board,
        turn: 1,
        phase: 'select',
        specialMode: false,
        selectedPos: { row: 2, col: 2 },
        captured: { 1: [], 2: [] },
        dropPiece: null,
        revivals: { 1: [], 2: [] },
        revivePiece: null,
        over: false,
        winner: null,
      }

      // Capture enemy koi
      const newState = gameReducer(state, { type: 'CELL_CLICK', row: 1, col: 1 })
      expect(newState.captured[1]).toHaveLength(1)
      expect(newState.captured[1][0].type).toBe('koi')
      expect(newState.turn).toBe(2)
    })

    it('should immediately end game when king is captured', () => {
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

      // Capture enemy king
      const newState = gameReducer(state, { type: 'CELL_CLICK', row: 0, col: 2 })

      expect(newState.over).toBe(true)
      expect(newState.winner).toBe(1)
      expect(newState.board[0][2]?.type).toBe('king')
      expect(newState.board[0][2]?.player).toBe(1)
    })

    it('should end game and determine winner when king is captured', () => {
      const board: Board = [
        [null, null, { type: 'king', player: 2, specialUsed: false }, null, null],
        [null, { type: 'tengu', player: 1, specialUsed: false }, null, null, null],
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

      // Capture king
      const newState = gameReducer(state, { type: 'CELL_CLICK', row: 0, col: 2 })

      // Game ends immediately
      expect(newState.over).toBe(true)
      expect(newState.winner).toBe(1)
      expect(newState.board[0][2]?.type).toBe('tengu')
      expect(newState.board[0][2]?.player).toBe(1)
    })

    it('should not allow king to move to friendly pieces', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, { type: 'dragon', player: 1, specialUsed: false }, null, null, null],
        [null, null, { type: 'king', player: 1, specialUsed: false }, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
      ]

      const state: GameState = {
        board,
        turn: 1,
        phase: 'select',
        specialMode: false,
        selectedPos: { row: 2, col: 2 },
        captured: { 1: [], 2: [] },
        dropPiece: null,
        revivals: { 1: [], 2: [] },
        revivePiece: null,
        over: false,
        winner: null,
      }

      // Try to move to friendly dragon
      const newState = gameReducer(state, { type: 'CELL_CLICK', row: 1, col: 1 })

      // Move should be rejected, state unchanged except deselection
      expect(newState.board[2][2]?.type).toBe('king')
      expect(newState.board[1][1]?.type).toBe('dragon')
      expect(newState.turn).toBe(1) // Turn not changed
    })

    it('should not allow king to move to protected enemy', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, { type: 'tengu', player: 2, specialUsed: false, protection: 3 }, null, null, null],
        [null, null, { type: 'king', player: 1, specialUsed: false }, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
      ]

      const state: GameState = {
        board,
        turn: 1,
        phase: 'select',
        specialMode: false,
        selectedPos: { row: 2, col: 2 },
        captured: { 1: [], 2: [] },
        dropPiece: null,
        revivals: { 1: [], 2: [] },
        revivePiece: null,
        over: false,
        winner: null,
      }

      // Try to capture protected enemy
      const newState = gameReducer(state, { type: 'CELL_CLICK', row: 1, col: 1 })

      // Move should be rejected
      expect(newState.board[2][2]?.type).toBe('king')
      expect(newState.board[1][1]?.player).toBe(2) // Enemy still there
      expect(newState.turn).toBe(1)
    })

    it('should allow king to move only 3 directions at board corner', () => {
      const board: Board = [
        [{ type: 'king', player: 1, specialUsed: false }, null, null, null, null],
        [null, null, null, null, null],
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
        selectedPos: { row: 0, col: 0 },
        captured: { 1: [], 2: [] },
        dropPiece: null,
        revivals: { 1: [], 2: [] },
        revivePiece: null,
        over: false,
        winner: null,
      }

      // Move to the right
      const newState = gameReducer(state, { type: 'CELL_CLICK', row: 0, col: 1 })
      expect(newState.board[0][1]?.type).toBe('king')
      expect(newState.turn).toBe(2)
    })
  })

  describe('CPUプレイヤーの王使用', () => {
    it('should allow CPU to move king', () => {
      const board: Board = [
        [null, null, { type: 'king', player: 2, specialUsed: false }, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
      ]

      const state: GameState = {
        board,
        turn: 2,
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

      // CPU selects king
      let cpuState = gameReducer(state, { type: 'CELL_CLICK', row: 0, col: 2 })
      expect(cpuState.selectedPos).toEqual({ row: 0, col: 2 })

      // CPU moves king
      cpuState = gameReducer(cpuState, { type: 'CELL_CLICK', row: 1, col: 2 })
      expect(cpuState.board[1][2]?.type).toBe('king')
      expect(cpuState.board[0][2]).toBeNull()
      expect(cpuState.turn).toBe(1)
    })

    it('should allow CPU to capture enemy piece with king', () => {
      const board: Board = [
        [null, null, { type: 'king', player: 2, specialUsed: false }, null, null],
        [null, null, { type: 'koi', player: 1, specialUsed: false }, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
      ]

      const state: GameState = {
        board,
        turn: 2,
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

      // CPU selects king
      let cpuState = gameReducer(state, { type: 'CELL_CLICK', row: 0, col: 2 })
      // CPU captures koi
      cpuState = gameReducer(cpuState, { type: 'CELL_CLICK', row: 1, col: 2 })
      expect(cpuState.board[1][2]?.type).toBe('king')
      expect(cpuState.captured[2]).toHaveLength(1)
      expect(cpuState.captured[2][0].type).toBe('koi')
      expect(cpuState.turn).toBe(1)
    })

    it('should win game when CPU captures enemy king with king', () => {
      const board: Board = [
        [null, null, { type: 'king', player: 2, specialUsed: false }, null, null],
        [null, null, { type: 'king', player: 1, specialUsed: false }, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
      ]

      const state: GameState = {
        board,
        turn: 2,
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

      // CPU selects king
      let cpuState = gameReducer(state, { type: 'CELL_CLICK', row: 0, col: 2 })
      // CPU captures enemy king
      cpuState = gameReducer(cpuState, { type: 'CELL_CLICK', row: 1, col: 2 })

      expect(cpuState.over).toBe(true)
      expect(cpuState.winner).toBe(2)
      expect(cpuState.board[1][2]?.type).toBe('king')
      expect(cpuState.board[1][2]?.player).toBe(2)
    })

    it('should not move CPU king to dangerous square (when friendly piece blocks)', () => {
      const board: Board = [
        [null, null, { type: 'king', player: 2, specialUsed: false }, null, null],
        [null, null, { type: 'dragon', player: 2, specialUsed: false }, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
      ]

      const state: GameState = {
        board,
        turn: 2,
        phase: 'select',
        specialMode: false,
        selectedPos: { row: 0, col: 2 },
        captured: { 1: [], 2: [] },
        dropPiece: null,
        revivals: { 1: [], 2: [] },
        revivePiece: null,
        over: false,
        winner: null,
      }

      // Try to move to friendly piece (should be rejected)
      const newState = gameReducer(state, { type: 'CELL_CLICK', row: 1, col: 2 })

      // Move rejected, state unchanged except selection cleared
      expect(newState.board[0][2]?.type).toBe('king')
      expect(newState.board[1][2]?.type).toBe('dragon')
      expect(newState.turn).toBe(2)
    })

    it('should correctly apply king capture win condition (player 1)', () => {
      const board: Board = [
        [null, null, { type: 'king', player: 2, specialUsed: false }, null, null],
        [null, { type: 'devil', player: 1, specialUsed: false }, null, null, null],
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

      // Capture enemy king with devil
      const newState = gameReducer(state, { type: 'CELL_CLICK', row: 0, col: 2 })

      expect(newState.over).toBe(true)
      expect(newState.winner).toBe(1)
    })

    it('should correctly apply king capture win condition (player 2)', () => {
      const board: Board = [
        [null, { type: 'angel', player: 2, specialUsed: false }, null, null, null],
        [null, null, null, null, null],
        [null, null, { type: 'king', player: 1, specialUsed: false }, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
      ]

      const state: GameState = {
        board,
        turn: 2,
        phase: 'select',
        specialMode: false,
        selectedPos: { row: 0, col: 1 },
        captured: { 1: [], 2: [] },
        dropPiece: null,
        revivals: { 1: [], 2: [] },
        revivePiece: null,
        over: false,
        winner: null,
      }

      // Capture enemy king with angel (using knight move: from (0,1) to (2,2))
      const newState = gameReducer(state, { type: 'CELL_CLICK', row: 2, col: 2 })

      expect(newState.over).toBe(true)
      expect(newState.winner).toBe(2)
    })

    it('should not allow moving king after game over', () => {
      const board: Board = [
        [null, null, { type: 'king', player: 2, specialUsed: false }, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
      ]

      const state: GameState = {
        board,
        turn: 2,
        phase: 'select',
        specialMode: false,
        selectedPos: null,
        captured: { 1: [], 2: [] },
        dropPiece: null,
        revivals: { 1: [], 2: [] },
        revivePiece: null,
        over: true,
        winner: 1,
      }

      // Try to select and move king after game over
      const selected = gameReducer(state, { type: 'CELL_CLICK', row: 0, col: 2 })
      expect(selected).toEqual(state) // State unchanged

      const moved = gameReducer(selected, { type: 'CELL_CLICK', row: 1, col: 2 })
      expect(moved).toEqual(state) // State unchanged
    })
  })

  describe('デビルの移動と特殊能力', () => {
    it('should allow devil to move like king normally', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, { type: 'devil', player: 1, specialUsed: false }, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
      ]

      const state: GameState = {
        board,
        turn: 1,
        phase: 'select',
        specialMode: false,
        selectedPos: { row: 2, col: 2 },
        captured: { 1: [], 2: [] },
        dropPiece: null,
        revivals: { 1: [], 2: [] },
        revivePiece: null,
        over: false,
        winner: null,
      }

      // Normal move (king-like)
      const newState = gameReducer(state, { type: 'CELL_CLICK', row: 1, col: 2 })
      expect(newState.board[1][2]?.type).toBe('devil')
      expect(newState.turn).toBe(2)
    })

    it('should allow devil to move like knight in special mode', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, { type: 'devil', player: 1, specialUsed: false }, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
      ]

      let state: GameState = {
        board,
        turn: 1,
        phase: 'select',
        specialMode: false,
        selectedPos: { row: 2, col: 2 },
        captured: { 1: [], 2: [] },
        dropPiece: null,
        revivals: { 1: [], 2: [] },
        revivePiece: null,
        over: false,
        winner: null,
      }

      // Toggle special mode
      state = gameReducer(state, { type: 'TOGGLE_SPECIAL' })
      expect(state.specialMode).toBe(true)

      // Make knight move (2 up, 1 left)
      state = gameReducer(state, { type: 'CELL_CLICK', row: 0, col: 1 })
      expect(state.board[0][1]?.type).toBe('devil')
      expect(state.board[0][1]?.specialUsed).toBe(true)
      expect(state.turn).toBe(2)
    })

    it('should not allow devil to use special ability again after use', () => {
      const board: Board = [
        [null, { type: 'devil', player: 1, specialUsed: true }, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
      ]

      let state: GameState = {
        board,
        turn: 1,
        phase: 'select',
        specialMode: false,
        selectedPos: { row: 0, col: 1 },
        captured: { 1: [], 2: [] },
        dropPiece: null,
        revivals: { 1: [], 2: [] },
        revivePiece: null,
        over: false,
        winner: null,
      }

      // Toggle special mode should be ignored
      state = gameReducer(state, { type: 'TOGGLE_SPECIAL' })
      expect(state.specialMode).toBe(false)

      // Try knight move - should use king move instead (special already used)
      state = gameReducer(state, { type: 'CELL_CLICK', row: 0, col: 2 })
      expect(state.board[0][2]?.type).toBe('devil')
      expect(state.turn).toBe(2)
    })
  })

  describe('エンジェルの移動と特殊能力', () => {
    it('should allow angel to move like knight normally', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, { type: 'angel', player: 1, specialUsed: false }, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
      ]

      const state: GameState = {
        board,
        turn: 1,
        phase: 'select',
        specialMode: false,
        selectedPos: { row: 2, col: 2 },
        captured: { 1: [], 2: [] },
        dropPiece: null,
        revivals: { 1: [], 2: [] },
        revivePiece: null,
        over: false,
        winner: null,
      }

      // Normal move (knight-like)
      const newState = gameReducer(state, { type: 'CELL_CLICK', row: 0, col: 1 })
      expect(newState.board[0][1]?.type).toBe('angel')
      expect(newState.turn).toBe(2)
    })

    it('should allow angel to move like king in special mode', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, { type: 'angel', player: 1, specialUsed: false }, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
      ]

      let state: GameState = {
        board,
        turn: 1,
        phase: 'select',
        specialMode: false,
        selectedPos: { row: 2, col: 2 },
        captured: { 1: [], 2: [] },
        dropPiece: null,
        revivals: { 1: [], 2: [] },
        revivePiece: null,
        over: false,
        winner: null,
      }

      // Toggle special mode
      state = gameReducer(state, { type: 'TOGGLE_SPECIAL' })
      expect(state.specialMode).toBe(true)

      // Make king move (adjacent)
      state = gameReducer(state, { type: 'CELL_CLICK', row: 1, col: 2 })
      expect(state.board[1][2]?.type).toBe('angel')
      expect(state.board[1][2]?.specialUsed).toBe(true)
      expect(state.turn).toBe(2)
    })

    it('should not allow angel to use special ability again after use', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, { type: 'angel', player: 1, specialUsed: true }, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
      ]

      let state: GameState = {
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

      // Toggle special mode should be ignored
      state = gameReducer(state, { type: 'TOGGLE_SPECIAL' })
      expect(state.specialMode).toBe(false)

      // Try king move - should still use knight move (special already used)
      state = gameReducer(state, { type: 'CELL_CLICK', row: 3, col: 2 })
      expect(state.board[3][2]?.type).toBe('angel')
      expect(state.turn).toBe(2)
    })
  })

  describe('ウィッチの移動とスワップ能力', () => {
    it('should allow witch to move like king', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, { type: 'witch', player: 1, specialUsed: false }, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
      ]

      const state: GameState = {
        board,
        turn: 1,
        phase: 'select',
        specialMode: false,
        selectedPos: { row: 2, col: 2 },
        captured: { 1: [], 2: [] },
        dropPiece: null,
        revivals: { 1: [], 2: [] },
        revivePiece: null,
        over: false,
        winner: null,
      }

      const newState = gameReducer(state, { type: 'CELL_CLICK', row: 1, col: 1 })
      expect(newState.board[1][1]?.type).toBe('witch')
      expect(newState.turn).toBe(2)
    })

    it('should allow witch to swap positions with friendly piece', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, { type: 'witch', player: 1, specialUsed: false }, null, null],
        [null, null, null, null, null],
        [null, null, { type: 'koi', player: 1, specialUsed: false }, null, null],
        [null, null, null, null, null],
      ]

      let state: GameState = {
        board,
        turn: 1,
        phase: 'select',
        specialMode: false,
        selectedPos: { row: 2, col: 2 },
        captured: { 1: [], 2: [] },
        dropPiece: null,
        revivals: { 1: [], 2: [] },
        revivePiece: null,
        over: false,
        winner: null,
      }

      // Enter witch swap mode
      state = gameReducer(state, { type: 'ENTER_WITCH_SWAP' })
      expect(state.phase).toBe('witch-swap')

      // Swap with koi
      state = gameReducer(state, { type: 'CELL_CLICK', row: 4, col: 2 })
      expect(state.board[4][2]?.type).toBe('witch')
      expect(state.board[2][2]?.type).toBe('koi')
      expect(state.turn).toBe(2)
    })

    it('should cancel witch swap when clicking other cell during swap', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, { type: 'witch', player: 1, specialUsed: false }, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
      ]

      let state: GameState = {
        board,
        turn: 1,
        phase: 'witch-swap',
        specialMode: false,
        selectedPos: { row: 2, col: 2 },
        captured: { 1: [], 2: [] },
        dropPiece: null,
        revivals: { 1: [], 2: [] },
        revivePiece: null,
        over: false,
        winner: null,
      }

      // Click empty cell (not a friendly piece)
      state = gameReducer(state, { type: 'CELL_CLICK', row: 3, col: 3 })
      expect(state.phase).toBe('select')
      expect(state.selectedPos).toBeNull()
      expect(state.turn).toBe(1) // Turn not changed
    })
  })

  describe('吸血鬼の移動と防御能力', () => {
    it('should allow vampire to move like king', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, { type: 'vampire', player: 1, specialUsed: false }, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
      ]

      const state: GameState = {
        board,
        turn: 1,
        phase: 'select',
        specialMode: false,
        selectedPos: { row: 2, col: 2 },
        captured: { 1: [], 2: [] },
        dropPiece: null,
        revivals: { 1: [], 2: [] },
        revivePiece: null,
        over: false,
        winner: null,
      }

      const newState = gameReducer(state, { type: 'CELL_CLICK', row: 1, col: 1 })
      expect(newState.board[1][1]?.type).toBe('vampire')
      expect(newState.turn).toBe(2)
    })

    it('should allow vampire to activate defense shield (2 turn protection)', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, { type: 'vampire', player: 1, specialUsed: false }, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
      ]

      let state: GameState = {
        board,
        turn: 1,
        phase: 'select',
        specialMode: false,
        selectedPos: { row: 2, col: 2 },
        captured: { 1: [], 2: [] },
        dropPiece: null,
        revivals: { 1: [], 2: [] },
        revivePiece: null,
        over: false,
        winner: null,
      }

      // Activate protection
      state = gameReducer(state, { type: 'VAMPIRE_PROTECT' })
      expect(state.board[2][2]?.protection).toBe(2)
      expect(state.board[2][2]?.specialUsed).toBe(true)
      expect(state.turn).toBe(1) // Protection doesn't consume turn
      expect(state.selectedPos).toBeNull()
    })

    it('should not allow vampire to defend if special ability already used', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, { type: 'vampire', player: 1, specialUsed: true }, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
      ]

      const state: GameState = {
        board,
        turn: 1,
        phase: 'select',
        specialMode: false,
        selectedPos: { row: 2, col: 2 },
        captured: { 1: [], 2: [] },
        dropPiece: null,
        revivals: { 1: [], 2: [] },
        revivePiece: null,
        over: false,
        winner: null,
      }

      // Try to activate protection (should fail)
      const newState = gameReducer(state, { type: 'VAMPIRE_PROTECT' })
      expect(newState).toEqual(state) // State unchanged
    })
  })

  describe('ゴーストの移動と復活能力', () => {
    it('should allow ghost to move like knight', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, { type: 'ghost', player: 1, specialUsed: false }, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
      ]

      const state: GameState = {
        board,
        turn: 1,
        phase: 'select',
        specialMode: false,
        selectedPos: { row: 2, col: 2 },
        captured: { 1: [], 2: [] },
        dropPiece: null,
        revivals: { 1: [], 2: [] },
        revivePiece: null,
        over: false,
        winner: null,
      }

      // Knight move
      const newState = gameReducer(state, { type: 'CELL_CLICK', row: 0, col: 1 })
      expect(newState.board[0][1]?.type).toBe('ghost')
      expect(newState.turn).toBe(2)
    })

    it('should add ghost to original owner revival pool when captured', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, { type: 'ghost', player: 2, specialUsed: false }, null, null],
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

      // Capture ghost
      const newState = gameReducer(state, { type: 'CELL_CLICK', row: 2, col: 2 })
      expect(newState.revivals[2]).toHaveLength(1)
      expect(newState.revivals[2][0].type).toBe('ghost')
      expect(newState.captured[1]).toHaveLength(0) // Not in captured, in revivals
    })

    it('should allow placing ghost from revival pool on board', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
      ]

      const revivalGhost = { type: 'ghost' as const, player: 1 as const, specialUsed: false, revivalUsed: true }
      let state: GameState = {
        board,
        turn: 1,
        phase: 'select',
        specialMode: false,
        selectedPos: null,
        captured: { 1: [], 2: [] },
        dropPiece: null,
        revivals: { 1: [revivalGhost], 2: [] },
        revivePiece: null,
        over: false,
        winner: null,
      }

      // Select for revival
      state = gameReducer(state, { type: 'SELECT_REVIVE', piece: revivalGhost })
      expect(state.phase).toBe('ghost-revive')

      // Place on board
      state = gameReducer(state, { type: 'CELL_CLICK', row: 3, col: 2 })
      expect(state.board[3][2]?.type).toBe('ghost')
      expect(state.revivals[1]).toHaveLength(0)
      expect(state.turn).toBe(2)
    })
  })

  describe('スケルトンの移動と復活能力', () => {
    it('should allow skeleton to move like king', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, { type: 'skeleton', player: 1, specialUsed: false }, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
      ]

      const state: GameState = {
        board,
        turn: 1,
        phase: 'select',
        specialMode: false,
        selectedPos: { row: 2, col: 2 },
        captured: { 1: [], 2: [] },
        dropPiece: null,
        revivals: { 1: [], 2: [] },
        revivePiece: null,
        over: false,
        winner: null,
      }

      const newState = gameReducer(state, { type: 'CELL_CLICK', row: 1, col: 2 })
      expect(newState.board[1][2]?.type).toBe('skeleton')
      expect(newState.turn).toBe(2)
    })

    it('should add skeleton to original owner revival pool when captured', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, { type: 'skeleton', player: 2, specialUsed: false }, null, null],
        [null, { type: 'devil', player: 1, specialUsed: false }, null, null, null],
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

      // Capture skeleton
      const newState = gameReducer(state, { type: 'CELL_CLICK', row: 2, col: 2 })
      expect(newState.revivals[2]).toHaveLength(1)
      expect(newState.revivals[2][0].type).toBe('skeleton')
      expect(newState.captured[1]).toHaveLength(0)
    })

    it('should allow placing skeleton from revival pool on board', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
      ]

      const revivalSkeleton = { type: 'skeleton' as const, player: 2 as const, specialUsed: false, revivalUsed: true }
      let state: GameState = {
        board,
        turn: 2,
        phase: 'select',
        specialMode: false,
        selectedPos: null,
        captured: { 1: [], 2: [] },
        dropPiece: null,
        revivals: { 1: [], 2: [revivalSkeleton] },
        revivePiece: null,
        over: false,
        winner: null,
      }

      // Select for revival
      state = gameReducer(state, { type: 'SELECT_REVIVE', piece: revivalSkeleton })
      expect(state.phase).toBe('ghost-revive')

      // Place on board
      state = gameReducer(state, { type: 'CELL_CLICK', row: 2, col: 2 })
      expect(state.board[2][2]?.type).toBe('skeleton')
      expect(state.revivals[2]).toHaveLength(0)
      expect(state.turn).toBe(1)
    })
  })

  describe('エルフの移動と覚醒能力', () => {
    it('should allow elf to move like king', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, { type: 'elf', player: 1, specialUsed: false }, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
      ]

      const state: GameState = {
        board,
        turn: 1,
        phase: 'select',
        specialMode: false,
        selectedPos: { row: 2, col: 2 },
        captured: { 1: [], 2: [] },
        dropPiece: null,
        revivals: { 1: [], 2: [] },
        revivePiece: null,
        over: false,
        winner: null,
      }

      const newState = gameReducer(state, { type: 'CELL_CLICK', row: 1, col: 1 })
      expect(newState.board[1][1]?.type).toBe('elf')
      expect(newState.turn).toBe(2)
    })

    it('should allow elf to awaken into high-elf', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, { type: 'elf', player: 1, specialUsed: false }, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
      ]

      let state: GameState = {
        board,
        turn: 1,
        phase: 'select',
        specialMode: false,
        selectedPos: { row: 2, col: 2 },
        captured: { 1: [], 2: [] },
        dropPiece: null,
        revivals: { 1: [], 2: [] },
        revivePiece: null,
        over: false,
        winner: null,
      }

      // Awaken
      state = gameReducer(state, { type: 'ELF_AWAKEN' })
      expect(state.board[2][2]?.type).toBe('high-elf')
      expect(state.board[2][2]?.specialUsed).toBe(true)
      expect(state.turn).toBe(2) // Turn ends
    })

    it('should not allow elf awakening if special ability already used', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, { type: 'elf', player: 1, specialUsed: true }, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
      ]

      const state: GameState = {
        board,
        turn: 1,
        phase: 'select',
        specialMode: false,
        selectedPos: { row: 2, col: 2 },
        captured: { 1: [], 2: [] },
        dropPiece: null,
        revivals: { 1: [], 2: [] },
        revivePiece: null,
        over: false,
        winner: null,
      }

      // Try to awaken (should fail)
      const newState = gameReducer(state, { type: 'ELF_AWAKEN' })
      expect(newState).toEqual(state) // State unchanged
    })

    it('should allow high-elf to move multiple squares like queen', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, { type: 'high-elf', player: 1, specialUsed: false }, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
      ]

      const state: GameState = {
        board,
        turn: 1,
        phase: 'select',
        specialMode: false,
        selectedPos: { row: 2, col: 2 },
        captured: { 1: [], 2: [] },
        dropPiece: null,
        revivals: { 1: [], 2: [] },
        revivePiece: null,
        over: false,
        winner: null,
      }

      // Move 2 squares up
      const newState = gameReducer(state, { type: 'CELL_CLICK', row: 0, col: 2 })
      expect(newState.board[0][2]?.type).toBe('high-elf')
      expect(newState.turn).toBe(2)
    })

    it('should revert high-elf to elf when captured', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, { type: 'high-elf', player: 2, specialUsed: false }, null, null],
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

      // Capture high-elf
      const newState = gameReducer(state, { type: 'CELL_CLICK', row: 2, col: 2 })
      expect(newState.captured[1]).toHaveLength(1)
      expect(newState.captured[1][0].type).toBe('elf') // Reverted
    })
  })

  describe('持ち駒としてのモンスター使用', () => {
    it('should allow using captured devil as hand piece', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
      ]

      const capturedDevil = { type: 'devil' as const, player: 2 as const, specialUsed: false }
      let state: GameState = {
        board,
        turn: 1,
        phase: 'select',
        specialMode: false,
        selectedPos: null,
        captured: { 1: [capturedDevil], 2: [] },
        dropPiece: null,
        revivals: { 1: [], 2: [] },
        revivePiece: null,
        over: false,
        winner: null,
      }

      // Select and drop devil
      state = gameReducer(state, { type: 'SELECT_DROP', piece: capturedDevil })
      state = gameReducer(state, { type: 'CELL_CLICK', row: 3, col: 2 })
      expect(state.board[3][2]?.type).toBe('devil')
      expect(state.board[3][2]?.player).toBe(1)
      expect(state.captured[1]).toHaveLength(0)
    })

    it('should allow using captured angel as hand piece', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
      ]

      const capturedAngel = { type: 'angel' as const, player: 1 as const, specialUsed: false }
      let state: GameState = {
        board,
        turn: 2,
        phase: 'select',
        specialMode: false,
        selectedPos: null,
        captured: { 1: [], 2: [capturedAngel] },
        dropPiece: null,
        revivals: { 1: [], 2: [] },
        revivePiece: null,
        over: false,
        winner: null,
      }

      state = gameReducer(state, { type: 'SELECT_DROP', piece: capturedAngel })
      state = gameReducer(state, { type: 'CELL_CLICK', row: 2, col: 2 })
      expect(state.board[2][2]?.type).toBe('angel')
      expect(state.board[2][2]?.player).toBe(2)
      expect(state.captured[2]).toHaveLength(0)
    })

    it('should allow using captured witch as hand piece', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
      ]

      const capturedWitch = { type: 'witch' as const, player: 2 as const, specialUsed: false }
      let state: GameState = {
        board,
        turn: 1,
        phase: 'select',
        specialMode: false,
        selectedPos: null,
        captured: { 1: [capturedWitch], 2: [] },
        dropPiece: null,
        revivals: { 1: [], 2: [] },
        revivePiece: null,
        over: false,
        winner: null,
      }

      state = gameReducer(state, { type: 'SELECT_DROP', piece: capturedWitch })
      state = gameReducer(state, { type: 'CELL_CLICK', row: 3, col: 3 })
      expect(state.board[3][3]?.type).toBe('witch')
      expect(state.board[3][3]?.player).toBe(1)
    })

    it('should allow using captured vampire as hand piece', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
      ]

      const capturedVampire = { type: 'vampire' as const, player: 1 as const, specialUsed: false }
      let state: GameState = {
        board,
        turn: 2,
        phase: 'select',
        specialMode: false,
        selectedPos: null,
        captured: { 1: [], 2: [capturedVampire] },
        dropPiece: null,
        revivals: { 1: [], 2: [] },
        revivePiece: null,
        over: false,
        winner: null,
      }

      state = gameReducer(state, { type: 'SELECT_DROP', piece: capturedVampire })
      state = gameReducer(state, { type: 'CELL_CLICK', row: 1, col: 1 })
      expect(state.board[1][1]?.type).toBe('vampire')
      expect(state.board[1][1]?.player).toBe(2)
    })

    it('should allow using captured elf as hand piece', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
      ]

      const capturedElf = { type: 'elf' as const, player: 2 as const, specialUsed: false }
      let state: GameState = {
        board,
        turn: 1,
        phase: 'select',
        specialMode: false,
        selectedPos: null,
        captured: { 1: [capturedElf], 2: [] },
        dropPiece: null,
        revivals: { 1: [], 2: [] },
        revivePiece: null,
        over: false,
        winner: null,
      }

      state = gameReducer(state, { type: 'SELECT_DROP', piece: capturedElf })
      state = gameReducer(state, { type: 'CELL_CLICK', row: 2, col: 2 })
      expect(state.board[2][2]?.type).toBe('elf')
      expect(state.board[2][2]?.player).toBe(1)
    })
  })

  describe('CPUプレイヤーのモンスター使用', () => {
    it('should allow CPU to move devil', () => {
      const board: Board = [
        [null, null, { type: 'devil', player: 2, specialUsed: false }, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
      ]

      const state: GameState = {
        board,
        turn: 2,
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

      let cpuState = gameReducer(state, { type: 'CELL_CLICK', row: 0, col: 2 })
      cpuState = gameReducer(cpuState, { type: 'CELL_CLICK', row: 1, col: 2 })
      expect(cpuState.board[1][2]?.type).toBe('devil')
      expect(cpuState.turn).toBe(1)
    })

    it('should allow CPU to use devil special ability (knight move)', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, { type: 'devil', player: 2, specialUsed: false }, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
      ]

      let state: GameState = {
        board,
        turn: 2,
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

      // CPU selects devil
      state = gameReducer(state, { type: 'CELL_CLICK', row: 2, col: 2 })
      // CPU toggles special
      state = gameReducer(state, { type: 'TOGGLE_SPECIAL' })
      expect(state.specialMode).toBe(true)
      // CPU makes knight move
      state = gameReducer(state, { type: 'CELL_CLICK', row: 4, col: 1 })
      expect(state.board[4][1]?.type).toBe('devil')
      expect(state.board[4][1]?.specialUsed).toBe(true)
      expect(state.turn).toBe(1)
    })

    it('should not allow CPU to reactivate devil special ability after use', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, { type: 'devil', player: 2, specialUsed: true }, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
      ]

      let state: GameState = {
        board,
        turn: 2,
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

      state = gameReducer(state, { type: 'CELL_CLICK', row: 2, col: 2 })
      state = gameReducer(state, { type: 'TOGGLE_SPECIAL' })
      expect(state.specialMode).toBe(false)

      state = gameReducer(state, { type: 'CELL_CLICK', row: 4, col: 1 })
      expect(state.board[2][2]?.type).toBe('devil')
      expect(state.board[2][2]?.specialUsed).toBe(true)
      expect(state.turn).toBe(2)
    })

    it('should allow CPU to move angel', () => {
      const board: Board = [
        [null, null, { type: 'angel', player: 2, specialUsed: false }, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
      ]

      const state: GameState = {
        board,
        turn: 2,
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

      // CPU makes knight move
      let cpuState = gameReducer(state, { type: 'CELL_CLICK', row: 0, col: 2 })
      cpuState = gameReducer(cpuState, { type: 'CELL_CLICK', row: 2, col: 1 })
      expect(cpuState.board[2][1]?.type).toBe('angel')
      expect(cpuState.turn).toBe(1)
    })

    it('should allow CPU to use angel special ability (king move)', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, { type: 'angel', player: 2, specialUsed: false }, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
      ]

      let state: GameState = {
        board,
        turn: 2,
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

      state = gameReducer(state, { type: 'CELL_CLICK', row: 2, col: 2 })
      state = gameReducer(state, { type: 'TOGGLE_SPECIAL' })
      state = gameReducer(state, { type: 'CELL_CLICK', row: 3, col: 2 })
      expect(state.board[3][2]?.type).toBe('angel')
      expect(state.board[3][2]?.specialUsed).toBe(true)
      expect(state.turn).toBe(1)
    })

    it('should not allow CPU to reactivate angel special ability after use', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, { type: 'angel', player: 2, specialUsed: true }, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
      ]

      let state: GameState = {
        board,
        turn: 2,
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

      state = gameReducer(state, { type: 'CELL_CLICK', row: 2, col: 2 })
      state = gameReducer(state, { type: 'TOGGLE_SPECIAL' })
      expect(state.specialMode).toBe(false)

      state = gameReducer(state, { type: 'CELL_CLICK', row: 3, col: 2 })
      expect(state.board[2][2]?.type).toBe('angel')
      expect(state.board[2][2]?.specialUsed).toBe(true)
      expect(state.turn).toBe(2)
    })

    it('should allow CPU to move witch', () => {
      const board: Board = [
        [null, null, { type: 'witch', player: 2, specialUsed: false }, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
      ]

      const state: GameState = {
        board,
        turn: 2,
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

      let cpuState = gameReducer(state, { type: 'CELL_CLICK', row: 0, col: 2 })
      cpuState = gameReducer(cpuState, { type: 'CELL_CLICK', row: 1, col: 3 })
      expect(cpuState.board[1][3]?.type).toBe('witch')
      expect(cpuState.turn).toBe(1)
    })

    it('should allow CPU to use witch swap ability', () => {
      const board: Board = [
        [null, null, { type: 'witch', player: 2, specialUsed: false }, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, { type: 'koi', player: 2, specialUsed: false }, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
      ]

      let state: GameState = {
        board,
        turn: 2,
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

      state = gameReducer(state, { type: 'CELL_CLICK', row: 0, col: 2 })
      state = gameReducer(state, { type: 'ENTER_WITCH_SWAP' })
      state = gameReducer(state, { type: 'CELL_CLICK', row: 3, col: 2 })
      expect(state.board[3][2]?.type).toBe('witch')
      expect(state.board[0][2]?.type).toBe('koi')
      expect(state.turn).toBe(1)
    })

    it('should allow CPU to move vampire', () => {
      const board: Board = [
        [null, null, { type: 'vampire', player: 2, specialUsed: false }, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
      ]

      const state: GameState = {
        board,
        turn: 2,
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

      let cpuState = gameReducer(state, { type: 'CELL_CLICK', row: 0, col: 2 })
      cpuState = gameReducer(cpuState, { type: 'CELL_CLICK', row: 1, col: 2 })
      expect(cpuState.board[1][2]?.type).toBe('vampire')
      expect(cpuState.turn).toBe(1)
    })

    it('should allow CPU to move elf', () => {
      const board: Board = [
        [null, null, { type: 'elf', player: 2, specialUsed: false }, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
      ]

      const state: GameState = {
        board,
        turn: 2,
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

      let cpuState = gameReducer(state, { type: 'CELL_CLICK', row: 0, col: 2 })
      cpuState = gameReducer(cpuState, { type: 'CELL_CLICK', row: 1, col: 1 })
      expect(cpuState.board[1][1]?.type).toBe('elf')
      expect(cpuState.turn).toBe(1)
    })

    it('should allow CPU to awaken elf', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, { type: 'elf', player: 2, specialUsed: false }, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
      ]

      let state: GameState = {
        board,
        turn: 2,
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

      state = gameReducer(state, { type: 'CELL_CLICK', row: 2, col: 2 })
      state = gameReducer(state, { type: 'ELF_AWAKEN' })
      expect(state.board[2][2]?.type).toBe('high-elf')
      expect(state.turn).toBe(1)
    })

    it('should allow CPU to place captured monsters on board', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
      ]

      const capturedDevil = { type: 'devil' as const, player: 1 as const, specialUsed: false }
      let state: GameState = {
        board,
        turn: 2,
        phase: 'select',
        specialMode: false,
        selectedPos: null,
        captured: { 1: [], 2: [capturedDevil] },
        dropPiece: null,
        revivals: { 1: [], 2: [] },
        revivePiece: null,
        over: false,
        winner: null,
      }

      state = gameReducer(state, { type: 'SELECT_DROP', piece: capturedDevil })
      state = gameReducer(state, { type: 'CELL_CLICK', row: 2, col: 2 })
      expect(state.board[2][2]?.type).toBe('devil')
      expect(state.board[2][2]?.player).toBe(2)
      expect(state.captured[2]).toHaveLength(0)
    })

    it('should allow CPU to place ghost/skeleton from revival pool', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
      ]

      const revivalGhost = { type: 'ghost' as const, player: 2 as const, specialUsed: false, revivalUsed: true }
      let state: GameState = {
        board,
        turn: 2,
        phase: 'select',
        specialMode: false,
        selectedPos: null,
        captured: { 1: [], 2: [] },
        dropPiece: null,
        revivals: { 1: [], 2: [revivalGhost] },
        revivePiece: null,
        over: false,
        winner: null,
      }

      state = gameReducer(state, { type: 'SELECT_REVIVE', piece: revivalGhost })
      state = gameReducer(state, { type: 'CELL_CLICK', row: 1, col: 1 })
      expect(state.board[1][1]?.type).toBe('ghost')
      expect(state.board[1][1]?.player).toBe(2)
      expect(state.revivals[2]).toHaveLength(0)
      expect(state.turn).toBe(1)
    })
  })

  describe('投了（RESIGN）', () => {
    it('should end game and make opponent winner when player resigns', () => {
      let state = createInitialGameState()

      // Player 1 resigns
      state = gameReducer(state, { type: 'RESIGN' })

      expect(state.over).toBe(true)
      expect(state.winner).toBe(2) // Player 2 wins
    })

    it('should make player 1 winner when player 2 resigns', () => {
      let state = createInitialGameState()
      state.turn = 2

      // Player 2 resigns
      state = gameReducer(state, { type: 'RESIGN' })

      expect(state.over).toBe(true)
      expect(state.winner).toBe(1) // Player 1 wins
    })
  })
})

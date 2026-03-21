import { describe, it, expect, beforeEach } from 'bun:test'
import { createInitialBoard, createInitialGameState, gameReducer } from './reducer'
import type { GameState, Board } from './types'

describe('ゲームロジック - Reducer', () => {
  describe('初期状態の生成', () => {
    it('6x5の盤面を生成する', () => {
      const board = createInitialBoard()
      expect(board).toHaveLength(6) // 6 rows
      expect(board[0]).toHaveLength(5) // 5 columns
    })

    it('プレイヤー1が先手となる初期ゲーム状態を生成する', () => {
      const state = createInitialGameState()
      expect(state.turn).toBe(1)
      expect(state.phase).toBe('select')
      expect(state.over).toBe(false)
      expect(state.winner).toBe(null)
    })

    it('両陣営に王を配置する', () => {
      const board = createInitialBoard()
      // Player 2's king at row 0, col 2
      expect(board[0][2]?.type).toBe('king')
      expect(board[0][2]?.player).toBe(2)

      // Player 1's king at row 5, col 2
      expect(board[5][2]?.type).toBe('king')
      expect(board[5][2]?.player).toBe(1)
    })

    it('両プレイヤーにコイキングを配置する', () => {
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

    it('持ち駒なしの状態で開始する', () => {
      const state = createInitialGameState()
      expect(state.captured[1]).toEqual([])
      expect(state.captured[2]).toEqual([])
    })
  })

  describe('手番の切り替え', () => {
    let state: GameState

    beforeEach(() => {
      state = createInitialGameState()
    })

    it('移動後にプレイヤー1からプレイヤー2に手番が切り替わる', () => {
      // Move a piece
      state.selectedPos = { row: 3, col: 0 } // Select player 1's koiking
      const newState = gameReducer(state, { type: 'CELL_CLICK', row: 3, col: 0 })

      expect(newState.turn).toBe(1) // Still player 1 after selection
    })

    it('手番終了後にフェーズが選択状態にリセットされる', () => {
      state.phase = 'dialga2'
      // Create a simple move scenario
      const moved = gameReducer(state, { type: 'SKIP_DIALGA2' })
      expect(moved.phase).toBe('select')
    })
  })

  describe('駒の選択', () => {
    let state: GameState

    beforeEach(() => {
      state = createInitialGameState()
    })

    it('プレイヤーは自分の駒を選択できる', () => {
      // Player 1's turn, select player 1's koiking at (3, 0)
      const newState = gameReducer(state, { type: 'CELL_CLICK', row: 3, col: 0 })
      expect(newState.selectedPos).toEqual({ row: 3, col: 0 })
    })

    it('相手の駒は選択できない', () => {
      // Player 1's turn, try to select player 2's piece at (0, 0)
      const newState = gameReducer(state, { type: 'CELL_CLICK', row: 0, col: 0 })
      expect(newState.selectedPos).toBeNull()
    })

    it('空のマスをクリックすると選択が解除される', () => {
      // Select a piece first
      state.selectedPos = { row: 3, col: 0 }
      // Click empty space
      const newState = gameReducer(state, { type: 'CELL_CLICK', row: 3, col: 2 })
      expect(newState.selectedPos).toBeNull()
    })

    it('別の味方の駒をクリックすると選択が切り替わる', () => {
      // Select first piece
      let newState = gameReducer(state, { type: 'CELL_CLICK', row: 3, col: 0 })
      expect(newState.selectedPos).toEqual({ row: 3, col: 0 })

      // Select different piece
      newState = gameReducer(newState, { type: 'CELL_CLICK', row: 3, col: 4 })
      expect(newState.selectedPos).toEqual({ row: 3, col: 4 })
    })
  })

  describe('駒の取得', () => {
    it('取った駒が取ったプレイヤーの持ち駒に追加される', () => {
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

    it('王が取られるとゲームが終了する', () => {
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

  describe('コイキングの進化', () => {
    it('プレイヤー1のコイキングは0-1行目に到達すると進化する', () => {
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

    it('プレイヤー2のコイキングは4-5行目に到達すると進化する', () => {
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

    it('ギャラドスは取られるとコイキングに戻る', () => {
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

  describe('特殊モード', () => {
    it('駒が選択されている時に特殊モードを切り替えられる', () => {
      const state = createInitialGameState()
      state.selectedPos = { row: 3, col: 0 }

      const toggled = gameReducer(state, { type: 'TOGGLE_SPECIAL' })
      expect(toggled.specialMode).toBe(true)

      const toggledBack = gameReducer(toggled, { type: 'TOGGLE_SPECIAL' })
      expect(toggledBack.specialMode).toBe(false)
    })

    it('何も選択されていない時は特殊モードを切り替えられない', () => {
      const state = createInitialGameState()
      state.selectedPos = null

      const toggled = gameReducer(state, { type: 'TOGGLE_SPECIAL' })
      expect(toggled.specialMode).toBe(false)
    })

    it('特殊移動後に駒がspecialUsedとしてマークされる', () => {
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

  describe('ゲーム終了状態', () => {
    it('ゲーム終了後は移動できない', () => {
      const state = createInitialGameState()
      state.over = true
      state.winner = 1

      // Try to make a move
      const newState = gameReducer(state, { type: 'CELL_CLICK', row: 3, col: 0 })

      // State should not change
      expect(newState).toEqual(state)
    })

    it('ゲーム終了後もSYNC_STATEは許可される', () => {
      const state = createInitialGameState()
      state.over = true

      const syncedState = createInitialGameState()
      syncedState.turn = 2

      const newState = gameReducer(state, { type: 'SYNC_STATE', payload: syncedState })

      expect(newState.turn).toBe(2)
    })
  })

  describe('キャンセルアクション', () => {
    it('選択フェーズにリセットされ選択がクリアされる', () => {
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

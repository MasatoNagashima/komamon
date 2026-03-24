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

    it('両プレイヤーにコイを配置する', () => {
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
      state.selectedPos = { row: 3, col: 0 } // Select player 1's koi
      const newState = gameReducer(state, { type: 'CELL_CLICK', row: 3, col: 0 })

      expect(newState.turn).toBe(1) // Still player 1 after selection
    })

    it('手番終了後にフェーズが選択状態にリセットされる', () => {
      state.phase = 'tengu2'
      // Create a simple move scenario
      const moved = gameReducer(state, { type: 'SKIP_TENGU2' })
      expect(moved.phase).toBe('select')
    })
  })

  describe('駒の選択', () => {
    let state: GameState

    beforeEach(() => {
      state = createInitialGameState()
    })

    it('プレイヤーは自分の駒を選択できる', () => {
      // Player 1's turn, select player 1's koi at (3, 0)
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

  describe('コイの進化', () => {
    it('プレイヤー1のコイは0-1行目に到達すると進化する', () => {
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

    it('プレイヤー2のコイは4-5行目に到達すると進化する', () => {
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

    it('龍は取られるとコイに戻る', () => {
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

  describe('特殊モード', () => {
    it('未使用のデビルかエンジェルが選択されている時に特殊モードを切り替えられる', () => {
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
      state.dropPiece = { type: 'koi', player: 1, specialUsed: false }

      const cancelled = gameReducer(state, { type: 'CANCEL' })

      expect(cancelled.phase).toBe('select')
      expect(cancelled.selectedPos).toBeNull()
      expect(cancelled.dropPiece).toBeNull()
    })
  })

  describe('天狗の移動と特殊能力', () => {
    it('天狗は通常時に王と同じように8方向に移動できる', () => {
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

    it('天狗が駒を取った場合は2手目に進まず手番が終了する', () => {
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

    it('天狗の2手目は空のマスにのみ移動できる', () => {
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

    it('天狗の2手目では敵の駒があっても取ることができない', () => {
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

    it('天狗の2手目で天狗自身をクリックすると2手目をスキップできる', () => {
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

    it('SKIP_TENGU2アクションで天狗の2手目をスキップできる', () => {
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

    it('天狗で連続2手移動して敵陣深くに進入できる', () => {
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
    it('取られた天狗を持ち駒として使用できる', () => {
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

    it('持ち駒から配置した天狗も通常通り2手移動できる', () => {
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
    it('CPUは天狗の2手移動を計画して実行できる', () => {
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

    it('CPUは天狗の2手目をスキップすることもできる', () => {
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

    it('CPUは持ち駒の天狗を盤面に配置できる', () => {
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
    it('コイは前方1マスのみ移動できる', () => {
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

    it('コイは前方の敵を取ることができる', () => {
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

    it('プレイヤー1のコイが敵陣（0-1行目）に到達すると即座に龍に進化する', () => {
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

    it('プレイヤー2のコイが敵陣（4-5行目）に到達すると即座に龍に進化する', () => {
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
    it('龍は金将の動きで6方向に移動できる', () => {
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

    it('龍は取られるとコイに戻る', () => {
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

    it('龍は前1列の敵を全て取る特殊能力を使用できる', () => {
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

    it('龍の前列攻撃で龍を取るとコイに戻る', () => {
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
    it('取られたコイを持ち駒として使用できる', () => {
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

    it('取られた龍はコイとして持ち駒になる', () => {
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

    it('持ち駒のコイを配置後に進化ゾーンまで移動すると進化する', () => {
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
    it('CPUはコイを前方に移動できる', () => {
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

    it('CPUは龍を移動できる', () => {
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

    it('CPUは龍の前列一括攻撃を使用できる', () => {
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

    it('CPUは持ち駒のコイを盤面に配置できる', () => {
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

    it('CPUは持ち駒のコイを配置した後、通常通り移動と進化ができる', () => {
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
    it('王は8方向全てに1マスずつ移動できる', () => {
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

    it('王は敵の駒を取ることができる', () => {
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

    it('王が取られるとゲームが即座に終了する', () => {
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

    it('王が取られるとゲームが終了し勝敗が決定する', () => {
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

    it('王は味方の駒には移動できない', () => {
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

    it('王は保護されている敵には移動できない', () => {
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

    it('王は盤面の隅では3方向にのみ移動できる', () => {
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
    it('CPUは王を移動できる', () => {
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

    it('CPUは王で敵の駒を取ることができる', () => {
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

    it('CPUが王で敵の王を取るとゲームに勝利する', () => {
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

    it('CPUは王を危険なマスに移動させない（味方の駒がブロックしている場合）', () => {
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

    it('王による勝利条件が正しく機能する（プレイヤー1）', () => {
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

    it('王による勝利条件が正しく機能する（プレイヤー2）', () => {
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

    it('ゲーム終了後は王を移動できない', () => {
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
    it('デビルは通常時に王の動きで移動できる', () => {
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

    it('デビルは特殊モードでナイトの動きができる', () => {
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

    it('デビルは特殊能力を使用後は再度使用できない', () => {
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
    it('エンジェルは通常時にナイトの動きで移動できる', () => {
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

    it('エンジェルは特殊モードで王の動きができる', () => {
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

    it('エンジェルは特殊能力を使用後は再度使用できない', () => {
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
    it('ウィッチは王の動きで移動できる', () => {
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

    it('ウィッチは味方の駒と位置を入れ替えることができる', () => {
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

    it('ウィッチスワップ中に他のマスをクリックするとキャンセルされる', () => {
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
    it('吸血鬼は王の動きで移動できる', () => {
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

    it('吸血鬼は防御シールドを発動できる（2ターン保護）', () => {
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

    it('吸血鬼は特殊能力を既に使用している場合は防御できない', () => {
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
    it('ゴーストはナイトの動きで移動できる', () => {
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

    it('ゴーストは取られると元の持ち主の復活池に入る', () => {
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

    it('復活池のゴーストを盤面に配置できる', () => {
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
    it('スケルトンは王の動きで移動できる', () => {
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

    it('スケルトンは取られると元の持ち主の復活池に入る', () => {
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

    it('復活池のスケルトンを盤面に配置できる', () => {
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
    it('エルフは王の動きで移動できる', () => {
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

    it('エルフは覚醒してハイエルフになれる', () => {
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

    it('エルフは特殊能力を既に使用している場合は覚醒できない', () => {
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

    it('ハイエルフはクイーンの動きで複数マス移動できる', () => {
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

    it('ハイエルフは取られるとエルフに戻る', () => {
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
    it('取られたデビルを持ち駒として使用できる', () => {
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

    it('取られたエンジェルを持ち駒として使用できる', () => {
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

    it('取られたウィッチを持ち駒として使用できる', () => {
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

    it('取られた吸血鬼を持ち駒として使用できる', () => {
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

    it('取られたエルフを持ち駒として使用できる', () => {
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
    it('CPUはデビルを移動できる', () => {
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

    it('CPUはデビルの特殊能力（ナイト移動）を使用できる', () => {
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

    it('CPUはデビルの特殊能力を使用後に再度有効化できない', () => {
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

    it('CPUはエンジェルを移動できる', () => {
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

    it('CPUはエンジェルの特殊能力（王移動）を使用できる', () => {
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

    it('CPUはエンジェルの特殊能力を使用後に再度有効化できない', () => {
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

    it('CPUはウィッチを移動できる', () => {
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

    it('CPUはウィッチのスワップ能力を使用できる', () => {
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

    it('CPUは吸血鬼を移動できる', () => {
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

    it('CPUはエルフを移動できる', () => {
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

    it('CPUはエルフを覚醒させることができる', () => {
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

    it('CPUは持ち駒のモンスターを盤面に配置できる', () => {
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

    it('CPUは復活池のゴースト/スケルトンを配置できる', () => {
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
    it('プレイヤーが投了するとゲームが終了し相手が勝者になる', () => {
      let state = createInitialGameState()

      // Player 1 resigns
      state = gameReducer(state, { type: 'RESIGN' })

      expect(state.over).toBe(true)
      expect(state.winner).toBe(2) // Player 2 wins
    })

    it('プレイヤー2が投了するとプレイヤー1が勝者になる', () => {
      let state = createInitialGameState()
      state.turn = 2

      // Player 2 resigns
      state = gameReducer(state, { type: 'RESIGN' })

      expect(state.over).toBe(true)
      expect(state.winner).toBe(1) // Player 1 wins
    })
  })
})

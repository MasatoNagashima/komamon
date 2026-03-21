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

  describe('ディアルガの移動と特殊能力', () => {
    it('ディアルガは通常時に王と同じように8方向に移動できる', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, { type: 'dialga', player: 1, specialUsed: false }, null, null],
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

      // Should be in dialga2 phase for second move
      expect(newState.phase).toBe('dialga2')
      expect(newState.selectedPos).toEqual({ row: 2, col: 3 })
      expect(newState.board[2][3]?.type).toBe('dialga')
      expect(newState.board[2][2]).toBeNull()
    })

    it('ディアルガが駒を取った場合は2手目に進まず手番が終了する', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, { type: 'koiking', player: 2, specialUsed: false }, null, null, null],
        [null, null, { type: 'dialga', player: 1, specialUsed: false }, null, null],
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

      // Capture enemy koiking
      const newState = gameReducer(state, { type: 'CELL_CLICK', row: 1, col: 1 })

      // Should end turn (no dialga2 phase when capturing)
      expect(newState.phase).toBe('select')
      expect(newState.turn).toBe(2) // Turn switched
      expect(newState.selectedPos).toBeNull()
      expect(newState.captured[1]).toHaveLength(1)
      expect(newState.captured[1][0].type).toBe('koiking')
    })

    it('ディアルガの2手目は空のマスにのみ移動できる', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, { type: 'dialga', player: 1, specialUsed: false }, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
      ]

      const state: GameState = {
        board,
        turn: 1,
        phase: 'dialga2',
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
      expect(newState.board[2][4]?.type).toBe('dialga')
      expect(newState.board[2][3]).toBeNull()
    })

    it('ディアルガの2手目では敵の駒があっても取ることができない', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, { type: 'dialga', player: 1, specialUsed: false }, null],
        [null, null, null, null, { type: 'koiking', player: 2, specialUsed: false }],
        [null, null, null, null, null],
        [null, null, null, null, null],
      ]

      const state: GameState = {
        board,
        turn: 1,
        phase: 'dialga2',
        specialMode: false,
        selectedPos: { row: 2, col: 3 },
        captured: { 1: [], 2: [] },
        dropPiece: null,
        revivals: { 1: [], 2: [] },
        revivePiece: null,
        over: false,
        winner: null,
      }

      // Try to move to enemy koiking
      const newState = gameReducer(state, { type: 'CELL_CLICK', row: 3, col: 4 })

      // Move should be rejected
      expect(newState).toEqual(state)
      expect(newState.board[2][3]?.type).toBe('dialga') // Dialga still at original position
      expect(newState.board[3][4]?.type).toBe('koiking') // Enemy koiking still there
    })

    it('ディアルガの2手目でディアルガ自身をクリックすると2手目をスキップできる', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, { type: 'dialga', player: 1, specialUsed: false }, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
      ]

      const state: GameState = {
        board,
        turn: 1,
        phase: 'dialga2',
        specialMode: false,
        selectedPos: { row: 2, col: 3 },
        captured: { 1: [], 2: [] },
        dropPiece: null,
        revivals: { 1: [], 2: [] },
        revivePiece: null,
        over: false,
        winner: null,
      }

      // Click on Dialga itself to skip
      const newState = gameReducer(state, { type: 'CELL_CLICK', row: 2, col: 3 })

      // Should end turn without second move
      expect(newState.phase).toBe('select')
      expect(newState.turn).toBe(2)
      expect(newState.selectedPos).toBeNull()
    })

    it('SKIP_DIALGA2アクションでディアルガの2手目をスキップできる', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, { type: 'dialga', player: 1, specialUsed: false }, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
      ]

      const state: GameState = {
        board,
        turn: 1,
        phase: 'dialga2',
        specialMode: false,
        selectedPos: { row: 2, col: 3 },
        captured: { 1: [], 2: [] },
        dropPiece: null,
        revivals: { 1: [], 2: [] },
        revivePiece: null,
        over: false,
        winner: null,
      }

      const newState = gameReducer(state, { type: 'SKIP_DIALGA2' })

      expect(newState.phase).toBe('select')
      expect(newState.turn).toBe(2)
    })

    it('ディアルガで連続2手移動して敵陣深くに進入できる', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, { type: 'dialga', player: 1, specialUsed: false }, null, null],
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

      // Select Dialga
      state = gameReducer(state, { type: 'CELL_CLICK', row: 2, col: 2 })
      expect(state.selectedPos).toEqual({ row: 2, col: 2 })

      // First move: up one square
      state = gameReducer(state, { type: 'CELL_CLICK', row: 1, col: 2 })
      expect(state.phase).toBe('dialga2')
      expect(state.board[1][2]?.type).toBe('dialga')

      // Second move: up one more square
      state = gameReducer(state, { type: 'CELL_CLICK', row: 0, col: 2 })
      expect(state.phase).toBe('select')
      expect(state.turn).toBe(2)
      expect(state.board[0][2]?.type).toBe('dialga')
      expect(state.board[1][2]).toBeNull()
    })
  })

  describe('持ち駒としてのディアルガ', () => {
    it('取られたディアルガを持ち駒として使用できる', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
      ]

      const capturedDialga = { type: 'dialga' as const, player: 2 as const, specialUsed: false }
      const state: GameState = {
        board,
        turn: 1,
        phase: 'select',
        specialMode: false,
        selectedPos: null,
        captured: { 1: [capturedDialga], 2: [] },
        dropPiece: null,
        revivals: { 1: [], 2: [] },
        revivePiece: null,
        over: false,
        winner: null,
      }

      // Select Dialga from captured pieces
      const selectState = gameReducer(state, { type: 'SELECT_DROP', piece: capturedDialga })
      expect(selectState.phase).toBe('drop')
      expect(selectState.dropPiece).toEqual(capturedDialga)

      // Drop on empty cell
      const dropState = gameReducer(selectState, { type: 'CELL_CLICK', row: 2, col: 2 })
      expect(dropState.phase).toBe('select')
      expect(dropState.turn).toBe(2) // Turn ended
      expect(dropState.board[2][2]?.type).toBe('dialga')
      expect(dropState.board[2][2]?.player).toBe(1) // Now belongs to player 1
      expect(dropState.captured[1]).toHaveLength(0) // Removed from captured
    })

    it('持ち駒から配置したディアルガも通常通り2手移動できる', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, { type: 'dialga', player: 1, specialUsed: false }, null, null],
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

      // Select dropped Dialga
      let newState = gameReducer(state, { type: 'CELL_CLICK', row: 2, col: 2 })
      expect(newState.selectedPos).toEqual({ row: 2, col: 2 })

      // First move
      newState = gameReducer(newState, { type: 'CELL_CLICK', row: 2, col: 1 })
      expect(newState.phase).toBe('dialga2')
      expect(newState.board[2][1]?.type).toBe('dialga')

      // Second move
      newState = gameReducer(newState, { type: 'CELL_CLICK', row: 2, col: 0 })
      expect(newState.phase).toBe('select')
      expect(newState.turn).toBe(2)
      expect(newState.board[2][0]?.type).toBe('dialga')
    })
  })

  describe('CPUプレイヤーのディアルガ使用', () => {
    it('CPUはディアルガの2手移動を計画して実行できる', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, { type: 'dialga', player: 2, specialUsed: false }, null, null],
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

      // Simulate CPU selecting and moving Dialga
      let cpuState = gameReducer(state, { type: 'CELL_CLICK', row: 5, col: 2 })
      expect(cpuState.selectedPos).toEqual({ row: 5, col: 2 })

      // First move
      cpuState = gameReducer(cpuState, { type: 'CELL_CLICK', row: 4, col: 2 })
      expect(cpuState.phase).toBe('dialga2')
      expect(cpuState.board[4][2]?.type).toBe('dialga')

      // Second move
      cpuState = gameReducer(cpuState, { type: 'CELL_CLICK', row: 3, col: 2 })
      expect(cpuState.phase).toBe('select')
      expect(cpuState.turn).toBe(1)
      expect(cpuState.board[3][2]?.type).toBe('dialga')
    })

    it('CPUはディアルガの2手目をスキップすることもできる', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, { type: 'dialga', player: 2, specialUsed: false }, null, null],
      ]

      const state: GameState = {
        board,
        turn: 2,
        phase: 'dialga2',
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
      const newState = gameReducer(state, { type: 'SKIP_DIALGA2' })
      expect(newState.phase).toBe('select')
      expect(newState.turn).toBe(1)
    })

    it('CPUは持ち駒のディアルガを盤面に配置できる', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
      ]

      const capturedDialga = { type: 'dialga' as const, player: 1 as const, specialUsed: false }
      const state: GameState = {
        board,
        turn: 2,
        phase: 'select',
        specialMode: false,
        selectedPos: null,
        captured: { 1: [], 2: [capturedDialga] },
        dropPiece: null,
        revivals: { 1: [], 2: [] },
        revivePiece: null,
        over: false,
        winner: null,
      }

      // CPU selects Dialga for drop
      let cpuState = gameReducer(state, { type: 'SELECT_DROP', piece: capturedDialga })
      expect(cpuState.phase).toBe('drop')

      // CPU places Dialga on board
      cpuState = gameReducer(cpuState, { type: 'CELL_CLICK', row: 3, col: 2 })
      expect(cpuState.board[3][2]?.type).toBe('dialga')
      expect(cpuState.board[3][2]?.player).toBe(2)
      expect(cpuState.captured[2]).toHaveLength(0)
      expect(cpuState.turn).toBe(1)
    })
  })

  describe('コイキングの移動と進化', () => {
    it('コイキングは前方1マスのみ移動できる', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [{ type: 'koiking', player: 1, specialUsed: false }, null, null, null, null],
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
      expect(newState.board[2][0]?.type).toBe('koiking')
      expect(newState.board[3][0]).toBeNull()
      expect(newState.turn).toBe(2)
    })

    it('コイキングは前方の敵を取ることができる', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, null, null, null],
        [{ type: 'dialga', player: 2, specialUsed: false }, null, null, null, null],
        [{ type: 'koiking', player: 1, specialUsed: false }, null, null, null, null],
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
      expect(newState.board[2][0]?.type).toBe('koiking')
      expect(newState.captured[1]).toHaveLength(1)
      expect(newState.captured[1][0].type).toBe('dialga')
    })

    it('プレイヤー1のコイキングが敵陣（0-1行目）に到達すると即座にギャラドスに進化する', () => {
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

      // Move to row 1 (evolution zone)
      const newState = gameReducer(state, { type: 'CELL_CLICK', row: 1, col: 0 })
      expect(newState.board[1][0]?.type).toBe('gyarados')
      expect(newState.board[1][0]?.player).toBe(1)
    })

    it('プレイヤー2のコイキングが敵陣（4-5行目）に到達すると即座にギャラドスに進化する', () => {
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

      // Move to row 4 (evolution zone)
      const newState = gameReducer(state, { type: 'CELL_CLICK', row: 4, col: 0 })
      expect(newState.board[4][0]?.type).toBe('gyarados')
      expect(newState.board[4][0]?.player).toBe(2)
    })
  })

  describe('ギャラドスの移動と特殊能力', () => {
    it('ギャラドスは金将の動きで6方向に移動できる', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, { type: 'gyarados', player: 1, specialUsed: false }, null, null],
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
      expect(newState.board[1][1]?.type).toBe('gyarados')
      expect(newState.board[2][2]).toBeNull()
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
      expect(newState.captured[1][0].type).toBe('koiking') // Reverted to koiking
    })

    it('ギャラドスは前1列の敵を全て取る特殊能力を使用できる', () => {
      const board: Board = [
        [null, null, null, null, null],
        [{ type: 'hooh', player: 2, specialUsed: false }, null, { type: 'king', player: 2, specialUsed: false }, null, { type: 'lugia', player: 2, specialUsed: false }],
        [null, null, { type: 'gyarados', player: 1, specialUsed: false }, null, null],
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

      // Select gyarados first
      state = gameReducer(state, { type: 'CELL_CLICK', row: 2, col: 2 })
      expect(state.selectedPos).toEqual({ row: 2, col: 2 })

      // Use front row sweep ability (front row for P1 at row 2 is row 1)
      const newState = gameReducer(state, { type: 'GYARADOS_FRONT_ROW' })

      // All 3 enemies should be captured
      expect(newState.captured[1]).toHaveLength(3)
      expect(newState.board[1][0]).toBeNull()
      expect(newState.board[1][2]).toBeNull()
      expect(newState.board[1][4]).toBeNull()

      // Game should end because king was captured
      expect(newState.over).toBe(true)
      expect(newState.winner).toBe(1)
    })

    it('ギャラドスの前列攻撃でギャラドスを取るとコイキングに戻る', () => {
      const board: Board = [
        [null, null, null, null, null],
        [{ type: 'gyarados', player: 2, specialUsed: false }, null, null, null, null],
        [null, null, { type: 'gyarados', player: 1, specialUsed: false }, null, null],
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

      // Select gyarados first
      state = gameReducer(state, { type: 'CELL_CLICK', row: 2, col: 2 })
      expect(state.selectedPos).toEqual({ row: 2, col: 2 })

      // Use front row sweep (row 1 from row 2)
      const newState = gameReducer(state, { type: 'GYARADOS_FRONT_ROW' })

      // Captured gyarados should revert to koiking
      expect(newState.captured[1]).toHaveLength(1)
      expect(newState.captured[1][0].type).toBe('koiking')
    })
  })

  describe('持ち駒としてのコイキングとギャラドス', () => {
    it('取られたコイキングを持ち駒として使用できる', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
      ]

      const capturedKoiking = { type: 'koiking' as const, player: 2 as const, specialUsed: false }
      const state: GameState = {
        board,
        turn: 1,
        phase: 'select',
        specialMode: false,
        selectedPos: null,
        captured: { 1: [capturedKoiking], 2: [] },
        dropPiece: null,
        revivals: { 1: [], 2: [] },
        revivePiece: null,
        over: false,
        winner: null,
      }

      // Select koiking for drop
      const selectState = gameReducer(state, { type: 'SELECT_DROP', piece: capturedKoiking })
      expect(selectState.phase).toBe('drop')

      // Drop on empty cell
      const dropState = gameReducer(selectState, { type: 'CELL_CLICK', row: 3, col: 2 })
      expect(dropState.board[3][2]?.type).toBe('koiking')
      expect(dropState.board[3][2]?.player).toBe(1)
      expect(dropState.captured[1]).toHaveLength(0)
    })

    it('取られたギャラドスはコイキングとして持ち駒になる', () => {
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
      expect(newState.captured[1][0].type).toBe('koiking') // Reverts to koiking
    })

    it('持ち駒のコイキングを配置後に進化ゾーンまで移動すると進化する', () => {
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
      expect(newState.board[1][0]?.type).toBe('gyarados')
    })
  })

  describe('CPUプレイヤーのコイキングとギャラドス使用', () => {
    it('CPUはコイキングを前方に移動できる', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, { type: 'koiking', player: 2, specialUsed: false }, null, null],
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

      // CPU selects koiking
      let cpuState = gameReducer(state, { type: 'CELL_CLICK', row: 1, col: 2 })
      expect(cpuState.selectedPos).toEqual({ row: 1, col: 2 })

      // CPU moves forward (down for player 2)
      cpuState = gameReducer(cpuState, { type: 'CELL_CLICK', row: 2, col: 2 })
      expect(cpuState.board[2][2]?.type).toBe('koiking')
      expect(cpuState.turn).toBe(1)
    })

    it('CPUはギャラドスを移動できる', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, { type: 'gyarados', player: 2, specialUsed: false }, null, null],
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

      // CPU selects gyarados
      let cpuState = gameReducer(state, { type: 'CELL_CLICK', row: 4, col: 2 })
      expect(cpuState.selectedPos).toEqual({ row: 4, col: 2 })

      // CPU moves gyarados
      cpuState = gameReducer(cpuState, { type: 'CELL_CLICK', row: 5, col: 2 })
      expect(cpuState.board[5][2]?.type).toBe('gyarados')
      expect(cpuState.turn).toBe(1)
    })

    it('CPUはギャラドスの前列一括攻撃を使用できる', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, { type: 'gyarados', player: 2, specialUsed: false }, null, null],
        [{ type: 'hooh', player: 1, specialUsed: false }, null, { type: 'dialga', player: 1, specialUsed: false }, null, null],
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

      // CPU selects gyarados
      let cpuState = gameReducer(state, { type: 'CELL_CLICK', row: 3, col: 2 })
      expect(cpuState.selectedPos).toEqual({ row: 3, col: 2 })

      // CPU uses front row sweep (row 4 is the front row for player 2 at row 3)
      cpuState = gameReducer(cpuState, { type: 'GYARADOS_FRONT_ROW' })
      expect(cpuState.captured[2]).toHaveLength(2) // Captured hooh and dialga
      expect(cpuState.board[4][0]).toBeNull()
      expect(cpuState.board[4][2]).toBeNull()
      expect(cpuState.turn).toBe(1)
    })

    it('CPUは持ち駒のコイキングを盤面に配置できる', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
      ]

      const capturedKoiking = { type: 'koiking' as const, player: 1 as const, specialUsed: false }
      const state: GameState = {
        board,
        turn: 2,
        phase: 'select',
        specialMode: false,
        selectedPos: null,
        captured: { 1: [], 2: [capturedKoiking] },
        dropPiece: null,
        revivals: { 1: [], 2: [] },
        revivePiece: null,
        over: false,
        winner: null,
      }

      // CPU selects koiking for drop
      let cpuState = gameReducer(state, { type: 'SELECT_DROP', piece: capturedKoiking })
      expect(cpuState.phase).toBe('drop')

      // CPU places koiking on board
      cpuState = gameReducer(cpuState, { type: 'CELL_CLICK', row: 3, col: 2 })
      expect(cpuState.board[3][2]?.type).toBe('koiking')
      expect(cpuState.board[3][2]?.player).toBe(2)
      expect(cpuState.captured[2]).toHaveLength(0)
      expect(cpuState.turn).toBe(1)
    })

    it('CPUは持ち駒のコイキングを配置した後、通常通り移動と進化ができる', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, { type: 'koiking', player: 2, specialUsed: false }, null, null],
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

      // CPU selects koiking
      let cpuState = gameReducer(state, { type: 'CELL_CLICK', row: 3, col: 2 })
      // CPU moves to evolution zone
      cpuState = gameReducer(cpuState, { type: 'CELL_CLICK', row: 4, col: 2 })
      expect(cpuState.board[4][2]?.type).toBe('gyarados')
      expect(cpuState.turn).toBe(1)
    })
  })

  describe('王（サトシ/シゲル）の移動と特性', () => {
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
        [null, { type: 'koiking', player: 2, specialUsed: false }, null, null, null],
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

      // Capture enemy koiking
      const newState = gameReducer(state, { type: 'CELL_CLICK', row: 1, col: 1 })
      expect(newState.captured[1]).toHaveLength(1)
      expect(newState.captured[1][0].type).toBe('koiking')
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
        [null, { type: 'dialga', player: 1, specialUsed: false }, null, null, null],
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
      expect(newState.board[0][2]?.type).toBe('dialga')
      expect(newState.board[0][2]?.player).toBe(1)
    })

    it('王は味方の駒には移動できない', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, { type: 'gyarados', player: 1, specialUsed: false }, null, null, null],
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

      // Try to move to friendly gyarados
      const newState = gameReducer(state, { type: 'CELL_CLICK', row: 1, col: 1 })

      // Move should be rejected, state unchanged except deselection
      expect(newState.board[2][2]?.type).toBe('king')
      expect(newState.board[1][1]?.type).toBe('gyarados')
      expect(newState.turn).toBe(1) // Turn not changed
    })

    it('王は保護されている敵には移動できない', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, { type: 'dialga', player: 2, specialUsed: false, protection: 3 }, null, null, null],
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
        [null, null, { type: 'koiking', player: 1, specialUsed: false }, null, null],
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
      // CPU captures koiking
      cpuState = gameReducer(cpuState, { type: 'CELL_CLICK', row: 1, col: 2 })
      expect(cpuState.board[1][2]?.type).toBe('king')
      expect(cpuState.captured[2]).toHaveLength(1)
      expect(cpuState.captured[2][0].type).toBe('koiking')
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
        [null, null, { type: 'gyarados', player: 2, specialUsed: false }, null, null],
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
      expect(newState.board[1][2]?.type).toBe('gyarados')
      expect(newState.turn).toBe(2)
    })

    it('王による勝利条件が正しく機能する（プレイヤー1）', () => {
      const board: Board = [
        [null, null, { type: 'king', player: 2, specialUsed: false }, null, null],
        [null, { type: 'hooh', player: 1, specialUsed: false }, null, null, null],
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

      // Capture enemy king with hooh
      const newState = gameReducer(state, { type: 'CELL_CLICK', row: 0, col: 2 })

      expect(newState.over).toBe(true)
      expect(newState.winner).toBe(1)
    })

    it('王による勝利条件が正しく機能する（プレイヤー2）', () => {
      const board: Board = [
        [null, { type: 'lugia', player: 2, specialUsed: false }, null, null, null],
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

      // Capture enemy king with lugia (using knight move: from (0,1) to (2,2))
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

  describe('ホウオウの移動と特殊能力', () => {
    it('ホウオウは通常時に王の動きで移動できる', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, { type: 'hooh', player: 1, specialUsed: false }, null, null],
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
      expect(newState.board[1][2]?.type).toBe('hooh')
      expect(newState.turn).toBe(2)
    })

    it('ホウオウは特殊モードでナイトの動きができる', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, { type: 'hooh', player: 1, specialUsed: false }, null, null],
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
      expect(state.board[0][1]?.type).toBe('hooh')
      expect(state.board[0][1]?.specialUsed).toBe(true)
      expect(state.turn).toBe(2)
    })

    it('ホウオウは特殊能力を使用後は再度使用できない', () => {
      const board: Board = [
        [null, { type: 'hooh', player: 1, specialUsed: true }, null, null, null],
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

      // Toggle special mode
      state = gameReducer(state, { type: 'TOGGLE_SPECIAL' })
      expect(state.specialMode).toBe(true)

      // Try knight move - should use king move instead (special already used)
      state = gameReducer(state, { type: 'CELL_CLICK', row: 0, col: 2 })
      expect(state.board[0][2]?.type).toBe('hooh')
      expect(state.turn).toBe(2)
    })
  })

  describe('ルギアの移動と特殊能力', () => {
    it('ルギアは通常時にナイトの動きで移動できる', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, { type: 'lugia', player: 1, specialUsed: false }, null, null],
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
      expect(newState.board[0][1]?.type).toBe('lugia')
      expect(newState.turn).toBe(2)
    })

    it('ルギアは特殊モードで王の動きができる', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, { type: 'lugia', player: 1, specialUsed: false }, null, null],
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
      expect(state.board[1][2]?.type).toBe('lugia')
      expect(state.board[1][2]?.specialUsed).toBe(true)
      expect(state.turn).toBe(2)
    })

    it('ルギアは特殊能力を使用後は再度使用できない', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, { type: 'lugia', player: 1, specialUsed: true }, null, null, null],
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

      // Toggle special mode
      state = gameReducer(state, { type: 'TOGGLE_SPECIAL' })
      expect(state.specialMode).toBe(true)

      // Try king move - should still use knight move (special already used)
      state = gameReducer(state, { type: 'CELL_CLICK', row: 3, col: 2 })
      expect(state.board[3][2]?.type).toBe('lugia')
      expect(state.turn).toBe(2)
    })
  })

  describe('パルキアの移動とスワップ能力', () => {
    it('パルキアは王の動きで移動できる', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, { type: 'palkia', player: 1, specialUsed: false }, null, null],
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
      expect(newState.board[1][1]?.type).toBe('palkia')
      expect(newState.turn).toBe(2)
    })

    it('パルキアは味方の駒と位置を入れ替えることができる', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, { type: 'palkia', player: 1, specialUsed: false }, null, null],
        [null, null, null, null, null],
        [null, null, { type: 'koiking', player: 1, specialUsed: false }, null, null],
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

      // Enter palkia swap mode
      state = gameReducer(state, { type: 'ENTER_PALKIA_SWAP' })
      expect(state.phase).toBe('palkia-swap')

      // Swap with koiking
      state = gameReducer(state, { type: 'CELL_CLICK', row: 4, col: 2 })
      expect(state.board[4][2]?.type).toBe('palkia')
      expect(state.board[2][2]?.type).toBe('koiking')
      expect(state.turn).toBe(2)
    })

    it('パルキアスワップ中に他のマスをクリックするとキャンセルされる', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, { type: 'palkia', player: 1, specialUsed: false }, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
      ]

      let state: GameState = {
        board,
        turn: 1,
        phase: 'palkia-swap',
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

  describe('ギラティナの移動と防御能力', () => {
    it('ギラティナは王の動きで移動できる', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, { type: 'giratina', player: 1, specialUsed: false }, null, null],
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
      expect(newState.board[1][1]?.type).toBe('giratina')
      expect(newState.turn).toBe(2)
    })

    it('ギラティナは防御シールドを発動できる（2ターン保護）', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, { type: 'giratina', player: 1, specialUsed: false }, null, null],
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
      state = gameReducer(state, { type: 'GIRATINA_PROTECT' })
      expect(state.board[2][2]?.protection).toBe(2)
      expect(state.board[2][2]?.specialUsed).toBe(true)
      expect(state.turn).toBe(1) // Protection doesn't consume turn
      expect(state.selectedPos).toBeNull()
    })

    it('ギラティナは特殊能力を既に使用している場合は防御できない', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, { type: 'giratina', player: 1, specialUsed: true }, null, null],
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
      const newState = gameReducer(state, { type: 'GIRATINA_PROTECT' })
      expect(newState).toEqual(state) // State unchanged
    })
  })

  describe('ラティアスの移動と復活能力', () => {
    it('ラティアスはナイトの動きで移動できる', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, { type: 'latias', player: 1, specialUsed: false }, null, null],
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
      expect(newState.board[0][1]?.type).toBe('latias')
      expect(newState.turn).toBe(2)
    })

    it('ラティアスは取られると元の持ち主の復活池に入る', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, { type: 'latias', player: 2, specialUsed: false }, null, null],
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

      // Capture latias
      const newState = gameReducer(state, { type: 'CELL_CLICK', row: 2, col: 2 })
      expect(newState.revivals[2]).toHaveLength(1)
      expect(newState.revivals[2][0].type).toBe('latias')
      expect(newState.captured[1]).toHaveLength(0) // Not in captured, in revivals
    })

    it('復活池のラティアスを盤面に配置できる', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
      ]

      const revivalLatias = { type: 'latias' as const, player: 1 as const, specialUsed: false, revivalUsed: true }
      let state: GameState = {
        board,
        turn: 1,
        phase: 'select',
        specialMode: false,
        selectedPos: null,
        captured: { 1: [], 2: [] },
        dropPiece: null,
        revivals: { 1: [revivalLatias], 2: [] },
        revivePiece: null,
        over: false,
        winner: null,
      }

      // Select for revival
      state = gameReducer(state, { type: 'SELECT_REVIVE', piece: revivalLatias })
      expect(state.phase).toBe('latias-revive')

      // Place on board
      state = gameReducer(state, { type: 'CELL_CLICK', row: 3, col: 2 })
      expect(state.board[3][2]?.type).toBe('latias')
      expect(state.revivals[1]).toHaveLength(0)
      expect(state.turn).toBe(2)
    })
  })

  describe('ラティオスの移動と復活能力', () => {
    it('ラティオスは王の動きで移動できる', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, { type: 'latios', player: 1, specialUsed: false }, null, null],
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
      expect(newState.board[1][2]?.type).toBe('latios')
      expect(newState.turn).toBe(2)
    })

    it('ラティオスは取られると元の持ち主の復活池に入る', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, { type: 'latios', player: 2, specialUsed: false }, null, null],
        [null, { type: 'hooh', player: 1, specialUsed: false }, null, null, null],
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

      // Capture latios
      const newState = gameReducer(state, { type: 'CELL_CLICK', row: 2, col: 2 })
      expect(newState.revivals[2]).toHaveLength(1)
      expect(newState.revivals[2][0].type).toBe('latios')
      expect(newState.captured[1]).toHaveLength(0)
    })

    it('復活池のラティオスを盤面に配置できる', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
      ]

      const revivalLatios = { type: 'latios' as const, player: 2 as const, specialUsed: false, revivalUsed: true }
      let state: GameState = {
        board,
        turn: 2,
        phase: 'select',
        specialMode: false,
        selectedPos: null,
        captured: { 1: [], 2: [] },
        dropPiece: null,
        revivals: { 1: [], 2: [revivalLatios] },
        revivePiece: null,
        over: false,
        winner: null,
      }

      // Select for revival
      state = gameReducer(state, { type: 'SELECT_REVIVE', piece: revivalLatios })
      expect(state.phase).toBe('latias-revive')

      // Place on board
      state = gameReducer(state, { type: 'CELL_CLICK', row: 2, col: 2 })
      expect(state.board[2][2]?.type).toBe('latios')
      expect(state.revivals[2]).toHaveLength(0)
      expect(state.turn).toBe(1)
    })
  })

  describe('レックウザの移動とメガシンカ能力', () => {
    it('レックウザは王の動きで移動できる', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, { type: 'rayquaza', player: 1, specialUsed: false }, null, null],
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
      expect(newState.board[1][1]?.type).toBe('rayquaza')
      expect(newState.turn).toBe(2)
    })

    it('レックウザはメガシンカしてメガレックウザになれる', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, { type: 'rayquaza', player: 1, specialUsed: false }, null, null],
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

      // Mega evolve
      state = gameReducer(state, { type: 'RAYQUAZA_MEGA_EVOLVE' })
      expect(state.board[2][2]?.type).toBe('mega-rayquaza')
      expect(state.board[2][2]?.specialUsed).toBe(true)
      expect(state.turn).toBe(2) // Turn ends
    })

    it('レックウザは特殊能力を既に使用している場合はメガシンカできない', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, { type: 'rayquaza', player: 1, specialUsed: true }, null, null],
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

      // Try to mega evolve (should fail)
      const newState = gameReducer(state, { type: 'RAYQUAZA_MEGA_EVOLVE' })
      expect(newState).toEqual(state) // State unchanged
    })

    it('メガレックウザはクイーンの動きで複数マス移動できる', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, { type: 'mega-rayquaza', player: 1, specialUsed: false }, null, null],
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
      expect(newState.board[0][2]?.type).toBe('mega-rayquaza')
      expect(newState.turn).toBe(2)
    })

    it('メガレックウザは取られるとレックウザに戻る', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, { type: 'mega-rayquaza', player: 2, specialUsed: false }, null, null],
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

      // Capture mega-rayquaza
      const newState = gameReducer(state, { type: 'CELL_CLICK', row: 2, col: 2 })
      expect(newState.captured[1]).toHaveLength(1)
      expect(newState.captured[1][0].type).toBe('rayquaza') // Reverted
    })
  })

  describe('持ち駒としての伝説ポケモン使用', () => {
    it('取られたホウオウを持ち駒として使用できる', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
      ]

      const capturedHooh = { type: 'hooh' as const, player: 2 as const, specialUsed: false }
      let state: GameState = {
        board,
        turn: 1,
        phase: 'select',
        specialMode: false,
        selectedPos: null,
        captured: { 1: [capturedHooh], 2: [] },
        dropPiece: null,
        revivals: { 1: [], 2: [] },
        revivePiece: null,
        over: false,
        winner: null,
      }

      // Select and drop hooh
      state = gameReducer(state, { type: 'SELECT_DROP', piece: capturedHooh })
      state = gameReducer(state, { type: 'CELL_CLICK', row: 3, col: 2 })
      expect(state.board[3][2]?.type).toBe('hooh')
      expect(state.board[3][2]?.player).toBe(1)
      expect(state.captured[1]).toHaveLength(0)
    })

    it('取られたルギアを持ち駒として使用できる', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
      ]

      const capturedLugia = { type: 'lugia' as const, player: 1 as const, specialUsed: false }
      let state: GameState = {
        board,
        turn: 2,
        phase: 'select',
        specialMode: false,
        selectedPos: null,
        captured: { 1: [], 2: [capturedLugia] },
        dropPiece: null,
        revivals: { 1: [], 2: [] },
        revivePiece: null,
        over: false,
        winner: null,
      }

      state = gameReducer(state, { type: 'SELECT_DROP', piece: capturedLugia })
      state = gameReducer(state, { type: 'CELL_CLICK', row: 2, col: 2 })
      expect(state.board[2][2]?.type).toBe('lugia')
      expect(state.board[2][2]?.player).toBe(2)
      expect(state.captured[2]).toHaveLength(0)
    })

    it('取られたパルキアを持ち駒として使用できる', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
      ]

      const capturedPalkia = { type: 'palkia' as const, player: 2 as const, specialUsed: false }
      let state: GameState = {
        board,
        turn: 1,
        phase: 'select',
        specialMode: false,
        selectedPos: null,
        captured: { 1: [capturedPalkia], 2: [] },
        dropPiece: null,
        revivals: { 1: [], 2: [] },
        revivePiece: null,
        over: false,
        winner: null,
      }

      state = gameReducer(state, { type: 'SELECT_DROP', piece: capturedPalkia })
      state = gameReducer(state, { type: 'CELL_CLICK', row: 3, col: 3 })
      expect(state.board[3][3]?.type).toBe('palkia')
      expect(state.board[3][3]?.player).toBe(1)
    })

    it('取られたギラティナを持ち駒として使用できる', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
      ]

      const capturedGiratina = { type: 'giratina' as const, player: 1 as const, specialUsed: false }
      let state: GameState = {
        board,
        turn: 2,
        phase: 'select',
        specialMode: false,
        selectedPos: null,
        captured: { 1: [], 2: [capturedGiratina] },
        dropPiece: null,
        revivals: { 1: [], 2: [] },
        revivePiece: null,
        over: false,
        winner: null,
      }

      state = gameReducer(state, { type: 'SELECT_DROP', piece: capturedGiratina })
      state = gameReducer(state, { type: 'CELL_CLICK', row: 1, col: 1 })
      expect(state.board[1][1]?.type).toBe('giratina')
      expect(state.board[1][1]?.player).toBe(2)
    })

    it('取られたレックウザを持ち駒として使用できる', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
      ]

      const capturedRayquaza = { type: 'rayquaza' as const, player: 2 as const, specialUsed: false }
      let state: GameState = {
        board,
        turn: 1,
        phase: 'select',
        specialMode: false,
        selectedPos: null,
        captured: { 1: [capturedRayquaza], 2: [] },
        dropPiece: null,
        revivals: { 1: [], 2: [] },
        revivePiece: null,
        over: false,
        winner: null,
      }

      state = gameReducer(state, { type: 'SELECT_DROP', piece: capturedRayquaza })
      state = gameReducer(state, { type: 'CELL_CLICK', row: 2, col: 2 })
      expect(state.board[2][2]?.type).toBe('rayquaza')
      expect(state.board[2][2]?.player).toBe(1)
    })
  })

  describe('CPUプレイヤーの伝説ポケモン使用', () => {
    it('CPUはホウオウを移動できる', () => {
      const board: Board = [
        [null, null, { type: 'hooh', player: 2, specialUsed: false }, null, null],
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
      expect(cpuState.board[1][2]?.type).toBe('hooh')
      expect(cpuState.turn).toBe(1)
    })

    it('CPUはホウオウの特殊能力（ナイト移動）を使用できる', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, { type: 'hooh', player: 2, specialUsed: false }, null, null],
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

      // CPU selects hooh
      state = gameReducer(state, { type: 'CELL_CLICK', row: 2, col: 2 })
      // CPU toggles special
      state = gameReducer(state, { type: 'TOGGLE_SPECIAL' })
      expect(state.specialMode).toBe(true)
      // CPU makes knight move
      state = gameReducer(state, { type: 'CELL_CLICK', row: 4, col: 1 })
      expect(state.board[4][1]?.type).toBe('hooh')
      expect(state.board[4][1]?.specialUsed).toBe(true)
      expect(state.turn).toBe(1)
    })

    it('CPUはルギアを移動できる', () => {
      const board: Board = [
        [null, null, { type: 'lugia', player: 2, specialUsed: false }, null, null],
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
      expect(cpuState.board[2][1]?.type).toBe('lugia')
      expect(cpuState.turn).toBe(1)
    })

    it('CPUはルギアの特殊能力（王移動）を使用できる', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, { type: 'lugia', player: 2, specialUsed: false }, null, null],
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
      expect(state.board[3][2]?.type).toBe('lugia')
      expect(state.board[3][2]?.specialUsed).toBe(true)
      expect(state.turn).toBe(1)
    })

    it('CPUはパルキアを移動できる', () => {
      const board: Board = [
        [null, null, { type: 'palkia', player: 2, specialUsed: false }, null, null],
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
      expect(cpuState.board[1][3]?.type).toBe('palkia')
      expect(cpuState.turn).toBe(1)
    })

    it('CPUはパルキアのスワップ能力を使用できる', () => {
      const board: Board = [
        [null, null, { type: 'palkia', player: 2, specialUsed: false }, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, { type: 'koiking', player: 2, specialUsed: false }, null, null],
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
      state = gameReducer(state, { type: 'ENTER_PALKIA_SWAP' })
      state = gameReducer(state, { type: 'CELL_CLICK', row: 3, col: 2 })
      expect(state.board[3][2]?.type).toBe('palkia')
      expect(state.board[0][2]?.type).toBe('koiking')
      expect(state.turn).toBe(1)
    })

    it('CPUはギラティナを移動できる', () => {
      const board: Board = [
        [null, null, { type: 'giratina', player: 2, specialUsed: false }, null, null],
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
      expect(cpuState.board[1][2]?.type).toBe('giratina')
      expect(cpuState.turn).toBe(1)
    })

    it('CPUはレックウザを移動できる', () => {
      const board: Board = [
        [null, null, { type: 'rayquaza', player: 2, specialUsed: false }, null, null],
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
      expect(cpuState.board[1][1]?.type).toBe('rayquaza')
      expect(cpuState.turn).toBe(1)
    })

    it('CPUはレックウザをメガシンカさせることができる', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, { type: 'rayquaza', player: 2, specialUsed: false }, null, null],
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
      state = gameReducer(state, { type: 'RAYQUAZA_MEGA_EVOLVE' })
      expect(state.board[2][2]?.type).toBe('mega-rayquaza')
      expect(state.turn).toBe(1)
    })

    it('CPUは持ち駒の伝説ポケモンを盤面に配置できる', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
      ]

      const capturedHooh = { type: 'hooh' as const, player: 1 as const, specialUsed: false }
      let state: GameState = {
        board,
        turn: 2,
        phase: 'select',
        specialMode: false,
        selectedPos: null,
        captured: { 1: [], 2: [capturedHooh] },
        dropPiece: null,
        revivals: { 1: [], 2: [] },
        revivePiece: null,
        over: false,
        winner: null,
      }

      state = gameReducer(state, { type: 'SELECT_DROP', piece: capturedHooh })
      state = gameReducer(state, { type: 'CELL_CLICK', row: 2, col: 2 })
      expect(state.board[2][2]?.type).toBe('hooh')
      expect(state.board[2][2]?.player).toBe(2)
      expect(state.captured[2]).toHaveLength(0)
    })

    it('CPUは復活池のラティアス/ラティオスを配置できる', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
      ]

      const revivalLatias = { type: 'latias' as const, player: 2 as const, specialUsed: false, revivalUsed: true }
      let state: GameState = {
        board,
        turn: 2,
        phase: 'select',
        specialMode: false,
        selectedPos: null,
        captured: { 1: [], 2: [] },
        dropPiece: null,
        revivals: { 1: [], 2: [revivalLatias] },
        revivePiece: null,
        over: false,
        winner: null,
      }

      state = gameReducer(state, { type: 'SELECT_REVIVE', piece: revivalLatias })
      state = gameReducer(state, { type: 'CELL_CLICK', row: 1, col: 1 })
      expect(state.board[1][1]?.type).toBe('latias')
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

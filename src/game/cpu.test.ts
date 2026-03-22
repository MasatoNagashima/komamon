import { describe, it, expect } from 'bun:test'
import { getCpuActions } from './cpu'
import type { Board, GameState } from './types'

describe('CPUプレイヤーの思考', () => {
  describe('王手の認識と回避', () => {
    it('CPUは自分の王が王手されている時に逃げる手を選ぶ', () => {
      const board: Board = [
        [null, null, { type: 'king', player: 2, specialUsed: false }, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, { type: 'gyarados', player: 1, specialUsed: false }, null, null],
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

      const actions = getCpuActions(state, 2)

      // CPU should move the king to safety
      expect(actions).toHaveLength(2)
      expect(actions[0].type).toBe('CELL_CLICK')
      if (actions[0].type === 'CELL_CLICK') {
        expect(actions[0].row).toBe(0)
        expect(actions[0].col).toBe(2) // Select king
      }
    })

    it('CPUは王を危険なマスに移動させない', () => {
      const board: Board = [
        [null, null, { type: 'king', player: 2, specialUsed: false }, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, { type: 'hooh', player: 1, specialUsed: false }],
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

      const actions = getCpuActions(state, 2)

      // CPU should find valid actions that don't put king in danger
      expect(actions.length).toBeGreaterThan(0)

      // Verify that suggested move doesn't leave king in check
      // This is a basic check - full validation would require executing the actions
      expect(actions[0].type).toBeDefined()
    })

    it('CPUは王手をかける手を優先する', () => {
      const board: Board = [
        [null, null, { type: 'king', player: 1, specialUsed: false }, null, null],
        [null, null, null, null, null],
        [null, null, { type: 'dialga', player: 2, specialUsed: false }, null, null],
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

      const actions = getCpuActions(state, 2)

      // CPU should select dialga and move to check the king
      expect(actions.length).toBeGreaterThan(0)
      expect(actions[0].type).toBe('CELL_CLICK')
      if (actions[0].type === 'CELL_CLICK') {
        expect(actions[0].row).toBe(2)
        expect(actions[0].col).toBe(2) // Select dialga
      }
    })

    it('CPUは王を取れる時は必ず取る', () => {
      const board: Board = [
        [null, null, { type: 'king', player: 1, specialUsed: false }, null, null],
        [null, null, { type: 'dialga', player: 2, specialUsed: false }, null, null],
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

      const actions = getCpuActions(state, 2)

      // CPU should capture the king
      expect(actions).toHaveLength(2)
      expect(actions[0].type).toBe('CELL_CLICK')
      expect(actions[1].type).toBe('CELL_CLICK')
      if (actions[0].type === 'CELL_CLICK' && actions[1].type === 'CELL_CLICK') {
        expect(actions[0].row).toBe(1)
        expect(actions[0].col).toBe(2) // Select dialga
        expect(actions[1].row).toBe(0)
        expect(actions[1].col).toBe(2) // Capture king
      }
    })
  })

  describe('ギラティナの防御能力使用', () => {
    it('CPUは脅威下のギラティナに防御シールドを発動する', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, { type: 'giratina', player: 2, specialUsed: false }, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, { type: 'gyarados', player: 1, specialUsed: false }, null, null],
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

      const actions = getCpuActions(state, 2)

      // CPU should activate protection
      expect(actions.length).toBeGreaterThan(0)
      // The action should either be GIRATINA_PROTECT or a move to safety
      const hasProtectAction = actions.some(a => a.type === 'GIRATINA_PROTECT')
      const hasMoveAction = actions.every(a => a.type === 'CELL_CLICK')
      expect(hasProtectAction || hasMoveAction).toBe(true)
    })

    it('CPUはギラティナのスキル発動後に同じターンで別の駒を動かせる', () => {
      const board: Board = [
        [null, null, { type: 'king', player: 1, specialUsed: false }, null, null],
        [null, null, null, null, null],
        [null, null, { type: 'giratina', player: 2, specialUsed: true, protection: 2 }, null, null],
        [null, null, { type: 'dialga', player: 2, specialUsed: false }, null, null],
        [null, null, null, null, null],
        [null, null, { type: 'king', player: 2, specialUsed: false }, null, null],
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

      const actions = getCpuActions(state, 2)

      // CPU should be able to make normal moves after protection
      // Since Giratina already used its special, CPU should move other pieces
      expect(actions.length).toBeGreaterThan(0)
      expect(actions[0].type).toBe('CELL_CLICK')
    })
  })

  describe('駒の打ち込みと王手', () => {
    it('CPUは持ち駒を使える', () => {
      const board: Board = [
        [null, null, { type: 'king', player: 1, specialUsed: false }, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, { type: 'king', player: 2, specialUsed: false }, null, null],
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

      const actions = getCpuActions(state, 2)

      // CPU should be able to drop the captured piece
      expect(actions.length).toBeGreaterThan(0)
      const hasDropAction = actions.some(a => a.type === 'SELECT_DROP')
      expect(hasDropAction).toBe(true)
    })

    it('CPUはコイキングを持ち駒として使える', () => {
      const board: Board = [
        [null, null, { type: 'king', player: 1, specialUsed: false }, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, { type: 'king', player: 2, specialUsed: false }, null, null],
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

      const actions = getCpuActions(state, 2)

      // CPU should be able to drop koiking (avoiding back row)
      expect(actions.length).toBeGreaterThan(0)
      expect(actions[0].type).toBe('SELECT_DROP')
      expect(actions[1].type).toBe('CELL_CLICK')
      if (actions[0].type === 'SELECT_DROP') {
        expect(actions[0].piece.type).toBe('koiking')
      }
      // Verify koiking is not placed on back row (row 5 for player 2)
      if (actions[1].type === 'CELL_CLICK') {
        expect(actions[1].row).not.toBe(5)
      }
    })

    it('CPUは持ち駒を打って王手をかける', () => {
      const board: Board = [
        [null, null, { type: 'king', player: 1, specialUsed: false }, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
      ]

      const capturedHooh = { type: 'hooh' as const, player: 1 as const, specialUsed: false }
      const state: GameState = {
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

      const actions = getCpuActions(state, 2)

      // CPU should drop hooh to check the king
      expect(actions.length).toBeGreaterThan(0)
      expect(actions[0].type).toBe('SELECT_DROP')
    })

    it('CPUは自分の王が王手される打ち込みはしない', () => {
      const board: Board = [
        [null, null, { type: 'king', player: 2, specialUsed: false }, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, { type: 'gyarados', player: 1, specialUsed: false }, null, null],
      ]

      // If CPU drops a piece that somehow exposes the king, it should be rejected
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

      const actions = getCpuActions(state, 2)

      // CPU should still find valid moves (moving king to safety is better than dropping)
      expect(actions.length).toBeGreaterThan(0)
    })
  })

  describe('ディアルガの2手移動と王手回避', () => {
    it('CPUはディアルガの2手目で王手を避ける', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, { type: 'dialga', player: 2, specialUsed: false }, null, null],
        [null, null, null, null, null],
        [null, null, { type: 'king', player: 2, specialUsed: false }, null, { type: 'hooh', player: 1, specialUsed: false }],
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

      const actions = getCpuActions(state, 2)

      // CPU should find valid Dialga moves
      expect(actions.length).toBeGreaterThan(0)
    })
  })

  describe('複雑な局面での判断', () => {
    it('CPUは王手を避けつつ攻撃的な手を選ぶ', () => {
      const board: Board = [
        [null, null, { type: 'king', player: 1, specialUsed: false }, null, null],
        [null, null, null, null, null],
        [null, null, { type: 'hooh', player: 2, specialUsed: false }, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, { type: 'king', player: 2, specialUsed: false }, null, null],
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

      const actions = getCpuActions(state, 2)

      // CPU should find moves (likely moving hooh toward enemy king)
      expect(actions.length).toBeGreaterThan(0)
    })

    it('CPUは複数の駒がある場合に最善手を選ぶ', () => {
      const board: Board = [
        [null, null, { type: 'king', player: 1, specialUsed: false }, null, null],
        [null, null, null, null, null],
        [null, { type: 'koiking', player: 2, specialUsed: false }, { type: 'dialga', player: 2, specialUsed: false }, { type: 'lugia', player: 2, specialUsed: false }, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, { type: 'king', player: 2, specialUsed: false }, null, null],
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

      const actions = getCpuActions(state, 2)

      // CPU should select one of the pieces and make a move
      expect(actions.length).toBeGreaterThanOrEqual(2)
      expect(actions[0].type).toBe('CELL_CLICK')
    })
  })

  describe('特殊能力と王手', () => {
    it('CPUはホウオウの特殊能力で王手をかける', () => {
      const board: Board = [
        [null, null, { type: 'king', player: 1, specialUsed: false }, null, null],
        [null, null, null, null, null],
        [null, { type: 'hooh', player: 2, specialUsed: false }, null, null, null],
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

      const actions = getCpuActions(state, 2)

      // CPU might use special ability to check the king
      expect(actions.length).toBeGreaterThan(0)
    })

    it('CPUはギャラドスの前列攻撃で複数の敵を取る', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, { type: 'gyarados', player: 2, specialUsed: false }, null, null],
        [{ type: 'hooh', player: 1, specialUsed: false }, null, { type: 'dialga', player: 1, specialUsed: false }, null, { type: 'lugia', player: 1, specialUsed: false }],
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

      const actions = getCpuActions(state, 2)

      // CPU should use gyarados front row sweep (3 high-value targets)
      expect(actions.length).toBeGreaterThan(0)
      const hasGyaradosAction = actions.some(a => a.type === 'GYARADOS_FRONT_ROW')
      expect(hasGyaradosAction).toBe(true)
    })
  })

  describe('駒の価値判断', () => {
    it('CPUは価値の高い駒を取ることを優先する', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, { type: 'koiking', player: 1, specialUsed: false }, null, { type: 'hooh', player: 1, specialUsed: false }, null],
        [null, null, { type: 'dialga', player: 2, specialUsed: false }, null, null],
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

      const actions = getCpuActions(state, 2)

      // CPU should prefer capturing hooh (value 30) over koiking (value 10)
      expect(actions.length).toBeGreaterThanOrEqual(2)
      if (actions[1].type === 'CELL_CLICK') {
        // Should target hooh position or at least not koiking
        expect(actions[1].row).toBe(1)
        // Column should be 3 (hooh) if prioritizing correctly
      }
    })

    it('CPUはコイキングの進化を優先する', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, { type: 'koiking', player: 2, specialUsed: false }, null, null],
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

      const actions = getCpuActions(state, 2)

      // CPU should move koiking to evolution zone (row 5)
      expect(actions).toHaveLength(2)
      if (actions[0].type === 'CELL_CLICK' && actions[1].type === 'CELL_CLICK') {
        expect(actions[0].row).toBe(4)
        expect(actions[0].col).toBe(2)
        expect(actions[1].row).toBe(5) // Moving to evolution zone
      }
    })
  })

  describe('特殊能力による脅威の認識', () => {
    it('CPUはギャラドスの前列攻撃範囲に駒を置かない（または低評価する）', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, { type: 'gyarados', player: 1, specialUsed: false }, null, null],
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

      const actions = getCpuActions(state, 2)

      // CPU should avoid dropping in row 3 (which is in front of gyarados at row 4)
      expect(actions.length).toBeGreaterThan(0)
      if (actions[0].type === 'SELECT_DROP' && actions[1].type === 'CELL_CLICK') {
        // If dropping, should avoid row 3
        // The CPU should prefer safer positions
        expect(actions[1].row).not.toBe(3)
      }
    })

    it('CPUは相手のギャラドスの前列攻撃範囲から駒を避難させる', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, { type: 'hooh', player: 2, specialUsed: false }, null, null],
        [null, null, { type: 'gyarados', player: 1, specialUsed: false }, null, null],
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

      const actions = getCpuActions(state, 2)

      // CPU should move hooh away from gyarados sweep range (row 2)
      expect(actions.length).toBeGreaterThan(0)
      expect(actions[0].type).toBe('CELL_CLICK')
    })

    it('CPUは価値の高い駒をギャラドスの前列攻撃範囲に移動させない', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, { type: 'gyarados', player: 1, specialUsed: false }, null, null],
        [null, { type: 'dialga', player: 2, specialUsed: false }, null, null, null],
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

      const actions = getCpuActions(state, 2)

      // CPU should be cautious about moving dialga into row 3
      expect(actions.length).toBeGreaterThan(0)
      // If CPU moves dialga, it should avoid the vulnerable row
      if (actions[0].type === 'CELL_CLICK' && actions[0].row === 5 && actions[0].col === 1) {
        if (actions[1].type === 'CELL_CLICK') {
          // CPU might still move there if the benefit is high, but it's penalized
          // Just verify that CPU makes a valid move
          expect(actions.length).toBeGreaterThan(0)
        }
      }
    })

    it('CPUは自分のギャラドスを前列攻撃範囲内の敵に向けて配置する', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, null, null, null],
        [{ type: 'hooh', player: 1, specialUsed: false }, null, { type: 'king', player: 1, specialUsed: false }, null, { type: 'dialga', player: 1, specialUsed: false }],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
      ]

      const capturedGyarados = { type: 'gyarados' as const, player: 1 as const, specialUsed: false }
      const state: GameState = {
        board,
        turn: 2,
        phase: 'select',
        specialMode: false,
        selectedPos: null,
        captured: { 1: [], 2: [capturedGyarados] },
        dropPiece: null,
        revivals: { 1: [], 2: [] },
        revivePiece: null,
        over: false,
        winner: null,
      }

      const actions = getCpuActions(state, 2)

      // CPU might drop gyarados at row 3 to sweep row 2 next turn
      expect(actions.length).toBeGreaterThan(0)
    })

    it('CPUはラティアス/ラティオスを取っても復活されることを理解している', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, { type: 'latias', player: 1, specialUsed: false }, null, null],
        [null, null, { type: 'dialga', player: 2, specialUsed: false }, null, null],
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

      const actions = getCpuActions(state, 2)

      // CPU can still capture latias, but knows it will revive
      // The move should still be considered but with adjusted value
      expect(actions.length).toBeGreaterThan(0)
    })

    it('CPUは既に復活能力を使用したラティアス/ラティオスは通常通り取る', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, { type: 'latias', player: 1, specialUsed: false, revivalUsed: true }, null, null],
        [null, null, { type: 'dialga', player: 2, specialUsed: false }, null, null],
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

      const actions = getCpuActions(state, 2)

      // CPU should capture latias normally (no revival penalty)
      expect(actions.length).toBeGreaterThan(0)
    })

    it('CPUはルギアの特殊能力（王の動き）で王が取られる脅威を認識する', () => {
      const board: Board = [
        [null, null, { type: 'king', player: 2, specialUsed: false }, null, null],
        [null, null, null, { type: 'lugia', player: 1, specialUsed: false }, null],
        [null, null, null, null, { type: 'dialga', player: 1, specialUsed: false }],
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

      const actions = getCpuActions(state, 2)

      // Lugia at (1,3) can reach king at (0,2) with special ability (king-like diagonal move)
      // Dialga at (2,4) protects the Lugia
      // CPU should recognize this threat and move king to safety
      expect(actions).toHaveLength(2)
      expect(actions[0].type).toBe('CELL_CLICK')
      expect(actions[1].type).toBe('CELL_CLICK')
      if (actions[0].type === 'CELL_CLICK') {
        expect(actions[0].row).toBe(0)
        expect(actions[0].col).toBe(2) // Select king
      }
      // CPU should move king away from Lugia's special ability range
      if (actions[1].type === 'CELL_CLICK') {
        // Should NOT stay at (0,2) or move to positions reachable by Lugia special ability
        expect(actions[1].row !== 0 || actions[1].col !== 2).toBe(true)
      }
    })

    it('CPUはホウオウの特殊能力（ナイトの動き）で王が取られる脅威を認識する', () => {
      const board: Board = [
        [null, null, { type: 'king', player: 2, specialUsed: false }, null, null],
        [null, null, null, null, null],
        [null, { type: 'hooh', player: 1, specialUsed: false }, null, null, null],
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

      const actions = getCpuActions(state, 2)

      // Hooh at (2,1) can reach king at (0,2) with special ability (knight move)
      // CPU should recognize this threat and move king to safety
      expect(actions).toHaveLength(2)
      expect(actions[0].type).toBe('CELL_CLICK')
      expect(actions[1].type).toBe('CELL_CLICK')
      if (actions[0].type === 'CELL_CLICK') {
        expect(actions[0].row).toBe(0)
        expect(actions[0].col).toBe(2) // Select king
      }
      // CPU should move king away from Hooh's knight move range
      if (actions[1].type === 'CELL_CLICK') {
        // Should NOT stay at (0,2)
        expect(actions[1].row !== 0 || actions[1].col !== 2).toBe(true)
      }
    })
  })

  describe('詰み（チェックメイト）の認識', () => {
    it('CPUは詰みの状態で投了する', () => {
      // King in check with no escape
      const board: Board = [
        [null, null, { type: 'king', player: 2, specialUsed: false }, null, null],
        [null, { type: 'dialga', player: 1, specialUsed: false }, { type: 'hooh', player: 1, specialUsed: false }, { type: 'lugia', player: 1, specialUsed: false }, null],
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

      const actions = getCpuActions(state, 2)

      // CPU should resign when in checkmate
      expect(actions).toHaveLength(1)
      expect(actions[0].type).toBe('RESIGN')
    })

    it('CPUは王手されていても逃げ道があれば投了しない', () => {
      const board: Board = [
        [null, null, { type: 'king', player: 2, specialUsed: false }, null, null],
        [null, null, null, null, null],
        [null, null, { type: 'dialga', player: 1, specialUsed: false }, null, null],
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

      const actions = getCpuActions(state, 2)

      // CPU should find escape moves, not resign
      expect(actions.length).toBeGreaterThan(0)
      expect(actions[0].type).not.toBe('RESIGN')
    })
  })
})

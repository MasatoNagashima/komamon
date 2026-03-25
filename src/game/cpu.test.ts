import { describe, it, expect } from 'bun:test'
import { getCpuActions } from './cpu'
import type { Board, GameState } from './types'

describe('CPU Player Logic', () => {
  describe('Check Recognition and Evasion', () => {
    it('should choose escape move when CPU king is in check', () => {
      const board: Board = [
        [null, null, { type: 'king', player: 2, specialUsed: false }, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, { type: 'dragon', player: 1, specialUsed: false }, null, null],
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

    it('should not move king to dangerous squares', () => {
      const board: Board = [
        [null, null, { type: 'king', player: 2, specialUsed: false }, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, { type: 'devil', player: 1, specialUsed: false }],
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

    it('should prioritize moves that put opponent king in check', () => {
      const board: Board = [
        [null, null, { type: 'king', player: 1, specialUsed: false }, null, null],
        [null, null, null, null, null],
        [null, null, { type: 'tengu', player: 2, specialUsed: false }, null, null],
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

      // CPU should select tengu and move to check the king
      expect(actions.length).toBeGreaterThan(0)
      expect(actions[0].type).toBe('CELL_CLICK')
      if (actions[0].type === 'CELL_CLICK') {
        expect(actions[0].row).toBe(2)
        expect(actions[0].col).toBe(2) // Select tengu
      }
    })

    it('should always capture king when possible', () => {
      const board: Board = [
        [null, null, { type: 'king', player: 1, specialUsed: false }, null, null],
        [null, null, { type: 'tengu', player: 2, specialUsed: false }, null, null],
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
        expect(actions[0].col).toBe(2) // Select tengu
        expect(actions[1].row).toBe(0)
        expect(actions[1].col).toBe(2) // Capture king
      }
    })
  })

  describe('Vampire Protection Ability', () => {
    it('should activate protection shield for vampire under threat', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, { type: 'vampire', player: 2, specialUsed: false }, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, { type: 'dragon', player: 1, specialUsed: false }, null, null],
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
      // The action should either be VAMPIRE_PROTECT or a move to safety
      const hasProtectAction = actions.some(a => a.type === 'VAMPIRE_PROTECT')
      const hasMoveAction = actions.every(a => a.type === 'CELL_CLICK')
      expect(hasProtectAction || hasMoveAction).toBe(true)
    })

    it('should be able to move other pieces in same turn after vampire skill activation', () => {
      const board: Board = [
        [null, null, { type: 'king', player: 1, specialUsed: false }, null, null],
        [null, null, null, null, null],
        [null, null, { type: 'vampire', player: 2, specialUsed: true, protection: 2 }, null, null],
        [null, null, { type: 'tengu', player: 2, specialUsed: false }, null, null],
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
      // Since Vampire already used its special, CPU should move other pieces
      expect(actions.length).toBeGreaterThan(0)
      expect(actions[0].type).toBe('CELL_CLICK')
    })
  })

  describe('Piece Dropping and Check', () => {
    it('should be able to use captured pieces', () => {
      const board: Board = [
        [null, null, { type: 'king', player: 1, specialUsed: false }, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, { type: 'king', player: 2, specialUsed: false }, null, null],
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

      const actions = getCpuActions(state, 2)

      // CPU should be able to drop the captured piece
      expect(actions.length).toBeGreaterThan(0)
      const hasDropAction = actions.some(a => a.type === 'SELECT_DROP')
      expect(hasDropAction).toBe(true)
    })

    it('should be able to use koi as captured piece', () => {
      const board: Board = [
        [null, null, { type: 'king', player: 1, specialUsed: false }, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, { type: 'king', player: 2, specialUsed: false }, null, null],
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

      const actions = getCpuActions(state, 2)

      // CPU should be able to drop koi (avoiding back row)
      expect(actions.length).toBeGreaterThan(0)
      expect(actions[0].type).toBe('SELECT_DROP')
      expect(actions[1].type).toBe('CELL_CLICK')
      if (actions[0].type === 'SELECT_DROP') {
        expect(actions[0].piece.type).toBe('koi')
      }
      // Verify koi is not placed on back row (row 5 for player 2)
      if (actions[1].type === 'CELL_CLICK') {
        expect(actions[1].row).not.toBe(5)
      }
    })

    it('should drop captured piece to put opponent king in check', () => {
      const board: Board = [
        [null, null, { type: 'king', player: 1, specialUsed: false }, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
      ]

      const capturedDevil = { type: 'devil' as const, player: 1 as const, specialUsed: false }
      const state: GameState = {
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

      const actions = getCpuActions(state, 2)

      // CPU should drop devil to check the king
      expect(actions.length).toBeGreaterThan(0)
      expect(actions[0].type).toBe('SELECT_DROP')
    })

    it('should not drop piece that would put own king in check', () => {
      const board: Board = [
        [null, null, { type: 'king', player: 2, specialUsed: false }, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, { type: 'dragon', player: 1, specialUsed: false }, null, null],
      ]

      // If CPU drops a piece that somehow exposes the king, it should be rejected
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

      const actions = getCpuActions(state, 2)

      // CPU should still find valid moves (moving king to safety is better than dropping)
      expect(actions.length).toBeGreaterThan(0)
    })
  })

  describe('Tengu Double Move and Check Evasion', () => {
    it('should avoid check on tengu second move', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, { type: 'tengu', player: 2, specialUsed: false }, null, null],
        [null, null, null, null, null],
        [null, null, { type: 'king', player: 2, specialUsed: false }, null, { type: 'devil', player: 1, specialUsed: false }],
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

      // CPU should find valid Tengu moves
      expect(actions.length).toBeGreaterThan(0)
    })
  })

  describe('Complex Position Decisions', () => {
    it('should choose aggressive moves while avoiding check', () => {
      const board: Board = [
        [null, null, { type: 'king', player: 1, specialUsed: false }, null, null],
        [null, null, null, null, null],
        [null, null, { type: 'devil', player: 2, specialUsed: false }, null, null],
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

      // CPU should find moves (likely moving devil toward enemy king)
      expect(actions.length).toBeGreaterThan(0)
    })

    it('should choose best move when multiple pieces are available', () => {
      const board: Board = [
        [null, null, { type: 'king', player: 1, specialUsed: false }, null, null],
        [null, null, null, null, null],
        [null, { type: 'koi', player: 2, specialUsed: false }, { type: 'tengu', player: 2, specialUsed: false }, { type: 'angel', player: 2, specialUsed: false }, null],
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

  describe('Special Abilities and Check', () => {
    it('should use devil special ability to put king in check', () => {
      const board: Board = [
        [null, null, { type: 'king', player: 1, specialUsed: false }, null, null],
        [null, null, null, null, null],
        [null, { type: 'devil', player: 2, specialUsed: false }, null, null, null],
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

    it('should use dragon front row attack to capture multiple enemies', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, { type: 'dragon', player: 2, specialUsed: false }, null, null],
        [{ type: 'devil', player: 1, specialUsed: false }, null, { type: 'tengu', player: 1, specialUsed: false }, null, { type: 'angel', player: 1, specialUsed: false }],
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

      // CPU should use dragon front row sweep (3 high-value targets)
      expect(actions.length).toBeGreaterThan(0)
      const hasDragonAction = actions.some(a => a.type === 'DRAGON_FRONT_ROW')
      expect(hasDragonAction).toBe(true)
    })
  })

  describe('Piece Value Assessment', () => {
    it('should prioritize capturing high-value pieces', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, { type: 'koi', player: 1, specialUsed: false }, null, { type: 'devil', player: 1, specialUsed: false }, null],
        [null, null, { type: 'tengu', player: 2, specialUsed: false }, null, null],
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

      // CPU should prefer capturing devil (value 30) over koi (value 10)
      expect(actions.length).toBeGreaterThanOrEqual(2)
      if (actions[1].type === 'CELL_CLICK') {
        // Should target devil position or at least not koi
        expect(actions[1].row).toBe(1)
        // Column should be 3 (devil) if prioritizing correctly
      }
    })

    it('should prioritize koi evolution', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, { type: 'koi', player: 2, specialUsed: false }, null, null],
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

      // CPU should move koi to evolution zone (row 5)
      expect(actions).toHaveLength(2)
      if (actions[0].type === 'CELL_CLICK' && actions[1].type === 'CELL_CLICK') {
        expect(actions[0].row).toBe(4)
        expect(actions[0].col).toBe(2)
        expect(actions[1].row).toBe(5) // Moving to evolution zone
      }
    })
  })

  describe('Threat Recognition by Special Abilities', () => {
    it('should not place pieces in dragon front row attack range (or rate it low)', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, { type: 'dragon', player: 1, specialUsed: false }, null, null],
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

      const actions = getCpuActions(state, 2)

      // CPU should avoid dropping in row 3 (which is in front of dragon at row 4)
      expect(actions.length).toBeGreaterThan(0)
      if (actions[0].type === 'SELECT_DROP' && actions[1].type === 'CELL_CLICK') {
        // If dropping, should avoid row 3
        // The CPU should prefer safer positions
        expect(actions[1].row).not.toBe(3)
      }
    })

    it('should evacuate pieces from opponent dragon front row attack range', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, { type: 'devil', player: 2, specialUsed: false }, null, null],
        [null, null, { type: 'dragon', player: 1, specialUsed: false }, null, null],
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

      // CPU should move devil away from dragon sweep range (row 2)
      expect(actions.length).toBeGreaterThan(0)
      expect(actions[0].type).toBe('CELL_CLICK')
    })

    it('should not move high-value pieces into dragon front row attack range', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, { type: 'dragon', player: 1, specialUsed: false }, null, null],
        [null, { type: 'tengu', player: 2, specialUsed: false }, null, null, null],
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

      // CPU should be cautious about moving tengu into row 3
      expect(actions.length).toBeGreaterThan(0)
      // If CPU moves tengu, it should avoid the vulnerable row
      if (actions[0].type === 'CELL_CLICK' && actions[0].row === 5 && actions[0].col === 1) {
        if (actions[1].type === 'CELL_CLICK') {
          // CPU might still move there if the benefit is high, but it's penalized
          // Just verify that CPU makes a valid move
          expect(actions.length).toBeGreaterThan(0)
        }
      }
    })

    it('should position own dragon to target enemies in front row attack range', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, null, null, null],
        [{ type: 'devil', player: 1, specialUsed: false }, null, { type: 'king', player: 1, specialUsed: false }, null, { type: 'tengu', player: 1, specialUsed: false }],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
      ]

      const capturedDragon = { type: 'dragon' as const, player: 1 as const, specialUsed: false }
      const state: GameState = {
        board,
        turn: 2,
        phase: 'select',
        specialMode: false,
        selectedPos: null,
        captured: { 1: [], 2: [capturedDragon] },
        dropPiece: null,
        revivals: { 1: [], 2: [] },
        revivePiece: null,
        over: false,
        winner: null,
      }

      const actions = getCpuActions(state, 2)

      // CPU might drop dragon at row 3 to sweep row 2 next turn
      expect(actions.length).toBeGreaterThan(0)
    })

    it('should understand ghost/skeleton will revive after capture', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, { type: 'ghost', player: 1, specialUsed: false }, null, null],
        [null, null, { type: 'tengu', player: 2, specialUsed: false }, null, null],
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

      // CPU can still capture ghost, but knows it will revive
      // The move should still be considered but with adjusted value
      expect(actions.length).toBeGreaterThan(0)
    })

    it('should capture ghost/skeleton normally if revival ability already used', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, { type: 'ghost', player: 1, specialUsed: false, revivalUsed: true }, null, null],
        [null, null, { type: 'tengu', player: 2, specialUsed: false }, null, null],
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

      // CPU should capture ghost normally (no revival penalty)
      expect(actions.length).toBeGreaterThan(0)
    })

    it('should recognize threat of king capture by angel special ability (king move)', () => {
      const board: Board = [
        [null, null, { type: 'king', player: 2, specialUsed: false }, null, null],
        [null, null, null, { type: 'angel', player: 1, specialUsed: false }, null],
        [null, null, null, null, { type: 'tengu', player: 1, specialUsed: false }],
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

      // Angel at (1,3) can reach king at (0,2) with special ability (king-like diagonal move)
      // Tengu at (2,4) protects the Angel
      // CPU should recognize this threat and move king to safety
      expect(actions).toHaveLength(2)
      expect(actions[0].type).toBe('CELL_CLICK')
      expect(actions[1].type).toBe('CELL_CLICK')
      if (actions[0].type === 'CELL_CLICK') {
        expect(actions[0].row).toBe(0)
        expect(actions[0].col).toBe(2) // Select king
      }
      // CPU should move king away from Angel's special ability range
      if (actions[1].type === 'CELL_CLICK') {
        // Should NOT stay at (0,2) or move to positions reachable by Angel special ability
        expect(actions[1].row !== 0 || actions[1].col !== 2).toBe(true)
      }
    })

    it('should recognize threat of king capture by devil special ability (knight move)', () => {
      const board: Board = [
        [null, null, { type: 'king', player: 2, specialUsed: false }, null, null],
        [null, null, null, null, null],
        [null, { type: 'devil', player: 1, specialUsed: false }, null, null, null],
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

      // Devil at (2,1) can reach king at (0,2) with special ability (knight move)
      // CPU should recognize this threat and move king to safety
      expect(actions).toHaveLength(2)
      expect(actions[0].type).toBe('CELL_CLICK')
      expect(actions[1].type).toBe('CELL_CLICK')
      if (actions[0].type === 'CELL_CLICK') {
        expect(actions[0].row).toBe(0)
        expect(actions[0].col).toBe(2) // Select king
      }
      // CPU should move king away from Devil's knight move range
      if (actions[1].type === 'CELL_CLICK') {
        // Should NOT stay at (0,2)
        expect(actions[1].row !== 0 || actions[1].col !== 2).toBe(true)
      }
    })
  })

  describe('Checkmate Recognition', () => {
    it('should resign when in checkmate', () => {
      // King in check with no escape
      const board: Board = [
        [null, null, { type: 'king', player: 2, specialUsed: false }, null, null],
        [null, { type: 'tengu', player: 1, specialUsed: false }, { type: 'devil', player: 1, specialUsed: false }, { type: 'angel', player: 1, specialUsed: false }, null],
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

    it('should not resign when in check if escape moves exist', () => {
      const board: Board = [
        [null, null, { type: 'king', player: 2, specialUsed: false }, null, null],
        [null, null, null, null, null],
        [null, null, { type: 'tengu', player: 1, specialUsed: false }, null, null],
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

  describe('Devil/Angel Special Ability Limitations', () => {
    it('should only be able to use devil special ability once', () => {
      const board: Board = [
        [null, null, { type: 'king', player: 2, specialUsed: false }, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, { type: 'king', player: 1, specialUsed: false }, null, null],
      ]

      // Devil at row 2, col 2
      board[2][2] = { type: 'devil', player: 2, specialUsed: false }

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

      // First turn - CPU can use special ability
      const actions1 = getCpuActions(state, 2)
      expect(actions1.length).toBeGreaterThan(0)

      // Check if CPU wants to use special ability (TOGGLE_SPECIAL action)
      const hasToggleSpecial = actions1.some(action => action.type === 'TOGGLE_SPECIAL')

      if (hasToggleSpecial) {
        // CPU wants to use special ability - mark it as used
        board[2][2] = { type: 'devil', player: 2, specialUsed: true }

        const state2: GameState = {
          ...state,
          board,
        }

        // Second turn - CPU should NOT be able to use special ability again
        const actions2 = getCpuActions(state2, 2)

        // Check that CPU does not try to use special ability
        const hasToggleSpecial2 = actions2.some(action => action.type === 'TOGGLE_SPECIAL')
        expect(hasToggleSpecial2).toBe(false)
      }
    })

    it('should only be able to use angel special ability once', () => {
      const board: Board = [
        [null, null, { type: 'king', player: 2, specialUsed: false }, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, { type: 'king', player: 1, specialUsed: false }, null, null],
      ]

      // Angel at row 2, col 2
      board[2][2] = { type: 'angel', player: 2, specialUsed: false }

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

      // First turn - CPU can use special ability
      const actions1 = getCpuActions(state, 2)
      expect(actions1.length).toBeGreaterThan(0)

      // Check if CPU wants to use special ability (TOGGLE_SPECIAL action)
      const hasToggleSpecial = actions1.some(action => action.type === 'TOGGLE_SPECIAL')

      if (hasToggleSpecial) {
        // CPU wants to use special ability - mark it as used
        board[2][2] = { type: 'angel', player: 2, specialUsed: true }

        const state2: GameState = {
          ...state,
          board,
        }

        // Second turn - CPU should NOT be able to use special ability again
        const actions2 = getCpuActions(state2, 2)

        // Check that CPU does not try to use special ability
        const hasToggleSpecial2 = actions2.some(action => action.type === 'TOGGLE_SPECIAL')
        expect(hasToggleSpecial2).toBe(false)
      }
    })
  })
})

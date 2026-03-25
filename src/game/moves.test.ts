import { describe, it, expect } from 'bun:test'
import { inBounds, isFriend, isEnemy, isProtected, kingMoves, getValidMoves } from './moves'
import type { Board } from './types'

describe('Move Utility Functions', () => {
  describe('inBounds', () => {
    it('should return true for valid positions', () => {
      expect(inBounds(0, 0)).toBe(true)
      expect(inBounds(2, 2)).toBe(true)
      expect(inBounds(5, 4)).toBe(true) // Board is 6x5
    })

    it('should return false for out of bounds positions', () => {
      expect(inBounds(-1, 0)).toBe(false)
      expect(inBounds(0, -1)).toBe(false)
      expect(inBounds(6, 0)).toBe(false) // Row 6 is out of bounds (0-5)
      expect(inBounds(0, 5)).toBe(false) // Col 5 is out of bounds (0-4)
    })
  })

  describe('isFriend', () => {
    const board: Board = [
      [{ type: 'king', player: 1, specialUsed: false }, null, null, null, null],
      [null, null, null, null, null],
      [null, null, null, null, null],
      [null, null, null, null, null],
      [null, null, null, null, null],
      [null, null, null, null, { type: 'king', player: 2, specialUsed: false }],
    ]

    it('should return true when piece belongs to player', () => {
      expect(isFriend(board, 0, 0, 1)).toBe(true)
      expect(isFriend(board, 5, 4, 2)).toBe(true)
    })

    it('should return false when piece belongs to opponent', () => {
      expect(isFriend(board, 0, 0, 2)).toBe(false)
      expect(isFriend(board, 5, 4, 1)).toBe(false)
    })

    it('should return false for empty cells', () => {
      expect(isFriend(board, 1, 1, 1)).toBe(false)
    })
  })

  describe('isEnemy', () => {
    const board: Board = [
      [{ type: 'king', player: 1, specialUsed: false }, null, null, null, null],
      [null, null, null, null, null],
      [null, null, null, null, null],
      [null, null, null, null, null],
      [null, null, null, null, null],
      [null, null, null, null, { type: 'king', player: 2, specialUsed: false }],
    ]

    it('should return true when piece belongs to opponent', () => {
      expect(isEnemy(board, 0, 0, 2)).toBe(true)
      expect(isEnemy(board, 5, 4, 1)).toBe(true)
    })

    it('should return false when piece belongs to player', () => {
      expect(isEnemy(board, 0, 0, 1)).toBe(false)
    })

    it('should return false for empty cells', () => {
      expect(isEnemy(board, 1, 1, 1)).toBe(false)
    })
  })

  describe('isProtected', () => {
    it('should return true for protected pieces', () => {
      const board: Board = [
        [{ type: 'king', player: 1, specialUsed: false, protection: 1 }, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
      ]
      expect(isProtected(board, 0, 0)).toBe(true)
    })

    it('should return false for unprotected pieces', () => {
      const board: Board = [
        [{ type: 'king', player: 1, specialUsed: false }, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
      ]
      expect(isProtected(board, 0, 0)).toBe(false)
    })

    it('should return false for empty cells', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
      ]
      expect(isProtected(board, 0, 0)).toBe(false)
    })
  })

  describe('kingMoves', () => {
    it('should allow king in center of empty board to move in all 8 directions', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, { type: 'king', player: 1, specialUsed: false }, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
      ]
      const moves = kingMoves(board, 2, 2, 1)
      expect(moves).toHaveLength(8)
    })

    it('should not allow moving to friendly pieces', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, { type: 'dragon', player: 1, specialUsed: false }, null, null, null],
        [null, null, { type: 'king', player: 1, specialUsed: false }, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
      ]
      const moves = kingMoves(board, 2, 2, 1)
      const hasMove = moves.some(m => m.row === 1 && m.col === 1)
      expect(hasMove).toBe(false)
    })

    it('should allow capturing enemy pieces', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, { type: 'dragon', player: 2, specialUsed: false }, null, null, null],
        [null, null, { type: 'king', player: 1, specialUsed: false }, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
      ]
      const moves = kingMoves(board, 2, 2, 1)
      const captureMove = moves.find(m => m.row === 1 && m.col === 1)
      expect(captureMove).toBeDefined()
      expect(captureMove?.capture).toBe(true)
    })

    it('should not allow moving to protected pieces', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, { type: 'dragon', player: 2, specialUsed: false, protection: 1 }, null, null, null],
        [null, null, { type: 'king', player: 1, specialUsed: false }, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
      ]
      const moves = kingMoves(board, 2, 2, 1)
      const hasMove = moves.some(m => m.row === 1 && m.col === 1)
      expect(hasMove).toBe(false)
    })
  })

  describe('Tengu Movement', () => {
    it('should allow tengu in center of empty board to move in all 8 directions', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, { type: 'tengu', player: 1, specialUsed: false }, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
      ]
      const moves = getValidMoves(board, { row: 2, col: 2 })
      expect(moves).toHaveLength(8)
    })

    it('should not allow tengu to move to friendly pieces', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, { type: 'koi', player: 1, specialUsed: false }, null, null, null],
        [null, null, { type: 'tengu', player: 1, specialUsed: false }, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
      ]
      const moves = getValidMoves(board, { row: 2, col: 2 })
      const hasMove = moves.some(m => m.row === 1 && m.col === 1)
      expect(hasMove).toBe(false)
    })

    it('should allow tengu to capture enemy pieces', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, { type: 'koi', player: 2, specialUsed: false }, null, null, null],
        [null, null, { type: 'tengu', player: 1, specialUsed: false }, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
      ]
      const moves = getValidMoves(board, { row: 2, col: 2 })
      const captureMove = moves.find(m => m.row === 1 && m.col === 1)
      expect(captureMove).toBeDefined()
      expect(captureMove?.capture).toBe(true)
    })

    it('should not allow tengu to move to protected pieces', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, { type: 'koi', player: 2, specialUsed: false, protection: 1 }, null, null, null],
        [null, null, { type: 'tengu', player: 1, specialUsed: false }, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
      ]
      const moves = getValidMoves(board, { row: 2, col: 2 })
      const hasMove = moves.some(m => m.row === 1 && m.col === 1)
      expect(hasMove).toBe(false)
    })

    it('should not allow tengu to capture on second move (noCapture specified)', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, { type: 'koi', player: 2, specialUsed: false }, null, null, null],
        [null, null, { type: 'tengu', player: 1, specialUsed: false }, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
      ]
      // First move options allow capture
      const normalMoves = getValidMoves(board, { row: 2, col: 2 })
      const normalCaptureMove = normalMoves.find(m => m.row === 1 && m.col === 1)
      expect(normalCaptureMove?.capture).toBe(true)

      // Second move options (noCapture=true) should exclude the enemy
      const secondMoves = getValidMoves(board, { row: 2, col: 2 }, { noCapture: true })
      const hasMove = secondMoves.some(m => m.row === 1 && m.col === 1)
      expect(hasMove).toBe(false)
    })

    it('should allow tengu second move only to empty cells', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, { type: 'tengu', player: 1, specialUsed: false }, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
      ]
      const secondMoves = getValidMoves(board, { row: 2, col: 2 }, { noCapture: true })
      // All 8 directions should be available (no enemies to block)
      expect(secondMoves).toHaveLength(8)
      // All moves should be non-capturing
      secondMoves.forEach(move => {
        expect(move.capture).toBe(false)
      })
    })

    it('should have fewer valid moves when tengu is at board edge', () => {
      const board: Board = [
        [null, null, null, null, { type: 'tengu', player: 1, specialUsed: false }],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
      ]
      const moves = getValidMoves(board, { row: 0, col: 4 })
      // Corner position: only 3 moves (left, down, down-left)
      expect(moves).toHaveLength(3)
    })
  })

  describe('Koi Movement', () => {
    it('should allow player 1 koi to move only 1 square forward (upward)', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [{ type: 'koi', player: 1, specialUsed: false }, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
      ]
      const moves = getValidMoves(board, { row: 3, col: 0 })
      expect(moves).toHaveLength(1)
      expect(moves[0].row).toBe(2)
      expect(moves[0].col).toBe(0)
    })

    it('should allow player 2 koi to move only 1 square forward (downward)', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, null, null, null],
        [{ type: 'koi', player: 2, specialUsed: false }, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
      ]
      const moves = getValidMoves(board, { row: 2, col: 0 })
      expect(moves).toHaveLength(1)
      expect(moves[0].row).toBe(3)
      expect(moves[0].col).toBe(0)
    })

    it('should not allow koi to move when friendly piece is ahead', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, null, null, null],
        [{ type: 'king', player: 1, specialUsed: false }, null, null, null, null],
        [{ type: 'koi', player: 1, specialUsed: false }, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
      ]
      const moves = getValidMoves(board, { row: 3, col: 0 })
      expect(moves).toHaveLength(0)
    })

    it('should allow koi to capture enemy ahead', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, null, null, null],
        [{ type: 'devil', player: 2, specialUsed: false }, null, null, null, null],
        [{ type: 'koi', player: 1, specialUsed: false }, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
      ]
      const moves = getValidMoves(board, { row: 3, col: 0 })
      expect(moves).toHaveLength(1)
      expect(moves[0].capture).toBe(true)
    })

    it('should not allow koi to move to protected enemy', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, null, null, null],
        [{ type: 'devil', player: 2, specialUsed: false, protection: 2 }, null, null, null, null],
        [{ type: 'koi', player: 1, specialUsed: false }, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
      ]
      const moves = getValidMoves(board, { row: 3, col: 0 })
      expect(moves).toHaveLength(0)
    })

    it('should not allow koi to move when it reaches board edge', () => {
      const board: Board = [
        [{ type: 'koi', player: 1, specialUsed: false }, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [{ type: 'koi', player: 2, specialUsed: false }, null, null, null, null],
      ]
      // Player 1's koi at top edge (row 0)
      const p1Moves = getValidMoves(board, { row: 0, col: 0 })
      expect(p1Moves).toHaveLength(0)

      // Player 2's koi at bottom edge (row 5)
      const p2Moves = getValidMoves(board, { row: 5, col: 0 })
      expect(p2Moves).toHaveLength(0)
    })
  })

  describe('Dragon Movement', () => {
    it('should allow dragon to move in 6 directions like gold general (player 1)', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, { type: 'dragon', player: 1, specialUsed: false }, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
      ]
      const moves = getValidMoves(board, { row: 2, col: 2 })
      // Gold general: 3 forward, 2 side, 1 back = 6 moves
      expect(moves).toHaveLength(6)
    })

    it('should not allow dragon to move to friendly pieces', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, { type: 'king', player: 1, specialUsed: false }, null, null, null],
        [null, null, { type: 'dragon', player: 1, specialUsed: false }, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
      ]
      const moves = getValidMoves(board, { row: 2, col: 2 })
      const hasMove = moves.some(m => m.row === 1 && m.col === 1)
      expect(hasMove).toBe(false)
    })

    it('should allow dragon to capture enemy pieces', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, { type: 'devil', player: 2, specialUsed: false }, null, null, null],
        [null, null, { type: 'dragon', player: 1, specialUsed: false }, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
      ]
      const moves = getValidMoves(board, { row: 2, col: 2 })
      const captureMove = moves.find(m => m.row === 1 && m.col === 1)
      expect(captureMove).toBeDefined()
      expect(captureMove?.capture).toBe(true)
    })

    it('should not allow dragon to move to protected pieces', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, { type: 'devil', player: 2, specialUsed: false, protection: 1 }, null, null, null],
        [null, null, { type: 'dragon', player: 1, specialUsed: false }, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
      ]
      const moves = getValidMoves(board, { row: 2, col: 2 })
      const hasMove = moves.some(m => m.row === 1 && m.col === 1)
      expect(hasMove).toBe(false)
    })

    it('should not allow player 1 dragon to move diagonally backward', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, { type: 'dragon', player: 1, specialUsed: false }, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
      ]
      const moves = getValidMoves(board, { row: 2, col: 2 })
      // Back-left and back-right should not be available
      const hasBackLeft = moves.some(m => m.row === 3 && m.col === 1)
      const hasBackRight = moves.some(m => m.row === 3 && m.col === 3)
      expect(hasBackLeft).toBe(false)
      expect(hasBackRight).toBe(false)
    })

    it('should not allow player 2 dragon to move diagonally backward', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, { type: 'dragon', player: 2, specialUsed: false }, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
      ]
      const moves = getValidMoves(board, { row: 2, col: 2 })
      // Back-left and back-right should not be available (for P2, back is up)
      const hasBackLeft = moves.some(m => m.row === 1 && m.col === 1)
      const hasBackRight = moves.some(m => m.row === 1 && m.col === 3)
      expect(hasBackLeft).toBe(false)
      expect(hasBackRight).toBe(false)
    })
  })

  describe('King Movement', () => {
    it('should allow king to move 1 square in all 8 directions', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, { type: 'king', player: 1, specialUsed: false }, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
      ]
      const moves = getValidMoves(board, { row: 2, col: 2 })
      expect(moves).toHaveLength(8)

      // Verify all 8 directions
      const expectedPositions = [
        { row: 1, col: 1 }, { row: 1, col: 2 }, { row: 1, col: 3 },
        { row: 2, col: 1 },                     { row: 2, col: 3 },
        { row: 3, col: 1 }, { row: 3, col: 2 }, { row: 3, col: 3 },
      ]
      expectedPositions.forEach(pos => {
        const hasMove = moves.some(m => m.row === pos.row && m.col === pos.col)
        expect(hasMove).toBe(true)
      })
    })

    it('should not allow king to move to friendly pieces', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, { type: 'koi', player: 1, specialUsed: false }, { type: 'devil', player: 1, specialUsed: false }, null, null],
        [null, null, { type: 'king', player: 1, specialUsed: false }, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
      ]
      const moves = getValidMoves(board, { row: 2, col: 2 })
      // Should not be able to move to friendly pieces
      const hasMoveToKoi = moves.some(m => m.row === 1 && m.col === 1)
      const hasMoveToDevil = moves.some(m => m.row === 1 && m.col === 2)
      expect(hasMoveToKoi).toBe(false)
      expect(hasMoveToDevil).toBe(false)
      // Other moves should still be available
      expect(moves.length).toBeGreaterThan(0)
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
      const moves = getValidMoves(board, { row: 2, col: 2 })
      const captureMove = moves.find(m => m.row === 1 && m.col === 1)
      expect(captureMove).toBeDefined()
      expect(captureMove?.capture).toBe(true)
    })

    it('should not allow king to move to protected enemy', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, { type: 'koi', player: 2, specialUsed: false, protection: 2 }, null, null, null],
        [null, null, { type: 'king', player: 1, specialUsed: false }, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
      ]
      const moves = getValidMoves(board, { row: 2, col: 2 })
      const hasMove = moves.some(m => m.row === 1 && m.col === 1)
      expect(hasMove).toBe(false)
    })

    it('should have fewer valid moves when king is at board edge', () => {
      const board: Board = [
        [{ type: 'king', player: 1, specialUsed: false }, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
      ]
      const moves = getValidMoves(board, { row: 0, col: 0 })
      // Corner: only 3 moves (right, down, down-right)
      expect(moves).toHaveLength(3)
    })

    it('should have same movement pattern for both player 1 and player 2 kings', () => {
      const boardP1: Board = [
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, { type: 'king', player: 1, specialUsed: false }, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
      ]
      const boardP2: Board = [
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, { type: 'king', player: 2, specialUsed: false }, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
      ]
      const movesP1 = getValidMoves(boardP1, { row: 2, col: 2 })
      const movesP2 = getValidMoves(boardP2, { row: 2, col: 2 })
      expect(movesP1).toHaveLength(8)
      expect(movesP2).toHaveLength(8)
    })
  })

  describe('Devil Movement', () => {
    it('should allow devil to move in 8 directions like king normally', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, { type: 'devil', player: 1, specialUsed: false }, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
      ]
      const moves = getValidMoves(board, { row: 2, col: 2 })
      expect(moves).toHaveLength(8)
    })

    it('should allow devil to move like knight when using special ability', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, { type: 'devil', player: 1, specialUsed: false }, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
      ]
      const normalMoves = getValidMoves(board, { row: 2, col: 2 })
      const specialMoves = getValidMoves(board, { row: 2, col: 2 }, { useSpecial: true })

      // Special moves should be knight moves (8 L-shaped moves)
      expect(specialMoves).toHaveLength(8)
      // Should be different from normal moves
      expect(specialMoves).not.toEqual(normalMoves)

      // Check for L-shaped move patterns
      const hasKnightMove = specialMoves.some(m => m.row === 0 && m.col === 1) // 2 up, 1 left
      expect(hasKnightMove).toBe(true)
    })

    it('should not allow devil knight move if special ability already used', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, { type: 'devil', player: 1, specialUsed: true }, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
      ]
      const normalMoves = getValidMoves(board, { row: 2, col: 2 })
      const specialMoves = getValidMoves(board, { row: 2, col: 2 }, { useSpecial: true })

      // Both should return king moves when special is already used
      expect(normalMoves).toHaveLength(8)
      expect(specialMoves).toEqual(normalMoves)
    })
  })

  describe('Angel Movement', () => {
    it('should allow angel to move like knight normally', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, { type: 'angel', player: 1, specialUsed: false }, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
      ]
      const moves = getValidMoves(board, { row: 2, col: 2 })
      expect(moves).toHaveLength(8)

      // Check for L-shaped move pattern
      const hasKnightMove = moves.some(m => m.row === 0 && m.col === 1) // 2 up, 1 left
      expect(hasKnightMove).toBe(true)
    })

    it('should allow angel to move like king when using special ability', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, { type: 'angel', player: 1, specialUsed: false }, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
      ]
      const normalMoves = getValidMoves(board, { row: 2, col: 2 })
      const specialMoves = getValidMoves(board, { row: 2, col: 2 }, { useSpecial: true })

      // Special moves should be king moves (8 adjacent squares)
      expect(specialMoves).toHaveLength(8)
      // Should be different from normal knight moves
      expect(specialMoves).not.toEqual(normalMoves)

      // Check for adjacent move
      const hasAdjacentMove = specialMoves.some(m => m.row === 1 && m.col === 2) // 1 up
      expect(hasAdjacentMove).toBe(true)
    })

    it('should not allow angel king move if special ability already used', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, { type: 'angel', player: 1, specialUsed: true }, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
      ]
      const normalMoves = getValidMoves(board, { row: 2, col: 2 })
      const specialMoves = getValidMoves(board, { row: 2, col: 2 }, { useSpecial: true })

      // Both should return knight moves when special is already used
      expect(normalMoves).toHaveLength(8)
      expect(specialMoves).toEqual(normalMoves)
    })
  })

  describe('Witch Movement', () => {
    it('should allow witch to move in 8 directions like king', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, { type: 'witch', player: 1, specialUsed: false }, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
      ]
      const moves = getValidMoves(board, { row: 2, col: 2 })
      expect(moves).toHaveLength(8)
    })

    it('should not allow witch to move to friendly pieces', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, { type: 'koi', player: 1, specialUsed: false }, null, null, null],
        [null, null, { type: 'witch', player: 1, specialUsed: false }, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
      ]
      const moves = getValidMoves(board, { row: 2, col: 2 })
      const hasMove = moves.some(m => m.row === 1 && m.col === 1)
      expect(hasMove).toBe(false)
    })

    it('should allow witch to capture enemy pieces', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, { type: 'dragon', player: 2, specialUsed: false }, null, null, null],
        [null, null, { type: 'witch', player: 1, specialUsed: false }, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
      ]
      const moves = getValidMoves(board, { row: 2, col: 2 })
      const captureMove = moves.find(m => m.row === 1 && m.col === 1)
      expect(captureMove).toBeDefined()
      expect(captureMove?.capture).toBe(true)
    })
  })

  describe('Vampire Movement', () => {
    it('should allow vampire to move in 8 directions like king', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, { type: 'vampire', player: 1, specialUsed: false }, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
      ]
      const moves = getValidMoves(board, { row: 2, col: 2 })
      expect(moves).toHaveLength(8)
    })

    it('should not allow vampire to move to friendly pieces', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, { type: 'tengu', player: 1, specialUsed: false }, null, null, null],
        [null, null, { type: 'vampire', player: 1, specialUsed: false }, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
      ]
      const moves = getValidMoves(board, { row: 2, col: 2 })
      const hasMove = moves.some(m => m.row === 1 && m.col === 1)
      expect(hasMove).toBe(false)
    })

    it('should allow vampire to capture enemy pieces', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, { type: 'devil', player: 2, specialUsed: false }, null, null, null],
        [null, null, { type: 'vampire', player: 1, specialUsed: false }, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
      ]
      const moves = getValidMoves(board, { row: 2, col: 2 })
      const captureMove = moves.find(m => m.row === 1 && m.col === 1)
      expect(captureMove).toBeDefined()
      expect(captureMove?.capture).toBe(true)
    })
  })

  describe('Ghost Movement', () => {
    it('should allow ghost to move like knight', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, { type: 'ghost', player: 1, specialUsed: false }, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
      ]
      const moves = getValidMoves(board, { row: 2, col: 2 })
      expect(moves).toHaveLength(8)

      // Check for L-shaped move pattern
      const hasKnightMove = moves.some(m => m.row === 0 && m.col === 1) // 2 up, 1 left
      expect(hasKnightMove).toBe(true)
    })

    it('should not allow ghost to move to friendly pieces', () => {
      const board: Board = [
        [null, { type: 'king', player: 1, specialUsed: false }, null, null, null],
        [null, null, null, null, null],
        [null, null, { type: 'ghost', player: 1, specialUsed: false }, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
      ]
      const moves = getValidMoves(board, { row: 2, col: 2 })
      const hasMove = moves.some(m => m.row === 0 && m.col === 1)
      expect(hasMove).toBe(false)
    })

    it('should allow ghost to capture enemy pieces', () => {
      const board: Board = [
        [null, { type: 'koi', player: 2, specialUsed: false }, null, null, null],
        [null, null, null, null, null],
        [null, null, { type: 'ghost', player: 1, specialUsed: false }, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
      ]
      const moves = getValidMoves(board, { row: 2, col: 2 })
      const captureMove = moves.find(m => m.row === 0 && m.col === 1)
      expect(captureMove).toBeDefined()
      expect(captureMove?.capture).toBe(true)
    })
  })

  describe('Skeleton Movement', () => {
    it('should allow skeleton to move in 8 directions like king', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, { type: 'skeleton', player: 1, specialUsed: false }, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
      ]
      const moves = getValidMoves(board, { row: 2, col: 2 })
      expect(moves).toHaveLength(8)
    })

    it('should not allow skeleton to move to friendly pieces', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, { type: 'witch', player: 1, specialUsed: false }, null, null, null],
        [null, null, { type: 'skeleton', player: 1, specialUsed: false }, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
      ]
      const moves = getValidMoves(board, { row: 2, col: 2 })
      const hasMove = moves.some(m => m.row === 1 && m.col === 1)
      expect(hasMove).toBe(false)
    })

    it('should allow skeleton to capture enemy pieces', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, { type: 'tengu', player: 2, specialUsed: false }, null, null, null],
        [null, null, { type: 'skeleton', player: 1, specialUsed: false }, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
      ]
      const moves = getValidMoves(board, { row: 2, col: 2 })
      const captureMove = moves.find(m => m.row === 1 && m.col === 1)
      expect(captureMove).toBeDefined()
      expect(captureMove?.capture).toBe(true)
    })
  })

  describe('Elf Movement', () => {
    it('should allow elf to move in 8 directions like king normally', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, { type: 'elf', player: 1, specialUsed: false }, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
      ]
      const moves = getValidMoves(board, { row: 2, col: 2 })
      expect(moves).toHaveLength(8)
    })

    it('should not allow elf to move to friendly pieces', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, { type: 'vampire', player: 1, specialUsed: false }, null, null, null],
        [null, null, { type: 'elf', player: 1, specialUsed: false }, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
      ]
      const moves = getValidMoves(board, { row: 2, col: 2 })
      const hasMove = moves.some(m => m.row === 1 && m.col === 1)
      expect(hasMove).toBe(false)
    })

    it('should allow high-elf to move like queen (multiple squares in straight lines)', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, { type: 'high-elf', player: 1, specialUsed: false }, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
      ]
      const moves = getValidMoves(board, { row: 2, col: 2 })

      // Should be able to move multiple squares in each direction
      expect(moves.length).toBeGreaterThan(8)

      // Check for multi-square moves
      const hasLongMove = moves.some(m => m.row === 0 && m.col === 2) // 2 squares up
      expect(hasLongMove).toBe(true)
    })

    it('should block high-elf path by friendly pieces', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, { type: 'koi', player: 1, specialUsed: false }, null, null],
        [null, null, { type: 'high-elf', player: 1, specialUsed: false }, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
      ]
      const moves = getValidMoves(board, { row: 2, col: 2 })

      // Cannot move past friendly koi at (1,2)
      const hasMoveToRow0 = moves.some(m => m.row === 0 && m.col === 2)
      const hasMoveToKoi = moves.some(m => m.row === 1 && m.col === 2)
      expect(hasMoveToRow0).toBe(false)
      expect(hasMoveToKoi).toBe(false)
    })

    it('should block high-elf path by enemy pieces (but can capture)', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, { type: 'koi', player: 2, specialUsed: false }, null, null],
        [null, null, { type: 'high-elf', player: 1, specialUsed: false }, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
      ]
      const moves = getValidMoves(board, { row: 2, col: 2 })

      // Can capture enemy at (1,2) but cannot move past it
      const hasCaptureMove = moves.some(m => m.row === 1 && m.col === 2 && m.capture)
      const hasMovePastEnemy = moves.some(m => m.row === 0 && m.col === 2)
      expect(hasCaptureMove).toBe(true)
      expect(hasMovePastEnemy).toBe(false)
    })
  })
})

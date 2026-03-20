import { describe, it, expect } from 'bun:test'
import { inBounds, isFriend, isEnemy, isProtected, kingMoves } from './moves'
import type { Board } from './types'

describe('moves utility functions', () => {
  describe('inBounds', () => {
    it('returns true for valid positions', () => {
      expect(inBounds(0, 0)).toBe(true)
      expect(inBounds(2, 2)).toBe(true)
      expect(inBounds(5, 4)).toBe(true) // Board is 6x5
    })

    it('returns false for out of bounds positions', () => {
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

    it('returns true when piece belongs to player', () => {
      expect(isFriend(board, 0, 0, 1)).toBe(true)
      expect(isFriend(board, 5, 4, 2)).toBe(true)
    })

    it('returns false when piece belongs to opponent', () => {
      expect(isFriend(board, 0, 0, 2)).toBe(false)
      expect(isFriend(board, 5, 4, 1)).toBe(false)
    })

    it('returns false for empty cells', () => {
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

    it('returns true when piece belongs to opponent', () => {
      expect(isEnemy(board, 0, 0, 2)).toBe(true)
      expect(isEnemy(board, 5, 4, 1)).toBe(true)
    })

    it('returns false when piece belongs to player', () => {
      expect(isEnemy(board, 0, 0, 1)).toBe(false)
    })

    it('returns false for empty cells', () => {
      expect(isEnemy(board, 1, 1, 1)).toBe(false)
    })
  })

  describe('isProtected', () => {
    it('returns true for protected pieces', () => {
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

    it('returns false for unprotected pieces', () => {
      const board: Board = [
        [{ type: 'king', player: 1, specialUsed: false }, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
      ]
      expect(isProtected(board, 0, 0)).toBe(false)
    })

    it('returns false for empty cells', () => {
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
    it('returns all 8 directions for king in empty board center', () => {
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

    it('does not move to friendly pieces', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, { type: 'gyarados', player: 1, specialUsed: false }, null, null, null],
        [null, null, { type: 'king', player: 1, specialUsed: false }, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
      ]
      const moves = kingMoves(board, 2, 2, 1)
      const hasMove = moves.some(m => m.row === 1 && m.col === 1)
      expect(hasMove).toBe(false)
    })

    it('can capture enemy pieces', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, { type: 'gyarados', player: 2, specialUsed: false }, null, null, null],
        [null, null, { type: 'king', player: 1, specialUsed: false }, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
      ]
      const moves = kingMoves(board, 2, 2, 1)
      const captureMove = moves.find(m => m.row === 1 && m.col === 1)
      expect(captureMove).toBeDefined()
      expect(captureMove?.capture).toBe(true)
    })

    it('does not move to protected pieces', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, { type: 'gyarados', player: 2, specialUsed: false, protection: 1 }, null, null, null],
        [null, null, { type: 'king', player: 1, specialUsed: false }, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
      ]
      const moves = kingMoves(board, 2, 2, 1)
      const hasMove = moves.some(m => m.row === 1 && m.col === 1)
      expect(hasMove).toBe(false)
    })
  })
})

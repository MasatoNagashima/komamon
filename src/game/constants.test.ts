import { describe, it, expect } from 'bun:test'
import { ROWS, COLS, KING_DIRS, KNIGHT_MOVES, GOLD_DIRS_P1, GOLD_DIRS_P2, PIECE_INFO } from './constants'

describe('Game Constants', () => {
  describe('Board Dimensions', () => {
    it('has correct board size', () => {
      expect(ROWS).toBe(6)
      expect(COLS).toBe(5)
    })
  })

  describe('Movement Directions', () => {
    it('king has 8 directions', () => {
      expect(KING_DIRS).toHaveLength(8)
    })

    it('knight has 8 possible moves', () => {
      expect(KNIGHT_MOVES).toHaveLength(8)
    })

    it('gold general has 6 directions', () => {
      expect(GOLD_DIRS_P1).toHaveLength(6)
      expect(GOLD_DIRS_P2).toHaveLength(6)
    })

    it('gold generals have opposite forward directions', () => {
      // P1 moves up (negative row)
      const p1Forward = GOLD_DIRS_P1.filter(([dr]) => dr === -1)
      expect(p1Forward.length).toBeGreaterThan(0)

      // P2 moves down (positive row)
      const p2Forward = GOLD_DIRS_P2.filter(([dr]) => dr === 1)
      expect(p2Forward.length).toBeGreaterThan(0)
    })
  })

  describe('Piece Information', () => {
    it('has info for all piece types', () => {
      const requiredPieces = [
        'king',
        'hooh',
        'lugia',
        'dialga',
        'palkia',
        'giratina',
        'latias',
        'latios',
        'rayquaza',
        'mega-rayquaza',
        'koiking',
        'gyarados',
      ]

      requiredPieces.forEach(piece => {
        expect(PIECE_INFO[piece as keyof typeof PIECE_INFO]).toBeDefined()
        expect(PIECE_INFO[piece as keyof typeof PIECE_INFO].icon).toBeTruthy()
        expect(PIECE_INFO[piece as keyof typeof PIECE_INFO].name).toBeTruthy()
      })
    })

    it('king has different names for each player', () => {
      expect(PIECE_INFO.king.name).toBe('サトシ')
      expect(PIECE_INFO.king.nameP2).toBe('シゲル')
    })

    it('each piece has a unique icon', () => {
      const icons = Object.values(PIECE_INFO).map(info => info.icon)
      const uniqueIcons = new Set(icons)
      expect(uniqueIcons.size).toBe(icons.length)
    })
  })

  describe('Movement Patterns', () => {
    it('king directions include all 8 surrounding squares', () => {
      const expected = [
        [-1, -1], [-1, 0], [-1, 1],
        [0, -1], [0, 1],
        [1, -1], [1, 0], [1, 1],
      ]

      expected.forEach(dir => {
        const found = KING_DIRS.some(([dr, dc]) => dr === dir[0] && dc === dir[1])
        expect(found).toBe(true)
      })
    })

    it('knight moves are L-shaped (2+1 or 1+2)', () => {
      KNIGHT_MOVES.forEach(([dr, dc]) => {
        const absRow = Math.abs(dr)
        const absCol = Math.abs(dc)
        const isValidKnightMove = (absRow === 2 && absCol === 1) || (absRow === 1 && absCol === 2)
        expect(isValidKnightMove).toBe(true)
      })
    })
  })
})

import { describe, it, expect } from 'bun:test'
import { ROWS, COLS, KING_DIRS, KNIGHT_MOVES, GOLD_DIRS_P1, GOLD_DIRS_P2, PIECE_INFO } from './constants'

describe('Game Constants', () => {
  describe('Board Size', () => {
    it('should have correct board dimensions', () => {
      expect(ROWS).toBe(6)
      expect(COLS).toBe(5)
    })
  })

  describe('Movement Directions', () => {
    it('should allow king to move in 8 directions', () => {
      expect(KING_DIRS).toHaveLength(8)
    })

    it('should have 8 knight move options', () => {
      expect(KNIGHT_MOVES).toHaveLength(8)
    })

    it('should allow gold general to move in 6 directions', () => {
      expect(GOLD_DIRS_P1).toHaveLength(6)
      expect(GOLD_DIRS_P2).toHaveLength(6)
    })

    it('should have opposite forward directions for player 1 and player 2 gold generals', () => {
      // P1 moves up (negative row)
      const p1Forward = GOLD_DIRS_P1.filter(([dr]) => dr === -1)
      expect(p1Forward.length).toBeGreaterThan(0)

      // P2 moves down (positive row)
      const p2Forward = GOLD_DIRS_P2.filter(([dr]) => dr === 1)
      expect(p2Forward.length).toBeGreaterThan(0)
    })
  })

  describe('Piece Information', () => {
    it('should have information for all piece types', () => {
      const requiredPieces = [
        'king',
        'devil',
        'angel',
        'tengu',
        'witch',
        'vampire',
        'ghost',
        'skeleton',
        'elf',
        'high-elf',
        'koi',
        'dragon',
      ]

      requiredPieces.forEach(piece => {
        expect(PIECE_INFO[piece as keyof typeof PIECE_INFO]).toBeDefined()
        expect(PIECE_INFO[piece as keyof typeof PIECE_INFO].icon).toBeTruthy()
        expect(PIECE_INFO[piece as keyof typeof PIECE_INFO].name).toBeTruthy()
      })
    })

    it('should have king named as キング', () => {
      expect(PIECE_INFO.king.name).toBe('キング')
      expect(PIECE_INFO.king.nameP2).toBe('キング')
    })

    it('should have unique icons for each piece', () => {
      const icons = Object.values(PIECE_INFO).map(info => info.icon)
      const uniqueIcons = new Set(icons)
      expect(uniqueIcons.size).toBe(icons.length)
    })
  })

  describe('Movement Patterns', () => {
    it('should include all 8 surrounding squares in king directions', () => {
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

    it('should have L-shaped knight moves (2+1 or 1+2)', () => {
      KNIGHT_MOVES.forEach(([dr, dc]) => {
        const absRow = Math.abs(dr)
        const absCol = Math.abs(dc)
        const isValidKnightMove = (absRow === 2 && absCol === 1) || (absRow === 1 && absCol === 2)
        expect(isValidKnightMove).toBe(true)
      })
    })
  })
})

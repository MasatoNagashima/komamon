import { describe, it, expect } from 'bun:test'
import { ROWS, COLS, KING_DIRS, KNIGHT_MOVES, GOLD_DIRS_P1, GOLD_DIRS_P2, PIECE_INFO } from './constants'

describe('ゲーム定数', () => {
  describe('盤面サイズ', () => {
    it('正しい盤面サイズを持つ', () => {
      expect(ROWS).toBe(6)
      expect(COLS).toBe(5)
    })
  })

  describe('移動方向', () => {
    it('王は8方向に移動できる', () => {
      expect(KING_DIRS).toHaveLength(8)
    })

    it('ナイトは8つの移動候補を持つ', () => {
      expect(KNIGHT_MOVES).toHaveLength(8)
    })

    it('金将は6方向に移動できる', () => {
      expect(GOLD_DIRS_P1).toHaveLength(6)
      expect(GOLD_DIRS_P2).toHaveLength(6)
    })

    it('金将は先手と後手で前方向が逆になる', () => {
      // P1 moves up (negative row)
      const p1Forward = GOLD_DIRS_P1.filter(([dr]) => dr === -1)
      expect(p1Forward.length).toBeGreaterThan(0)

      // P2 moves down (positive row)
      const p2Forward = GOLD_DIRS_P2.filter(([dr]) => dr === 1)
      expect(p2Forward.length).toBeGreaterThan(0)
    })
  })

  describe('駒情報', () => {
    it('全ての駒タイプの情報を持つ', () => {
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

    it('王はプレイヤーごとに異なる名前を持つ', () => {
      expect(PIECE_INFO.king.name).toBe('サトシ')
      expect(PIECE_INFO.king.nameP2).toBe('シゲル')
    })

    it('各駒は一意なアイコンを持つ', () => {
      const icons = Object.values(PIECE_INFO).map(info => info.icon)
      const uniqueIcons = new Set(icons)
      expect(uniqueIcons.size).toBe(icons.length)
    })
  })

  describe('移動パターン', () => {
    it('王の移動方向には周囲8マスが全て含まれる', () => {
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

    it('ナイトの移動はL字型である（2+1または1+2）', () => {
      KNIGHT_MOVES.forEach(([dr, dc]) => {
        const absRow = Math.abs(dr)
        const absCol = Math.abs(dc)
        const isValidKnightMove = (absRow === 2 && absCol === 1) || (absRow === 1 && absCol === 2)
        expect(isValidKnightMove).toBe(true)
      })
    })
  })
})

import { describe, it, expect } from 'bun:test'
import { inBounds, isFriend, isEnemy, isProtected, kingMoves } from './moves'
import type { Board } from './types'

describe('移動ユーティリティ関数', () => {
  describe('inBounds', () => {
    it('有効な位置に対してtrueを返す', () => {
      expect(inBounds(0, 0)).toBe(true)
      expect(inBounds(2, 2)).toBe(true)
      expect(inBounds(5, 4)).toBe(true) // Board is 6x5
    })

    it('範囲外の位置に対してfalseを返す', () => {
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

    it('駒がプレイヤーのものである場合trueを返す', () => {
      expect(isFriend(board, 0, 0, 1)).toBe(true)
      expect(isFriend(board, 5, 4, 2)).toBe(true)
    })

    it('駒が相手プレイヤーのものである場合falseを返す', () => {
      expect(isFriend(board, 0, 0, 2)).toBe(false)
      expect(isFriend(board, 5, 4, 1)).toBe(false)
    })

    it('空のマスに対してfalseを返す', () => {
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

    it('駒が相手プレイヤーのものである場合trueを返す', () => {
      expect(isEnemy(board, 0, 0, 2)).toBe(true)
      expect(isEnemy(board, 5, 4, 1)).toBe(true)
    })

    it('駒が自分のものである場合falseを返す', () => {
      expect(isEnemy(board, 0, 0, 1)).toBe(false)
    })

    it('空のマスに対してfalseを返す', () => {
      expect(isEnemy(board, 1, 1, 1)).toBe(false)
    })
  })

  describe('isProtected', () => {
    it('保護されている駒に対してtrueを返す', () => {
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

    it('保護されていない駒に対してfalseを返す', () => {
      const board: Board = [
        [{ type: 'king', player: 1, specialUsed: false }, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
      ]
      expect(isProtected(board, 0, 0)).toBe(false)
    })

    it('空のマスに対してfalseを返す', () => {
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
    it('空の盤面中央にいる王は8方向全てに移動できる', () => {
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

    it('味方の駒には移動できない', () => {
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

    it('敵の駒を取ることができる', () => {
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

    it('保護されている駒には移動できない', () => {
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

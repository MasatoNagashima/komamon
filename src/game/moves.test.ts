import { describe, it, expect } from 'bun:test'
import { inBounds, isFriend, isEnemy, isProtected, kingMoves, getValidMoves } from './moves'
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

  describe('ディアルガの移動', () => {
    it('空の盤面中央にいるディアルガは8方向全てに移動できる', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, { type: 'dialga', player: 1, specialUsed: false }, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
      ]
      const moves = getValidMoves(board, { row: 2, col: 2 })
      expect(moves).toHaveLength(8)
    })

    it('ディアルガは味方の駒には移動できない', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, { type: 'koiking', player: 1, specialUsed: false }, null, null, null],
        [null, null, { type: 'dialga', player: 1, specialUsed: false }, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
      ]
      const moves = getValidMoves(board, { row: 2, col: 2 })
      const hasMove = moves.some(m => m.row === 1 && m.col === 1)
      expect(hasMove).toBe(false)
    })

    it('ディアルガは敵の駒を取ることができる', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, { type: 'koiking', player: 2, specialUsed: false }, null, null, null],
        [null, null, { type: 'dialga', player: 1, specialUsed: false }, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
      ]
      const moves = getValidMoves(board, { row: 2, col: 2 })
      const captureMove = moves.find(m => m.row === 1 && m.col === 1)
      expect(captureMove).toBeDefined()
      expect(captureMove?.capture).toBe(true)
    })

    it('ディアルガは保護されている駒には移動できない', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, { type: 'koiking', player: 2, specialUsed: false, protection: 1 }, null, null, null],
        [null, null, { type: 'dialga', player: 1, specialUsed: false }, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
      ]
      const moves = getValidMoves(board, { row: 2, col: 2 })
      const hasMove = moves.some(m => m.row === 1 && m.col === 1)
      expect(hasMove).toBe(false)
    })

    it('ディアルガの2手目（noCapture指定）では取れる駒があっても取れない', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, { type: 'koiking', player: 2, specialUsed: false }, null, null, null],
        [null, null, { type: 'dialga', player: 1, specialUsed: false }, null, null],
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

    it('ディアルガの2手目は空のマスにのみ移動できる', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, { type: 'dialga', player: 1, specialUsed: false }, null, null],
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

    it('ディアルガは盤面端では移動可能マスが少なくなる', () => {
      const board: Board = [
        [null, null, null, null, { type: 'dialga', player: 1, specialUsed: false }],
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

  describe('コイキングの移動', () => {
    it('プレイヤー1のコイキングは前方（上方向）1マスのみ移動できる', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [{ type: 'koiking', player: 1, specialUsed: false }, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
      ]
      const moves = getValidMoves(board, { row: 3, col: 0 })
      expect(moves).toHaveLength(1)
      expect(moves[0].row).toBe(2)
      expect(moves[0].col).toBe(0)
    })

    it('プレイヤー2のコイキングは前方（下方向）1マスのみ移動できる', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, null, null, null],
        [{ type: 'koiking', player: 2, specialUsed: false }, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
      ]
      const moves = getValidMoves(board, { row: 2, col: 0 })
      expect(moves).toHaveLength(1)
      expect(moves[0].row).toBe(3)
      expect(moves[0].col).toBe(0)
    })

    it('コイキングは前方に味方の駒がある場合は移動できない', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, null, null, null],
        [{ type: 'king', player: 1, specialUsed: false }, null, null, null, null],
        [{ type: 'koiking', player: 1, specialUsed: false }, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
      ]
      const moves = getValidMoves(board, { row: 3, col: 0 })
      expect(moves).toHaveLength(0)
    })

    it('コイキングは前方の敵を取ることができる', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, null, null, null],
        [{ type: 'hooh', player: 2, specialUsed: false }, null, null, null, null],
        [{ type: 'koiking', player: 1, specialUsed: false }, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
      ]
      const moves = getValidMoves(board, { row: 3, col: 0 })
      expect(moves).toHaveLength(1)
      expect(moves[0].capture).toBe(true)
    })

    it('コイキングは保護されている敵には移動できない', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, null, null, null],
        [{ type: 'hooh', player: 2, specialUsed: false, protection: 2 }, null, null, null, null],
        [{ type: 'koiking', player: 1, specialUsed: false }, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
      ]
      const moves = getValidMoves(board, { row: 3, col: 0 })
      expect(moves).toHaveLength(0)
    })

    it('コイキングは盤面端に到達すると移動できない', () => {
      const board: Board = [
        [{ type: 'koiking', player: 1, specialUsed: false }, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [{ type: 'koiking', player: 2, specialUsed: false }, null, null, null, null],
      ]
      // Player 1's koiking at top edge (row 0)
      const p1Moves = getValidMoves(board, { row: 0, col: 0 })
      expect(p1Moves).toHaveLength(0)

      // Player 2's koiking at bottom edge (row 5)
      const p2Moves = getValidMoves(board, { row: 5, col: 0 })
      expect(p2Moves).toHaveLength(0)
    })
  })

  describe('ギャラドスの移動', () => {
    it('ギャラドスは金将のように6方向に移動できる（プレイヤー1）', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, { type: 'gyarados', player: 1, specialUsed: false }, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
      ]
      const moves = getValidMoves(board, { row: 2, col: 2 })
      // Gold general: 3 forward, 2 side, 1 back = 6 moves
      expect(moves).toHaveLength(6)
    })

    it('ギャラドスは味方の駒には移動できない', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, { type: 'king', player: 1, specialUsed: false }, null, null, null],
        [null, null, { type: 'gyarados', player: 1, specialUsed: false }, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
      ]
      const moves = getValidMoves(board, { row: 2, col: 2 })
      const hasMove = moves.some(m => m.row === 1 && m.col === 1)
      expect(hasMove).toBe(false)
    })

    it('ギャラドスは敵の駒を取ることができる', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, { type: 'hooh', player: 2, specialUsed: false }, null, null, null],
        [null, null, { type: 'gyarados', player: 1, specialUsed: false }, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
      ]
      const moves = getValidMoves(board, { row: 2, col: 2 })
      const captureMove = moves.find(m => m.row === 1 && m.col === 1)
      expect(captureMove).toBeDefined()
      expect(captureMove?.capture).toBe(true)
    })

    it('ギャラドスは保護されている駒には移動できない', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, { type: 'hooh', player: 2, specialUsed: false, protection: 1 }, null, null, null],
        [null, null, { type: 'gyarados', player: 1, specialUsed: false }, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
      ]
      const moves = getValidMoves(board, { row: 2, col: 2 })
      const hasMove = moves.some(m => m.row === 1 && m.col === 1)
      expect(hasMove).toBe(false)
    })

    it('プレイヤー1のギャラドスは後方斜めには移動できない', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, { type: 'gyarados', player: 1, specialUsed: false }, null, null],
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

    it('プレイヤー2のギャラドスは後方斜めには移動できない', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, { type: 'gyarados', player: 2, specialUsed: false }, null, null],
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

  describe('王（サトシ/シゲル）の移動', () => {
    it('王は8方向全てに1マスずつ移動できる', () => {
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

    it('王は味方の駒には移動できない', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, { type: 'koiking', player: 1, specialUsed: false }, { type: 'hooh', player: 1, specialUsed: false }, null, null],
        [null, null, { type: 'king', player: 1, specialUsed: false }, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
      ]
      const moves = getValidMoves(board, { row: 2, col: 2 })
      // Should not be able to move to friendly pieces
      const hasMoveToKoiking = moves.some(m => m.row === 1 && m.col === 1)
      const hasMoveToHooh = moves.some(m => m.row === 1 && m.col === 2)
      expect(hasMoveToKoiking).toBe(false)
      expect(hasMoveToHooh).toBe(false)
      // Other moves should still be available
      expect(moves.length).toBeGreaterThan(0)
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
      const moves = getValidMoves(board, { row: 2, col: 2 })
      const captureMove = moves.find(m => m.row === 1 && m.col === 1)
      expect(captureMove).toBeDefined()
      expect(captureMove?.capture).toBe(true)
    })

    it('王は保護されている敵には移動できない', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, { type: 'koiking', player: 2, specialUsed: false, protection: 2 }, null, null, null],
        [null, null, { type: 'king', player: 1, specialUsed: false }, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
      ]
      const moves = getValidMoves(board, { row: 2, col: 2 })
      const hasMove = moves.some(m => m.row === 1 && m.col === 1)
      expect(hasMove).toBe(false)
    })

    it('王は盤面端では移動可能マスが少なくなる', () => {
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

    it('プレイヤー1の王とプレイヤー2の王は同じ移動パターンを持つ', () => {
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

  describe('ホウオウの移動', () => {
    it('ホウオウは通常時に王と同じ8方向に移動できる', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, { type: 'hooh', player: 1, specialUsed: false }, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
      ]
      const moves = getValidMoves(board, { row: 2, col: 2 })
      expect(moves).toHaveLength(8)
    })

    it('ホウオウは特殊能力使用時にナイトの動きができる', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, { type: 'hooh', player: 1, specialUsed: false }, null, null],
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

    it('ホウオウは特殊能力を既に使用している場合はナイト移動できない', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, { type: 'hooh', player: 1, specialUsed: true }, null, null],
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

  describe('ルギアの移動', () => {
    it('ルギアは通常時にナイトの動きができる', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, { type: 'lugia', player: 1, specialUsed: false }, null, null],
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

    it('ルギアは特殊能力使用時に王の動きができる', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, { type: 'lugia', player: 1, specialUsed: false }, null, null],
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

    it('ルギアは特殊能力を既に使用している場合は王移動できない', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, { type: 'lugia', player: 1, specialUsed: true }, null, null],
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

  describe('パルキアの移動', () => {
    it('パルキアは王と同じ8方向に移動できる', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, { type: 'palkia', player: 1, specialUsed: false }, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
      ]
      const moves = getValidMoves(board, { row: 2, col: 2 })
      expect(moves).toHaveLength(8)
    })

    it('パルキアは味方の駒には移動できない', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, { type: 'koiking', player: 1, specialUsed: false }, null, null, null],
        [null, null, { type: 'palkia', player: 1, specialUsed: false }, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
      ]
      const moves = getValidMoves(board, { row: 2, col: 2 })
      const hasMove = moves.some(m => m.row === 1 && m.col === 1)
      expect(hasMove).toBe(false)
    })

    it('パルキアは敵の駒を取ることができる', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, { type: 'gyarados', player: 2, specialUsed: false }, null, null, null],
        [null, null, { type: 'palkia', player: 1, specialUsed: false }, null, null],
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

  describe('ギラティナの移動', () => {
    it('ギラティナは王と同じ8方向に移動できる', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, { type: 'giratina', player: 1, specialUsed: false }, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
      ]
      const moves = getValidMoves(board, { row: 2, col: 2 })
      expect(moves).toHaveLength(8)
    })

    it('ギラティナは味方の駒には移動できない', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, { type: 'dialga', player: 1, specialUsed: false }, null, null, null],
        [null, null, { type: 'giratina', player: 1, specialUsed: false }, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
      ]
      const moves = getValidMoves(board, { row: 2, col: 2 })
      const hasMove = moves.some(m => m.row === 1 && m.col === 1)
      expect(hasMove).toBe(false)
    })

    it('ギラティナは敵の駒を取ることができる', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, { type: 'hooh', player: 2, specialUsed: false }, null, null, null],
        [null, null, { type: 'giratina', player: 1, specialUsed: false }, null, null],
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

  describe('ラティアスの移動', () => {
    it('ラティアスはナイトの動きができる', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, { type: 'latias', player: 1, specialUsed: false }, null, null],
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

    it('ラティアスは味方の駒には移動できない', () => {
      const board: Board = [
        [null, { type: 'king', player: 1, specialUsed: false }, null, null, null],
        [null, null, null, null, null],
        [null, null, { type: 'latias', player: 1, specialUsed: false }, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
      ]
      const moves = getValidMoves(board, { row: 2, col: 2 })
      const hasMove = moves.some(m => m.row === 0 && m.col === 1)
      expect(hasMove).toBe(false)
    })

    it('ラティアスは敵の駒を取ることができる', () => {
      const board: Board = [
        [null, { type: 'koiking', player: 2, specialUsed: false }, null, null, null],
        [null, null, null, null, null],
        [null, null, { type: 'latias', player: 1, specialUsed: false }, null, null],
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

  describe('ラティオスの移動', () => {
    it('ラティオスは王と同じ8方向に移動できる', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, { type: 'latios', player: 1, specialUsed: false }, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
      ]
      const moves = getValidMoves(board, { row: 2, col: 2 })
      expect(moves).toHaveLength(8)
    })

    it('ラティオスは味方の駒には移動できない', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, { type: 'palkia', player: 1, specialUsed: false }, null, null, null],
        [null, null, { type: 'latios', player: 1, specialUsed: false }, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
      ]
      const moves = getValidMoves(board, { row: 2, col: 2 })
      const hasMove = moves.some(m => m.row === 1 && m.col === 1)
      expect(hasMove).toBe(false)
    })

    it('ラティオスは敵の駒を取ることができる', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, { type: 'dialga', player: 2, specialUsed: false }, null, null, null],
        [null, null, { type: 'latios', player: 1, specialUsed: false }, null, null],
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

  describe('レックウザの移動', () => {
    it('レックウザは通常時に王と同じ8方向に移動できる', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, { type: 'rayquaza', player: 1, specialUsed: false }, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
      ]
      const moves = getValidMoves(board, { row: 2, col: 2 })
      expect(moves).toHaveLength(8)
    })

    it('レックウザは味方の駒には移動できない', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, { type: 'giratina', player: 1, specialUsed: false }, null, null, null],
        [null, null, { type: 'rayquaza', player: 1, specialUsed: false }, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
      ]
      const moves = getValidMoves(board, { row: 2, col: 2 })
      const hasMove = moves.some(m => m.row === 1 && m.col === 1)
      expect(hasMove).toBe(false)
    })

    it('メガレックウザはクイーンの動きができる（直線上を複数マス移動可能）', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, { type: 'mega-rayquaza', player: 1, specialUsed: false }, null, null],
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

    it('メガレックウザは味方の駒で進路が遮られる', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, { type: 'koiking', player: 1, specialUsed: false }, null, null],
        [null, null, { type: 'mega-rayquaza', player: 1, specialUsed: false }, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
      ]
      const moves = getValidMoves(board, { row: 2, col: 2 })

      // Cannot move past friendly koiking at (1,2)
      const hasMoveToRow0 = moves.some(m => m.row === 0 && m.col === 2)
      const hasMoveToKoiking = moves.some(m => m.row === 1 && m.col === 2)
      expect(hasMoveToRow0).toBe(false)
      expect(hasMoveToKoiking).toBe(false)
    })

    it('メガレックウザは敵の駒で進路が遮られる（取ることはできる）', () => {
      const board: Board = [
        [null, null, null, null, null],
        [null, null, { type: 'koiking', player: 2, specialUsed: false }, null, null],
        [null, null, { type: 'mega-rayquaza', player: 1, specialUsed: false }, null, null],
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

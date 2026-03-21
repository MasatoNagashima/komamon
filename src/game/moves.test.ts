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
})

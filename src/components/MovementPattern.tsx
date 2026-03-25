import { KING_DIRS, KNIGHT_MOVES, GOLD_DIRS_P1, GOLD_DIRS_P2, PIECE_INFO } from '../game/constants'
import type { PieceType, PlayerNum } from '../game/types'

interface Props {
  pieceType: PieceType
  player: PlayerNum
  specialMode?: boolean
}

// Mini board size (7x7 with piece at center)
const MINI_SIZE = 7
const CENTER = 3

function getMovementDirs(pieceType: PieceType, player: PlayerNum, specialMode: boolean): number[][] {
  switch (pieceType) {
    case 'king':
      return KING_DIRS.map(([dr, dc]) => [dr, dc])
    case 'devil':
      return specialMode ? KNIGHT_MOVES.map(([dr, dc]) => [dr, dc]) : KING_DIRS.map(([dr, dc]) => [dr, dc])
    case 'angel':
      return specialMode ? KING_DIRS.map(([dr, dc]) => [dr, dc]) : KNIGHT_MOVES.map(([dr, dc]) => [dr, dc])
    case 'tengu':
    case 'witch':
    case 'vampire':
    case 'elf':
    case 'skeleton':
      return KING_DIRS.map(([dr, dc]) => [dr, dc])
    case 'ghost':
      return KNIGHT_MOVES.map(([dr, dc]) => [dr, dc])
    case 'dragon':
      // Dragon uses gold (general) moves
      return player === 1 ? GOLD_DIRS_P1.map(([dr, dc]) => [dr, dc]) : GOLD_DIRS_P2.map(([dr, dc]) => [dr, dc])
    case 'high-elf':
      // Queen moves - show multiple steps in each direction
      return KING_DIRS.flatMap(([dr, dc]) => {
        const result: number[][] = []
        for (let i = 1; i <= 3; i++) {
          result.push([dr * i, dc * i])
        }
        return result
      })
    case 'koi':
      return player === 1 ? [[-1, 0]] : [[1, 0]]
    default:
      return []
  }
}

export function MovementPattern({ pieceType, player, specialMode = false }: Props) {
  const dirs = getMovementDirs(pieceType, player, specialMode)
  const info = PIECE_INFO[pieceType]

  // Create move map
  const moveMap = new Set<string>()
  dirs.forEach(([dr, dc]) => {
    const r = CENTER + dr
    const c = CENTER + dc
    if (r >= 0 && r < MINI_SIZE && c >= 0 && c < MINI_SIZE) {
      moveMap.add(`${r},${c}`)
    }
  })

  return (
    <div className="movement-pattern">
      <div className="mini-board">
        {Array.from({ length: MINI_SIZE }, (_, row) => (
          <div key={row} className="mini-row">
            {Array.from({ length: MINI_SIZE }, (_, col) => {
              const isCenter = row === CENTER && col === CENTER
              const canMove = moveMap.has(`${row},${col}`)

              let className = 'mini-cell'
              if (isCenter) className += ' mini-center'
              else if (canMove) className += ' mini-move'

              return (
                <div key={col} className={className}>
                  {isCenter && <span className="mini-piece">{info.icon}</span>}
                </div>
              )
            })}
          </div>
        ))}
      </div>

      {specialMode && (
        <div className="pattern-note">特殊モード時の移動</div>
      )}
    </div>
  )
}

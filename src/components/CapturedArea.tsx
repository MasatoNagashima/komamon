import { PIECE_INFO } from '../game/constants'
import type { Piece, PlayerNum } from '../game/types'

interface Props {
  pieces: Piece[]
  label: string
  playerNum: PlayerNum
  selectedDropPiece?: Piece | null
  onPieceClick?: (piece: Piece) => void
}

export function CapturedArea({ pieces, label, playerNum, selectedDropPiece, onPieceClick }: Props) {
  return (
    <div className={`captured-area captured-p${playerNum}`}>
      <span className="captured-label">{label}</span>
      <div className="captured-pieces">
        {pieces.map((p, i) => {
          const isSelected = selectedDropPiece?.type === p.type
          return (
            <span
              key={i}
              className={`captured-icon${onPieceClick ? ' clickable' : ''}${isSelected ? ' selected' : ''}`}
              title={PIECE_INFO[p.type].name}
              onClick={onPieceClick ? () => onPieceClick(p) : undefined}
            >
              {PIECE_INFO[p.type].icon}
            </span>
          )
        })}
      </div>
    </div>
  )
}

import { PIECE_INFO } from '../game/constants'
import type { Piece as PieceType, PlayerNum } from '../game/types'

interface Props {
  piece: PieceType
  myPlayer: PlayerNum
  onInfoClick?: (e: React.MouseEvent) => void
}

export function Piece({ piece, myPlayer, onInfoClick }: Props) {
  const info = PIECE_INFO[piece.type]
  const name = piece.type === 'king' && piece.player === 2 ? info.nameP2 : info.name
  const isProtected = piece.protection && piece.protection > 0

  // Rotate opponent's pieces 180° so they face the correct direction
  const shouldRotate = piece.player !== myPlayer
  const className = `piece p${piece.player} ${isProtected ? 'protected' : ''} ${shouldRotate ? 'rotated' : ''}`

  return (
    <div className={className}>
      <span className="piece-icon">{info.icon}</span>
      <span className="piece-name">{name}</span>
      {onInfoClick && (
        <button
          className="piece-info-btn"
          onClick={(e) => {
            e.stopPropagation()
            onInfoClick(e)
          }}
        >
          ⓘ
        </button>
      )}
    </div>
  )
}

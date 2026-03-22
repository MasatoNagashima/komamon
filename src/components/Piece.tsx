import { PIECE_INFO } from '../game/constants'
import type { Piece as PieceType } from '../game/types'

interface Props {
  piece: PieceType
  onInfoClick?: (e: React.MouseEvent) => void
}

export function Piece({ piece, onInfoClick }: Props) {
  const info = PIECE_INFO[piece.type]
  const name = piece.type === 'king' && piece.player === 2 ? info.nameP2 : info.name
  const isProtected = piece.protection && piece.protection > 0

  return (
    <div className={`piece p${piece.player} ${isProtected ? 'protected' : ''}`}>
      <span className="piece-icon">{info.icon}</span>
      <span className="piece-name">{name}</span>
      {isProtected && <span className="protection-badge">🛡️{piece.protection}</span>}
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

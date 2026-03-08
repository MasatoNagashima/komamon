import { PIECE_INFO } from '../game/constants'
import type { Piece as PieceType } from '../game/types'

interface Props {
  piece: PieceType
}

export function Piece({ piece }: Props) {
  const info = PIECE_INFO[piece.type]
  const name = piece.type === 'king' && piece.player === 2 ? info.nameP2 : info.name

  return (
    <div className={`piece p${piece.player}`}>
      <span className="piece-icon">{info.icon}</span>
      <span className="piece-name">{name}</span>
    </div>
  )
}

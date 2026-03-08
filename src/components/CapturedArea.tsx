import { PIECE_INFO } from '../game/constants'
import type { Piece, PlayerNum } from '../game/types'

interface Props {
  pieces: Piece[]
  label: string
  playerNum: PlayerNum
}

export function CapturedArea({ pieces, label, playerNum }: Props) {
  return (
    <div className={`captured-area captured-p${playerNum}`}>
      <span className="captured-label">{label}</span>
      <div className="captured-pieces">
        {pieces.map((p, i) => (
          <span key={i} className="captured-icon" title={PIECE_INFO[p.type].name}>
            {PIECE_INFO[p.type].icon}
          </span>
        ))}
      </div>
    </div>
  )
}

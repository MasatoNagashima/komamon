import { PIECE_INFO } from '../game/constants'
import { MovementPattern } from './MovementPattern'
import type { Piece } from '../game/types'

interface Props {
  piece: Piece
  onClose: () => void
}

const PIECE_SKILLS: Record<string, string> = {
  king: 'キングが取られるとプレイヤーは敗北',
  devil: '一度だけ移動範囲を切り替えられる',
  angel: '一度だけ移動範囲を切り替えられる',
  tengu: '2回連続で移動できる（駒を取ることはできない）',
  witch: '味方の駒と位置を交換できる',
  vampire: 'ターン消費なしで3ターン無敵になれる',
  ghost: 'このコマが取られた時1度だけ復活',
  skeleton: 'このコマが取られた時1度だけ復活',
  elf: '1ターン消費してハイエルフに覚醒する',
  'high-elf': 'スキルなし',
  koi: '敵陣に到達すると龍に進化',
  dragon: '前一行の駒を全て破壊する',
}

export function PieceInfo({ piece, onClose }: Props) {
  const info = PIECE_INFO[piece.type]
  const skill = PIECE_SKILLS[piece.type]
  const hasSpecialToggle = piece.type === 'devil' || piece.type === 'angel'

  return (
    <div className="piece-info-overlay" onClick={onClose}>
      <div className="piece-info-panel" onClick={(e) => e.stopPropagation()}>
        <button className="piece-info-close" onClick={onClose}>✕</button>

        <div className="piece-info-header">
          <span className="piece-info-icon">{info.icon}</span>
          <h3>{info.name}</h3>
        </div>

        <div className="piece-info-content">
          <div className="piece-info-section">
            <h4>移動範囲</h4>
            <MovementPattern pieceType={piece.type} player={piece.player} specialMode={false} />
          </div>

          {hasSpecialToggle && !piece.specialUsed && (
            <div className="piece-info-section">
              <h4>切替後の移動範囲</h4>
              <MovementPattern pieceType={piece.type} player={piece.player} specialMode={true} />
            </div>
          )}

          <div className="piece-info-section">
            <h4>スキル</h4>
            <p>{skill}</p>
          </div>

          {piece.specialUsed && (
            <div className="piece-info-badge">
              スキル使用済み
            </div>
          )}

          {piece.protection && piece.protection > 0 && (
            <div className="piece-info-badge protection">
              🛡️ 保護中 (残り{piece.protection}ターン)
            </div>
          )}

          {piece.revivalUsed && (
            <div className="piece-info-badge">
              復活スキル使用済み
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

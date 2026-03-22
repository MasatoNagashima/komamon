import { useReducer, useState } from 'react'
import { Board } from './Board'
import { StatusBar } from './StatusBar'
import { ActionPanel } from './ActionPanel'
import { CapturedArea } from './CapturedArea'
import { GameOverOverlay } from './GameOverOverlay'
import { PieceInfo } from './PieceInfo'
import { gameReducer, deriveUIState, createInitialGameState } from '../game/reducer'
import { useCpuPlayer } from '../hooks/useCpuPlayer'
import type { GameAction, Piece } from '../game/types'

const HUMAN = 1 as const
const CPU = 2 as const

interface Props {
  onGoHome: () => void
}

export function CpuGamePage({ onGoHome }: Props) {
  const [gameState, dispatch] = useReducer(gameReducer, createInitialGameState())
  const [selectedPieceInfo, setSelectedPieceInfo] = useState<Piece | null>(null)
  useCpuPlayer(gameState, dispatch, CPU)

  const uiState = deriveUIState(gameState)
  const isMyTurn = gameState.turn === HUMAN && !gameState.over

  function handleAction(action: GameAction) {
    if (!isMyTurn) return
    dispatch(action)
  }

  function handleRematch() {
    dispatch({ type: 'SYNC_STATE', payload: createInitialGameState() })
  }

  return (
    <div className="game-layout">
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', width: '100%', maxWidth: '340px' }}>
        <button
          className="btn-secondary"
          onClick={onGoHome}
          style={{ fontSize: '0.8em', padding: '6px 12px' }}
        >
          ← ホーム
        </button>
        <span style={{ color: '#888', fontSize: '0.85em' }}>CPU対戦</span>
      </div>

      <StatusBar gameState={gameState} myPlayer={HUMAN} />

      <CapturedArea
        pieces={gameState.captured[CPU]}
        label="CPU(キング)の取得駒:"
        playerNum={CPU}
      />

      <Board
        gameState={gameState}
        uiState={uiState}
        myPlayer={HUMAN}
        onCellClick={(row, col) => {
          if (!isMyTurn) return
          handleAction({ type: 'CELL_CLICK', row, col })
        }}
        onPieceInfoClick={(piece) => setSelectedPieceInfo(piece)}
        disabled={!isMyTurn}
      />

      <CapturedArea
        pieces={gameState.captured[HUMAN]}
        label="自分(キング)の取得駒:"
        playerNum={HUMAN}
        selectedDropPiece={gameState.dropPiece}
        onPieceClick={isMyTurn
          ? (piece) => handleAction({ type: 'SELECT_DROP', piece })
          : undefined}
      />

      {gameState.revivals[HUMAN].length > 0 && (
        <CapturedArea
          pieces={gameState.revivals[HUMAN]}
          label="復活可能:"
          playerNum={HUMAN}
          selectedDropPiece={gameState.revivePiece}
          onPieceClick={isMyTurn
            ? (piece) => handleAction({ type: 'SELECT_REVIVE', piece })
            : undefined}
        />
      )}

      <ActionPanel
        gameState={gameState}
        myPlayer={HUMAN}
        dispatch={(action) => handleAction(action)}
      />

      {gameState.over && gameState.winner && (
        <GameOverOverlay
          winner={gameState.winner}
          myPlayer={HUMAN}
          onRematch={handleRematch}
        />
      )}

      {selectedPieceInfo && (
        <PieceInfo
          piece={selectedPieceInfo}
          onClose={() => setSelectedPieceInfo(null)}
        />
      )}
    </div>
  )
}

import { useReducer, useState } from 'react'
import { Board } from './Board'
import { StatusBar } from './StatusBar'
import { ActionPanel } from './ActionPanel'
import { CapturedArea } from './CapturedArea'
import { GameOverOverlay } from './GameOverOverlay'
import { PieceInfo } from './PieceInfo'
import { gameReducer, deriveUIState } from '../game/reducer'
import { useGameSync } from '../hooks/useGameSync'
import type { GameAction, GameState, PlayerNum, Room, Piece } from '../game/types'

interface Props {
  room: Room
  myPlayer: PlayerNum
  onRematch: () => void
  persistGameState: (roomId: string, state: GameState) => Promise<string | null>
  onRoomUpdate: (room: Room) => void
}

export function GamePage({ room, myPlayer, onRematch, persistGameState, onRoomUpdate }: Props) {
  const [gameState, dispatch] = useReducer(gameReducer, room.game_state)
  const [selectedPieceInfo, setSelectedPieceInfo] = useState<Piece | null>(null)
  const { markPersisted } = useGameSync({ room, dispatch, onRoomUpdate })

  const uiState = deriveUIState(gameState)
  const isMyTurn = gameState.turn === myPlayer

  // Wrap dispatch: after every action, check if turn ended and persist
  async function handleAction(action: GameAction) {
    // Only the current player dispatches game-changing actions
    if (!isMyTurn && action.type !== 'SYNC_STATE') {
      console.log('⏭️ Skipping action - not my turn')
      return
    }

    const prevState = gameState
    const nextState = gameReducer(prevState, action)
    dispatch(action)

    const turnEnded = nextState.turn !== prevState.turn
    const gameJustOver = !prevState.over && nextState.over
    const enteredTengu2 = prevState.phase !== 'tengu2' && nextState.phase === 'tengu2'

    console.log('🎯 Action:', action.type, 'Turn ended:', turnEnded, 'Game over:', gameJustOver)

    if (turnEnded || gameJustOver || enteredTengu2) {
      console.log('💾 Persisting game state...')
      const updatedAt = await persistGameState(room.id, nextState)
      if (updatedAt) {
        console.log('✅ Game state persisted, updated_at:', updatedAt)
        markPersisted(updatedAt)
      } else {
        console.error('❌ Failed to persist game state')
      }
    }
  }

  function handleCellClick(row: number, col: number) {
    if (!isMyTurn) return
    handleAction({ type: 'CELL_CLICK', row, col })
  }

  const opponentPlayer: PlayerNum = myPlayer === 1 ? 2 : 1

  return (
    <div className="game-layout">
      <StatusBar gameState={gameState} myPlayer={myPlayer} />

      {/* Opponent's captured pieces (top) */}
      <CapturedArea
        pieces={gameState.captured[opponentPlayer]}
        label="相手(キング)の取得駒:"
        playerNum={opponentPlayer}
      />

      <Board
        gameState={gameState}
        uiState={uiState}
        myPlayer={myPlayer}
        onCellClick={handleCellClick}
        onPieceInfoClick={(piece) => setSelectedPieceInfo(piece)}
        disabled={!isMyTurn || gameState.over}
      />

      {/* My captured pieces (bottom) — clickable to drop */}
      <CapturedArea
        pieces={gameState.captured[myPlayer]}
        label="自分(キング)の取得駒:"
        playerNum={myPlayer}
        selectedDropPiece={gameState.dropPiece}
        onPieceClick={isMyTurn && !gameState.over
          ? (piece) => handleAction({ type: 'SELECT_DROP', piece })
          : undefined}
      />

      {/* My revival pieces — clickable to revive */}
      {gameState.revivals[myPlayer].length > 0 && (
        <CapturedArea
          pieces={gameState.revivals[myPlayer]}
          label="復活可能:"
          playerNum={myPlayer}
          selectedDropPiece={gameState.revivePiece}
          onPieceClick={isMyTurn && !gameState.over
            ? (piece) => handleAction({ type: 'SELECT_REVIVE', piece })
            : undefined}
        />
      )}

      <ActionPanel
        gameState={gameState}
        myPlayer={myPlayer}
        dispatch={(action) => handleAction(action)}
      />

      {gameState.over && gameState.winner && (
        <GameOverOverlay
          winner={gameState.winner}
          myPlayer={myPlayer}
          onRematch={onRematch}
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

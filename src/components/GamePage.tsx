import { useReducer } from 'react'
import { Board } from './Board'
import { StatusBar } from './StatusBar'
import { ActionPanel } from './ActionPanel'
import { CapturedArea } from './CapturedArea'
import { GameOverOverlay } from './GameOverOverlay'
import { gameReducer, deriveUIState } from '../game/reducer'
import { useGameSync } from '../hooks/useGameSync'
import type { GameAction, GameState, PlayerNum, Room } from '../game/types'

interface Props {
  room: Room
  myPlayer: PlayerNum
  onRematch: () => void
  persistGameState: (roomId: string, state: GameState) => Promise<void>
  onRoomUpdate: (room: Room) => void
}

export function GamePage({ room, myPlayer, onRematch, persistGameState, onRoomUpdate }: Props) {
  const [gameState, dispatch] = useReducer(gameReducer, room.game_state)
  useGameSync({ room, dispatch, onRoomUpdate })

  const uiState = deriveUIState(gameState)
  const isMyTurn = gameState.turn === myPlayer

  // Wrap dispatch: after every action, check if turn ended and persist
  async function handleAction(action: GameAction) {
    // Only the current player dispatches game-changing actions
    if (!isMyTurn && action.type !== 'SYNC_STATE') return

    const prevState = gameState
    const nextState = gameReducer(prevState, action)
    dispatch(action)

    const turnEnded = nextState.turn !== prevState.turn
    const gameJustOver = !prevState.over && nextState.over
    const enteredDialga2 = prevState.phase !== 'dialga2' && nextState.phase === 'dialga2'
    if (turnEnded || gameJustOver || enteredDialga2) {
      await persistGameState(room.id, nextState)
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
        label={`相手(${opponentPlayer === 1 ? 'サトシ' : 'シゲル'})の取得駒:`}
        playerNum={opponentPlayer}
      />

      <Board
        gameState={gameState}
        uiState={uiState}
        myPlayer={myPlayer}
        onCellClick={handleCellClick}
        disabled={!isMyTurn || gameState.over}
      />

      {/* My captured pieces (bottom) — clickable to drop */}
      <CapturedArea
        pieces={gameState.captured[myPlayer]}
        label={`自分(${myPlayer === 1 ? 'サトシ' : 'シゲル'})の取得駒:`}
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
    </div>
  )
}

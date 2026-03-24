import { useState, useEffect } from 'react'
import { LobbyPage } from './components/LobbyPage'
import { WaitingRoom } from './components/WaitingRoom'
import { GamePage } from './components/GamePage'
import { CpuGamePage } from './components/CpuGamePage'
import { MatchmakingPage } from './components/MatchmakingPage'
import { useRoom } from './hooks/useRoom'
import { useMatchmaking } from './hooks/useMatchmaking'
import { createInitialGameState } from './game/reducer'
import type { PlayerNum, Room } from './game/types'

type AppView = 'lobby' | 'waiting' | 'game' | 'cpu-game' | 'matchmaking'

export function App() {
  const [view, setView] = useState<AppView>('lobby')
  const [activeRoom, setActiveRoom] = useState<Room | null>(null)
  const [myPlayer, setMyPlayer] = useState<PlayerNum>(1)

  const { loading, error, createRoom, joinRoom, joinRoomById, persistGameState } = useRoom()
  const { searching, matched, matchedRoom, startMatchmaking, cancelMatchmaking } = useMatchmaking()

  function handleRoomReady(room: Room, asPlayer: PlayerNum) {
    setActiveRoom(room)
    setMyPlayer(asPlayer)
    setView(room.status === 'waiting' ? 'waiting' : 'game')
  }

  async function handleJoin(code: string): Promise<Room | null> {
    const room = await joinRoom(code)
    if (room) handleRoomReady(room, 2)
    return room
  }

  async function handleRematch() {
    if (!activeRoom) return
    const newState = createInitialGameState()
    await persistGameState(activeRoom.id, newState)
    // Reset to lobby
    setActiveRoom(null)
    setView('lobby')
  }

  async function handleOnlineBattle() {
    setView('matchmaking')
    await startMatchmaking()
  }

  // マッチング完了時の処理
  useEffect(() => {
    console.log('Matchmaking state:', { matched, matchedRoom: !!matchedRoom, searching, view })

    if (matched && matchedRoom && view === 'matchmaking') {
      // マッチング成功 - ルームに参加（room match と同じフローを使用）
      console.log('Match found! Joining room:', matchedRoom.id)

      // Use the same code path as room match by fetching room through joinRoomById
      joinRoomById(matchedRoom.id).then((room) => {
        if (room) {
          const token = localStorage.getItem('komamon_player_token') ?? ''
          const asPlayer: PlayerNum = room.player1_token === token ? 1 : 2
          console.log('Player role:', asPlayer, 'in room:', room.code)
          handleRoomReady(room, asPlayer)
        }
      })
    } else if (!searching && !matched && view === 'matchmaking') {
      // タイムアウト（10秒経過）- CPU 対戦へ
      console.log('Matchmaking timeout, going to CPU game')
      setView('cpu-game')
    }
  }, [matched, matchedRoom, searching, view, joinRoomById])

  if (view === 'waiting' && activeRoom) {
    return (
      <WaitingRoom
        room={activeRoom}
        onOpponentJoined={(updated) => {
          setActiveRoom(updated)
          setView('game')
        }}
        onLeave={() => {
          setActiveRoom(null)
          setView('lobby')
        }}
      />
    )
  }

  if (view === 'matchmaking') {
    return (
      <MatchmakingPage
        onCancel={() => {
          cancelMatchmaking()
          setView('lobby')
        }}
      />
    )
  }

  if (view === 'cpu-game') {
    return <CpuGamePage onGoHome={() => setView('lobby')} />
  }

  if (view === 'game' && activeRoom) {
    return (
      <GamePage
        room={activeRoom}
        myPlayer={myPlayer}
        onRematch={handleRematch}
        persistGameState={persistGameState}
        onRoomUpdate={(updated) => setActiveRoom(updated)}
      />
    )
  }

  return (
    <LobbyPage
      onCpuGame={() => setView('cpu-game')}
      onOnlineBattle={handleOnlineBattle}
      onRoomReady={(room) => {
        // Determine player number based on token match
        const token = localStorage.getItem('komamon_player_token') ?? ''
        const asPlayer: PlayerNum = room.player1_token === token ? 1 : 2
        handleRoomReady(room, asPlayer)
      }}
      createRoom={async () => {
        const room = await createRoom()
        return room
      }}
      joinRoom={handleJoin}
      loading={loading}
      error={error}
    />
  )
}

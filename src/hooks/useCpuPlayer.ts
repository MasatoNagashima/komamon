import { useEffect, useRef } from 'react'
import type { Dispatch } from 'react'
import { getCpuActions } from '../game/cpu'
import type { GameAction, GameState, PlayerNum } from '../game/types'

const CPU_THINK_DELAY = 700   // ms before first action (simulates "thinking")
const CPU_ACTION_DELAY = 350  // ms between subsequent actions

export function useCpuPlayer(
  state: GameState,
  dispatch: Dispatch<GameAction>,
  cpuPlayer: PlayerNum,
) {
  const queueRef = useRef<GameAction[]>([])
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    if (state.over || state.turn !== cpuPlayer) {
      // Clear queue if turn ended or game over
      queueRef.current = []
      if (timerRef.current) {
        clearTimeout(timerRef.current)
        timerRef.current = null
      }
      return
    }

    // If we're executing a queued sequence, let it continue
    if (queueRef.current.length > 0) return

    // Only start new action sequences during select phase
    if (state.phase !== 'select') return

    const actions = getCpuActions(state, cpuPlayer)
    if (actions.length === 0) return
    queueRef.current = [...actions]

    function dispatchNext() {
      const action = queueRef.current.shift()
      if (!action) return
      dispatch(action)
      if (queueRef.current.length > 0) {
        timerRef.current = setTimeout(dispatchNext, CPU_ACTION_DELAY)
      }
    }

    timerRef.current = setTimeout(dispatchNext, CPU_THINK_DELAY)

    return () => {
      // Only clear timer if queue is empty (no sequence in progress)
      if (queueRef.current.length === 0 && timerRef.current) {
        clearTimeout(timerRef.current)
        timerRef.current = null
      }
    }
  }, [state, cpuPlayer, dispatch])
}

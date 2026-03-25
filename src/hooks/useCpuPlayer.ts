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

  // Track if we've already started thinking for this turn
  const isThinkingRef = useRef(false)

  useEffect(() => {
    if (state.over || state.turn !== cpuPlayer) {
      // Clear queue if turn ended or game over
      queueRef.current = []
      isThinkingRef.current = false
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

    // Prevent starting multiple action sequences for the same turn
    if (isThinkingRef.current) return

    const actions = getCpuActions(state, cpuPlayer)
    if (actions.length === 0) return
    queueRef.current = [...actions]
    isThinkingRef.current = true

    function dispatchNext() {
      const action = queueRef.current.shift()
      if (!action) return
      dispatch(action)
      if (queueRef.current.length > 0) {
        timerRef.current = setTimeout(dispatchNext, CPU_ACTION_DELAY)
      } else {
        // Queue is empty, allow next turn to start thinking
        isThinkingRef.current = false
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

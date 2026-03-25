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
  const isThinkingRef = useRef(false)

  useEffect(() => {
    if (state.over || state.turn !== cpuPlayer) {
      queueRef.current = []
      isThinkingRef.current = false
      if (timerRef.current) {
        clearTimeout(timerRef.current)
        timerRef.current = null
      }
      return
    }

    if (queueRef.current.length > 0) return
    if (state.phase !== 'select') return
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
        isThinkingRef.current = false
      }
    }

    timerRef.current = setTimeout(dispatchNext, CPU_THINK_DELAY)

    return () => {
      if (queueRef.current.length === 0 && timerRef.current) {
        clearTimeout(timerRef.current)
        timerRef.current = null
      }
    }
  }, [state, cpuPlayer, dispatch])
}

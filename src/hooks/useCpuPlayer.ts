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
    if (state.over || state.turn !== cpuPlayer) return
    // CPU only acts during select phase (not during special phases like dialga2, palkia-swap, etc.)
    if (state.phase !== 'select') return
    if (queueRef.current.length > 0) return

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
      if (timerRef.current) clearTimeout(timerRef.current)
      queueRef.current = []
    }
  }, [state.turn, state.over, state.phase]) // eslint-disable-line react-hooks/exhaustive-deps
}

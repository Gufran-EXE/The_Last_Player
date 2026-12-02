import { useEffect, useRef } from 'react'
import { gameEvents } from '@/game/events/EventManager'
import type { GameEvents } from '@/types/events'

/** Subscribe to a game event for the lifetime of a component. The handler may change freely. */
export function useGameEvent<K extends keyof GameEvents>(
  event: K,
  handler: (payload: GameEvents[K]) => void,
): void {
  const handlerRef = useRef(handler)
  useEffect(() => {
    handlerRef.current = handler
  })
  useEffect(() => gameEvents.on(event, (payload) => handlerRef.current(payload)), [event])
}

import type { GameEvents } from '@/types/events'
import { reportError } from '@/utils/errors'

type Handler<P> = (payload: P) => void
type EmitArgs<P> = [P] extends [undefined] ? [] : [payload: P]

/**
 * Typed, synchronous publish/subscribe bus.
 * - Listener errors are isolated and reported; one bad listener never breaks others.
 * - `on` and `once` return an unsubscribe function.
 */
export class EventManager<E extends object> {
  private readonly handlers = new Map<keyof E, Set<Handler<never>>>()

  on<K extends keyof E>(event: K, handler: Handler<E[K]>): () => void {
    let set = this.handlers.get(event)
    if (!set) {
      set = new Set()
      this.handlers.set(event, set)
    }
    set.add(handler as Handler<never>)
    return () => this.off(event, handler)
  }

  once<K extends keyof E>(event: K, handler: Handler<E[K]>): () => void {
    const unsubscribe = this.on(event, (payload) => {
      unsubscribe()
      handler(payload)
    })
    return unsubscribe
  }

  off<K extends keyof E>(event: K, handler: Handler<E[K]>): void {
    const set = this.handlers.get(event)
    if (!set) return
    set.delete(handler as Handler<never>)
    if (set.size === 0) this.handlers.delete(event)
  }

  emit<K extends keyof E>(event: K, ...args: EmitArgs<E[K]>): void {
    const set = this.handlers.get(event)
    if (!set) return
    const payload = args[0] as E[K]
    for (const handler of [...set]) {
      try {
        ;(handler as Handler<E[K]>)(payload)
      } catch (error) {
        reportError(`event:${String(event)}`, error)
      }
    }
  }

  listenerCount(event: keyof E): number {
    return this.handlers.get(event)?.size ?? 0
  }

  clear(): void {
    this.handlers.clear()
  }
}

export function createGameEvents(): EventManager<GameEvents> {
  return new EventManager<GameEvents>()
}

/** The single game-wide event bus. */
export const gameEvents = createGameEvents()

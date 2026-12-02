import { describe, expect, it, vi } from 'vitest'
import { createGameEvents } from '@/game/events/EventManager'
import { clearErrorLog, getErrorLog } from '@/utils/errors'

describe('EventManager', () => {
  it('delivers typed payloads to listeners', () => {
    const events = createGameEvents()
    const handler = vi.fn()
    events.on('clue:collected', handler)
    events.emit('clue:collected', { id: 'log_01' })
    expect(handler).toHaveBeenCalledWith({ id: 'log_01' })
  })

  it('supports events without a payload', () => {
    const events = createGameEvents()
    const handler = vi.fn()
    events.on('audio:unlocked', handler)
    events.emit('audio:unlocked')
    expect(handler).toHaveBeenCalledTimes(1)
  })

  it('unsubscribes via the returned function', () => {
    const events = createGameEvents()
    const handler = vi.fn()
    const off = events.on('beat:fired', handler)
    off()
    events.emit('beat:fired', { id: 'b1' })
    expect(handler).not.toHaveBeenCalled()
    expect(events.listenerCount('beat:fired')).toBe(0)
  })

  it('once fires a single time', () => {
    const events = createGameEvents()
    const handler = vi.fn()
    events.once('beat:fired', handler)
    events.emit('beat:fired', { id: 'a' })
    events.emit('beat:fired', { id: 'b' })
    expect(handler).toHaveBeenCalledTimes(1)
  })

  it('isolates a throwing listener and reports it', () => {
    clearErrorLog()
    const events = createGameEvents()
    const good = vi.fn()
    events.on('beat:fired', () => {
      throw new Error('boom')
    })
    events.on('beat:fired', good)
    events.emit('beat:fired', { id: 'x' })
    expect(good).toHaveBeenCalledTimes(1)
    expect(getErrorLog().some((e) => e.message === 'boom')).toBe(true)
  })

  it('allows a listener to unsubscribe during emit', () => {
    const events = createGameEvents()
    const calls: string[] = []
    const off = events.on('beat:fired', () => {
      calls.push('first')
      off()
    })
    events.on('beat:fired', () => calls.push('second'))
    events.emit('beat:fired', { id: 'x' })
    events.emit('beat:fired', { id: 'y' })
    expect(calls).toEqual(['first', 'second', 'second'])
  })
})

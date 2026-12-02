import { describe, expect, it, vi } from 'vitest'
import { createSceneManager, FIRST_SCREEN, SCENE_GRAPH } from '@/app/SceneManager'
import { createGameEvents } from '@/game/events/EventManager'
import { SCENE_IDS, type SceneId } from '@/types/scene'
import { clearErrorLog, getErrorLog } from '@/utils/errors'

function setup(initial: SceneId = 'contentWarning', reduced = false) {
  let current: SceneId = initial
  const events = createGameEvents()
  const onChanged = vi.fn()
  const manager = createSceneManager({
    events,
    getCurrent: () => current,
    prefersReducedMotion: () => reduced,
    commit: (next) => {
      current = next
    },
    onChanged,
  })
  return { manager, events, onChanged, getCurrent: () => current }
}

describe('SceneManager', () => {
  it('has a graph entry for every scene', () => {
    for (const id of SCENE_IDS) expect(SCENE_GRAPH[id]).toBeDefined()
  })

  it('performs a legal transition and emits scene:changed', () => {
    const { manager, events, onChanged, getCurrent } = setup('contentWarning')
    const handler = vi.fn()
    events.on('scene:changed', handler)
    expect(manager.go('boot')).toBe(true)
    expect(getCurrent()).toBe('boot')
    expect(handler).toHaveBeenCalledWith({ from: 'contentWarning', to: 'boot', transition: 'tvOn' })
    expect(onChanged).toHaveBeenCalledTimes(1)
  })

  it('rejects illegal transitions and reports them', () => {
    clearErrorLog()
    const { manager, getCurrent } = setup('contentWarning')
    expect(manager.canGo('game')).toBe(false)
    expect(manager.go('game')).toBe(false)
    expect(getCurrent()).toBe('contentWarning')
    expect(getErrorLog().some((e) => e.source === 'SceneManager')).toBe(true)
  })

  it('uses the reduced transition when reduced motion is on', () => {
    const { manager, events } = setup('menu', true)
    const handler = vi.fn()
    events.on('scene:changed', handler)
    manager.go('lobby')
    expect(handler.mock.calls[0]?.[0].transition).toBe('reduced')
  })

  it('start skips the content warning for returning players, straight to the main menu', () => {
    const fresh = setup('contentWarning')
    fresh.manager.start(false)
    expect(fresh.getCurrent()).toBe('contentWarning')
    const returning = setup('contentWarning')
    returning.manager.start(true)
    expect(returning.getCurrent()).toBe(FIRST_SCREEN)
    expect(FIRST_SCREEN).toBe('menu')
  })

  it('goes from the content warning straight to the main menu', () => {
    const { manager, getCurrent } = setup('contentWarning')
    expect(manager.go(FIRST_SCREEN)).toBe(true)
    expect(getCurrent()).toBe('menu')
  })

  it('recover always returns to the menu', () => {
    const { manager, getCurrent } = setup('game')
    manager.recover()
    expect(getCurrent()).toBe('menu')
  })
})

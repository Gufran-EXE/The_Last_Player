import { beforeEach, describe, expect, it, vi } from 'vitest'
import { gameEvents } from '@/game/events/EventManager'
import { getSanityTier } from '@/game/systems/sanity'
import { createInitialRun, useGameStore } from '@/store/gameStore'
import { useInventoryStore } from '@/store/inventoryStore'
import { useJournalStore } from '@/store/journalStore'
import { useSanityStore } from '@/store/sanityStore'
import { getDefaultSettings, useSettingsStore } from '@/store/settingsStore'

beforeEach(() => {
  useGameStore.setState({ ...createInitialRun(), endingsSeen: [], contentWarningAccepted: false })
  useInventoryStore.getState().reset()
  useJournalStore.getState().reset()
  useSanityStore.getState().reset()
  useSettingsStore.setState(getDefaultSettings())
  gameEvents.clear()
})

describe('gameStore', () => {
  it('records a decision once and emits an event', () => {
    const handler = vi.fn()
    gameEvents.on('decision:made', handler)
    const { recordDecision } = useGameStore.getState()
    recordDecision('D_ANSWER_13', 'yes')
    recordDecision('D_ANSWER_13', 'no')
    expect(useGameStore.getState().decisions['D_ANSWER_13']?.choice).toBe('yes')
    expect(handler).toHaveBeenCalledTimes(1)
  })

  it('startNewGame resets the run but keeps meta data', () => {
    const game = useGameStore.getState()
    game.acceptContentWarning()
    game.recordEnding('END_RELEASE')
    game.setFlag('relay_online', true)
    game.setAct(2)
    useGameStore.getState().startNewGame()
    const next = useGameStore.getState()
    expect(next.act).toBe(0)
    expect(next.flags).toEqual({})
    expect(next.endingsSeen).toEqual(['END_RELEASE'])
    expect(next.contentWarningAccepted).toBe(true)
  })

  it('emits act:changed only when the act actually changes', () => {
    const handler = vi.fn()
    gameEvents.on('act:changed', handler)
    useGameStore.getState().setAct(1)
    useGameStore.getState().setAct(1)
    expect(handler).toHaveBeenCalledTimes(1)
  })

  it('persists under a namespaced, versioned key', () => {
    useGameStore.getState().setHandle('TESTER')
    const raw = window.localStorage.getItem('thelastplayer:v1:game')
    expect(raw).not.toBeNull()
    expect(JSON.parse(raw ?? '{}').state.handle).toBe('TESTER')
  })
})

describe('inventory and journal stores', () => {
  it('adds items once and emits item:added', () => {
    const handler = vi.fn()
    gameEvents.on('item:added', handler)
    useInventoryStore.getState().addItem('keycard_a')
    useInventoryStore.getState().addItem('keycard_a')
    expect(useInventoryStore.getState().items).toEqual(['keycard_a'])
    expect(handler).toHaveBeenCalledTimes(1)
  })

  it('collects clues in order and marks them read', () => {
    const journal = useJournalStore.getState()
    journal.collectClue('a')
    journal.collectClue('b')
    journal.markRead('a')
    const { collected } = useJournalStore.getState()
    expect(collected['a']).toEqual({ read: true, order: 1 })
    expect(collected['b']).toEqual({ read: false, order: 2 })
  })

  it('ignores duplicate links in either direction', () => {
    const journal = useJournalStore.getState()
    journal.addLink('a', 'b')
    journal.addLink('b', 'a')
    expect(useJournalStore.getState().links).toHaveLength(1)
  })
})

describe('sanity', () => {
  it('maps values to tiers using the 70/40/15 thresholds', () => {
    expect(getSanityTier(100)).toBe(0)
    expect(getSanityTier(69)).toBe(1)
    expect(getSanityTier(39)).toBe(2)
    expect(getSanityTier(14)).toBe(3)
  })

  it('clamps and emits sanity:tier on tier change', () => {
    const handler = vi.fn()
    gameEvents.on('sanity:tier', handler)
    useSanityStore.getState().adjust(-500)
    expect(useSanityStore.getState().value).toBe(0)
    expect(handler).toHaveBeenCalledWith({ tier: 3 })
  })
})

describe('settings', () => {
  it('clamps FOV and UI scale', () => {
    useSettingsStore.getState().update({ fov: 500, uiScale: 0.1 })
    expect(useSettingsStore.getState().fov).toBe(100)
    expect(useSettingsStore.getState().uiScale).toBe(0.8)
  })

  it('defaults to 70% master volume', () => {
    expect(getDefaultSettings().volume.master).toBe(0.7)
  })
})

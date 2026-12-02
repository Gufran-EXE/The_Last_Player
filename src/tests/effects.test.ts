import { beforeEach, describe, expect, it } from 'vitest'
import { applyEffects, changeZone } from '@/game/core/applyEffects'
import { enterHide, leaveHide } from '@/game/core/hiding'
import { entity, resetEntity } from '@/game/entity/entityRuntime'
import { interact } from '@/game/interaction/interact'
import { placePlayer, player } from '@/game/player/playerState'
import { ZONES, GHOST_FLAGS } from '@/data/zones'
import { useChatStore } from '@/store/chatStore'
import { createInitialRun, useGameStore } from '@/store/gameStore'
import { useInventoryStore } from '@/store/inventoryStore'
import { useJournalStore } from '@/store/journalStore'
import { usePlayStore } from '@/store/playStore'

beforeEach(() => {
  useGameStore.setState({ ...createInitialRun(), endingsSeen: [], contentWarningAccepted: true })
  useInventoryStore.getState().reset()
  useJournalStore.getState().reset()
  usePlayStore.getState().reset()
  useChatStore.getState().reset()
  resetEntity()
  placePlayer(0, 0, 0)
})

describe('applyEffects', () => {
  it('collects a clue, opens it, and sets its flag', () => {
    applyEffects([{ t: 'clue', id: 'c_ward_email' }])
    expect(useJournalStore.getState().hasClue('c_ward_email')).toBe(true)
    expect(useGameStore.getState().flags['clue_c_ward_email']).toBe(true)
    expect(usePlayStore.getState().overlay).toEqual({ type: 'read', clueId: 'c_ward_email' })
    expect(usePlayStore.getState().notices.at(-1)?.text).toBe('EMAIL ADDED: SHUTDOWN ORDER')
  })

  it('queues a chat script once, and never again after it played', () => {
    applyEffects([{ t: 'chat', id: 'a1_hello' }, { t: 'chat', id: 'a1_hello' }])
    expect(useChatStore.getState().queue).toEqual(['a1_hello'])
    useChatStore.getState().reset()
    useGameStore.getState().setFlag('chat_a1_hello', true)
    applyEffects([{ t: 'chat', id: 'a1_hello' }])
    expect(useChatStore.getState().queue).toEqual([])
  })

  it('commands PLAYER_13 and opens puzzles', () => {
    applyEffects([{ t: 'entity', command: 'hunt' }, { t: 'puzzle', id: 'relay_freq' }])
    expect(entity.pending).toBe('hunt')
    expect(usePlayStore.getState().overlay).toEqual({ type: 'puzzle', id: 'relay_freq' })
  })

  it('changes zone and act, with a checkpoint at the new start', () => {
    changeZone('stationNine')
    const game = useGameStore.getState()
    expect(game.zone).toBe('stationNine')
    expect(game.act).toBe(2)
    expect(game.flags['act2']).toBe(true)
    expect(game.checkpoint?.zone).toBe('stationNine')
  })

  it('adds empathy once all four ghosts are released', () => {
    const before = useGameStore.getState().axes.empathy
    for (const flag of GHOST_FLAGS) applyEffects([{ t: 'flag', key: flag }])
    expect(useGameStore.getState().axes.empathy).toBe(before + 1)
    expect(useChatStore.getState().queue).toContain('a3_freed')
    applyEffects([{ t: 'flag', key: GHOST_FLAGS[0] ?? '' }])
    expect(useGameStore.getState().axes.empathy).toBe(before + 1)
  })
})

describe('interact', () => {
  const zone = ZONES.stationNine
  const door = zone.interactables.find((i) => i.id === 's_server_door')!

  it('refuses when a requirement is missing, with the hint', () => {
    interact(door)
    expect(useGameStore.getState().flags['door_server_open']).toBeUndefined()
    expect(usePlayStore.getState().lockedHint?.text).toBe('KEYCARD REQUIRED.')
  })

  it('works once the requirement is met, and only once', () => {
    useInventoryStore.getState().addItem('keycard')
    interact(door)
    expect(useGameStore.getState().flags['door_server_open']).toBe(true)
    expect(useGameStore.getState().consumedInteractables).toContain('s_server_door')
  })
})

describe('hiding', () => {
  const locker = ZONES.hollow.interactables.find((i) => i.kind === 'hide')!

  it('puts the player inside, and steps out of the front', () => {
    enterHide(locker)
    expect(player.hiddenIn).toBe(locker.id)
    expect(player.x).toBe(locker.pos[0])
    expect(leaveHide()).toBe(true)
    expect(player.hiddenIn).toBeNull()
    expect(Math.hypot(player.x - locker.pos[0], player.z - locker.pos[2])).toBeCloseTo(0.9)
  })

  it('will not let you out while it stands at the door', () => {
    enterHide(locker)
    entity.state = 'Searching'
    entity.x = player.x + 1
    entity.z = player.z
    expect(leaveHide()).toBe(false)
    expect(player.hiddenIn).toBe(locker.id)
  })
})

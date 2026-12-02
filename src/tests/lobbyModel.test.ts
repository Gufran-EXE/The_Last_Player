import { describe, expect, it } from 'vitest'
import {
  buildIntruderSlot,
  checkStartMatch,
  countPlayers,
  createSlots,
  INTRUDER_INDEX,
  reportedPlayerCount,
  findYou,
  firstOpenSlot,
  formatFictionClock,
  occupySlot,
  SLOT_COUNT,
  updateOccupant,
} from '@/game/systems/lobbyModel'

const you = { name: 'GUEST_04', isYou: true, ready: false }

describe('slots', () => {
  it('starts with twelve empty slots', () => {
    const slots = createSlots()
    expect(slots).toHaveLength(SLOT_COUNT)
    expect(SLOT_COUNT).toBe(12)
    expect(slots.every((s) => s.occupant === null)).toBe(true)
    expect(countPlayers(slots)).toBe(0)
    expect(findYou(slots)).toBe(-1)
  })

  it('assigns the lowest free slot and does not mutate the input', () => {
    const slots = createSlots()
    const index = firstOpenSlot(slots)
    expect(index).toBe(0)
    const next = occupySlot(slots, index, you)
    expect(slots[0]?.occupant).toBeNull()
    expect(next[0]?.occupant).toEqual(you)
    expect(firstOpenSlot(next)).toBe(1)
    expect(findYou(next)).toBe(0)
  })

  it('reports 13/12 once PLAYER_13 is connected, however many players are visible', () => {
    const slots = occupySlot(createSlots(), 0, you)
    expect(reportedPlayerCount(slots, false)).toBe(1)
    expect(reportedPlayerCount(slots, true)).toBe(13)
    expect(buildIntruderSlot('hidden')).toBeNull()
    expect(buildIntruderSlot('incoming')).toEqual({ index: INTRUDER_INDEX, occupant: null })
    expect(buildIntruderSlot('connected')?.occupant).toMatchObject({ name: 'PLAYER_13', intruder: true })
    expect(INTRUDER_INDEX).toBe(12)
  })

  it('reports no free slot when full', () => {
    let slots = createSlots()
    for (let i = 0; i < SLOT_COUNT; i++) slots = occupySlot(slots, i, { ...you, isYou: false })
    expect(firstOpenSlot(slots)).toBe(-1)
    expect(countPlayers(slots)).toBe(12)
  })

  it('updates an occupant only when the slot is taken', () => {
    const slots = occupySlot(createSlots(), 2, you)
    expect(updateOccupant(slots, 2, { ready: true })[2]?.occupant?.ready).toBe(true)
    expect(updateOccupant(slots, 5, { ready: true })[5]?.occupant).toBeNull()
  })
})

describe('checkStartMatch', () => {
  const base = { connected: true, ready: true, handleValid: true, countingDown: false }

  it('allows a ready, connected player with a valid handle', () => {
    expect(checkStartMatch(base)).toEqual({ ok: true })
  })

  it('explains each reason it cannot start', () => {
    expect(checkStartMatch({ ...base, connected: false })).toMatchObject({ ok: false, reason: /connecting/i })
    expect(checkStartMatch({ ...base, countingDown: true })).toMatchObject({ ok: false, reason: /already starting/i })
    expect(checkStartMatch({ ...base, joining: true })).toMatchObject({ ok: false, reason: /connecting/i })
    expect(checkStartMatch({ ...base, handleValid: false })).toMatchObject({ ok: false, reason: /handle/i })
    expect(checkStartMatch({ ...base, ready: false })).toMatchObject({ ok: false, reason: /ready up/i })
  })
})

describe('formatFictionClock', () => {
  it('starts at 02:46:00 on the final night and advances with elapsed seconds', () => {
    expect(formatFictionClock(0)).toBe('02:46:00')
    expect(formatFictionClock(75)).toBe('02:47:15')
  })

  it('wraps past midnight and ignores bad input', () => {
    expect(formatFictionClock(22 * 3600)).toBe('00:46:00')
    expect(formatFictionClock(Number.NaN)).toBe('02:46:00')
    expect(formatFictionClock(-10)).toBe('02:46:00')
  })
})

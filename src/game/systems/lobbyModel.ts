/** Pure lobby rules: slots, start conditions, the in-fiction clock. No React, no stores. */

export const SLOT_COUNT = 12

export interface SlotOccupant {
  name: string
  isYou: boolean
  ready: boolean
  /** The thirteenth player. Never in the twelve real slots. */
  intruder?: boolean
}

/** Index of the slot that should not exist. */
export const INTRUDER_INDEX = SLOT_COUNT

/** The thirteenth slot, built from PLAYER_13's state. Null while it is hidden. */
export function buildIntruderSlot(state: 'hidden' | 'incoming' | 'connected'): Slot | null {
  if (state === 'hidden') return null
  return {
    index: INTRUDER_INDEX,
    occupant: state === 'connected' ? { name: 'PLAYER_13', isYou: false, ready: false, intruder: true } : null,
  }
}

export interface Slot {
  /** 0-based. Shown to the player as index + 1. */
  index: number
  occupant: SlotOccupant | null
}

export function createSlots(): Slot[] {
  return Array.from({ length: SLOT_COUNT }, (_, index) => ({ index, occupant: null }))
}

/** Lowest free slot, like a real server. -1 when full. */
export function firstOpenSlot(slots: readonly Slot[]): number {
  return slots.findIndex((slot) => slot.occupant === null)
}

export function findYou(slots: readonly Slot[]): number {
  return slots.findIndex((slot) => slot.occupant?.isYou === true)
}

export function countPlayers(slots: readonly Slot[]): number {
  return slots.filter((slot) => slot.occupant !== null).length
}

/**
 * The count the server reports. Normally it is the number of occupied slots. Once PLAYER_13 is
 * connected the server counts every seat as taken, plus one: the twelve sessions from the final
 * night were never closed (narrative.md section 1). So it says 13/12 while you see two players.
 */
export function reportedPlayerCount(slots: readonly Slot[], intruderConnected: boolean): number {
  return intruderConnected ? SLOT_COUNT + 1 : countPlayers(slots)
}

export function occupySlot(slots: readonly Slot[], index: number, occupant: SlotOccupant): Slot[] {
  return slots.map((slot) => (slot.index === index ? { ...slot, occupant } : slot))
}

export function updateOccupant(slots: readonly Slot[], index: number, patch: Partial<SlotOccupant>): Slot[] {
  return slots.map((slot) =>
    slot.index === index && slot.occupant ? { ...slot, occupant: { ...slot.occupant, ...patch } } : slot,
  )
}

export type StartCheck = { ok: true } | { ok: false; reason: string }

export interface StartInput {
  connected: boolean
  ready: boolean
  handleValid: boolean
  countingDown: boolean
  /** Another player is in the middle of connecting. */
  joining?: boolean
}

/** Can the match start right now? The reason is shown to the player when it cannot. */
export function checkStartMatch(input: StartInput): StartCheck {
  if (!input.connected) return { ok: false, reason: 'Still connecting to the server.' }
  if (input.countingDown) return { ok: false, reason: 'The match is already starting.' }
  if (input.joining) return { ok: false, reason: 'A player is connecting.' }
  if (!input.handleValid) return { ok: false, reason: 'Your handle is not valid.' }
  if (!input.ready) return { ok: false, reason: 'Ready up first. All players must be ready.' }
  return { ok: true }
}

const pad = (n: number) => String(n).padStart(2, '0')

/**
 * In-fiction clock for log timestamps. It starts at 02:46:00 on the final night and advances by the
 * seconds spent in the lobby. The player's real time is never read (safety.md).
 */
export function formatFictionClock(elapsedSec: number): string {
  const total = 2 * 3600 + 46 * 60 + Math.max(0, Math.floor(Number.isFinite(elapsedSec) ? elapsedSec : 0))
  const h = Math.floor(total / 3600) % 24
  const m = Math.floor((total % 3600) / 60)
  const s = total % 60
  return `${pad(h)}:${pad(m)}:${pad(s)}`
}

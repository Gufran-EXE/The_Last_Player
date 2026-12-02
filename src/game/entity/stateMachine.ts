import { ENTITY } from '@/game/core/constants'
import type { EntityCommand } from '@/game/world/types'
import type { EntityState } from '@/types/game'

/**
 * PLAYER_13's state transitions (game-rules.md section 3.1). Pure and deterministic:
 * same input, same answer. Commands come from the director or from scripted story effects.
 */

export interface BrainInput {
  state: EntityState
  /** Seconds spent in the current state. */
  t: number
  /** Distance to the player in metres. */
  dist: number
  /** Perception says it can see or sense the player right now. */
  detected: boolean
  /** Seconds the player has been looking straight at it (Watching only). */
  lookTime: number
  playerHidden: boolean
  /** Seconds since it last detected the player. */
  lostFor: number
  command: EntityCommand | null
  /** How long this sighting may last. */
  watchLimit: number
}

export const VISIBLE_STATES: readonly EntityState[] = ['Watching', 'Stalking', 'Hunting', 'Searching']

export function isVisible(state: EntityState): boolean {
  return VISIBLE_STATES.includes(state)
}

export function nextEntityState(i: BrainInput): EntityState {
  if (i.command === 'retreat') return i.state === 'Dormant' ? 'Dormant' : 'Retreating'
  switch (i.state) {
    case 'Dormant':
    case 'Unseen':
      if (i.command === 'hunt') return 'Hunting'
      if (i.command === 'stalk') return 'Stalking'
      if (i.command === 'watch') return 'Watching'
      return i.state
    case 'Watching':
      if (i.command === 'hunt') return 'Hunting'
      if (i.command === 'stalk') return 'Stalking'
      if (i.lookTime >= ENTITY.watchVanishLookSec) return 'Retreating'
      if (i.dist < ENTITY.watchVanishNear) return 'Retreating'
      if (i.t >= i.watchLimit) return 'Retreating'
      return 'Watching'
    case 'Stalking':
      if (i.command === 'hunt') return 'Hunting'
      if (i.playerHidden && i.t > 3) return 'Searching'
      if (i.t >= ENTITY.stalkMaxSec) return 'Retreating'
      return 'Stalking'
    case 'Hunting':
      if (i.playerHidden || i.lostFor >= ENTITY.loseSightSec) return 'Searching'
      return 'Hunting'
    case 'Searching':
      if (i.detected && !i.playerHidden) return 'Hunting'
      if (i.t >= ENTITY.searchSec) return 'Retreating'
      return 'Searching'
    case 'Retreating':
      if (i.command === 'hunt') return 'Hunting'
      if (i.t >= ENTITY.retreatSec) return 'Dormant'
      return 'Retreating'
  }
}

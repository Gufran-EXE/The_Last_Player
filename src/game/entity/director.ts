import { DIRECTOR } from '@/game/core/constants'
import type { EntityCommand } from '@/game/world/types'
import type { EntityState } from '@/types/game'

/**
 * Pacing (game-rules.md section 3.2). The director, not chance, decides when PLAYER_13 acts.
 * Pure: it looks at time and story flags and returns a command, or nothing.
 */

export interface DirectorInput {
  act: number
  /** Game seconds since the zone loaded. Stops while paused. */
  now: number
  state: EntityState
  lastHuntEnd: number
  lastSighting: number
  /** A puzzle, console or log is open: never start a hunt then. */
  busy: boolean
  flags: Readonly<Record<string, unknown>>
  assist: boolean
}

export function directorCommand(i: DirectorInput): EntityCommand | null {
  if (i.state !== 'Dormant') return null
  const gap = (seconds: number) => seconds * (i.assist ? DIRECTOR.assistGapMultiplier : 1)
  const sinceSighting = i.now - i.lastSighting
  const sinceHunt = i.now - i.lastHuntEnd

  if (i.act === 1) {
    // Act I: sightings only, and only once the story has started to show its teeth.
    if (!i.flags['clue_c_ward_email'] || i.flags['relay_online']) return null
    return sinceSighting >= gap(DIRECTOR.act1SightingEverySec) ? 'watch' : null
  }

  if (i.act === 2) {
    // Act II: the chase is scripted. Afterwards, it only watches.
    if (!i.flags['first_chase_survived']) return null
    return sinceSighting >= gap(DIRECTOR.act1SightingEverySec) && sinceHunt >= gap(DIRECTOR.huntGapSec) ? 'watch' : null
  }

  // Act III: it hunts, with calm gaps in between. Never before the loop is understood.
  if (!i.flags['loop_broken']) {
    return sinceSighting >= gap(40) ? 'watch' : null
  }
  if (!i.busy && sinceHunt >= gap(DIRECTOR.act3HuntEverySec) && sinceSighting >= gap(DIRECTOR.sightingGapSec)) {
    return 'hunt'
  }
  return sinceSighting >= gap(45) ? 'watch' : null
}

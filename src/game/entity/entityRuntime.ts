import type { EntityCommand, V2 } from '@/game/world/types'
import type { EntityState } from '@/types/game'

/** PLAYER_13 at runtime. Mutable and module-level, like the player. Written by the 3D loop. */
export const entity = {
  x: 999,
  z: 999,
  yaw: 0,
  state: 'Dormant' as EntityState,
  t: 0,
  lookTime: 0,
  lostFor: 0,
  lastKnownX: 0,
  lastKnownZ: 0,
  watchLimit: 12,
  pending: null as EntityCommand | null,
  path: [] as V2[],
  repathIn: 0,
  searchChecked: false,
  /** Game seconds since the zone loaded. */
  clock: 0,
  lastHuntEnd: -999,
  lastSighting: -999,
  brainAccumulator: 0,
  /** Lowered after repeated catches (LAG COMPENSATION). */
  speedScale: 1,
  /** The hiding spot used last, and when; reusing it makes it riskier. */
  lastSpot: null as string | null,
  lastSpotAt: -999,
  previousState: 'Dormant' as EntityState,
}

/** Story effects call this. The brain picks it up on its next tick. */
export function commandEntity(command: EntityCommand): void {
  entity.pending = command
}

export function resetEntity(): void {
  entity.x = 999
  entity.z = 999
  entity.state = 'Dormant'
  entity.previousState = 'Dormant'
  entity.t = 0
  entity.lookTime = 0
  entity.lostFor = 0
  entity.pending = null
  entity.path = []
  entity.repathIn = 0
  entity.searchChecked = false
  entity.clock = 0
  entity.lastHuntEnd = -999
  entity.lastSighting = -999
  entity.brainAccumulator = 0
}

/** A noise tells it where to look, not who made it (game-rules.md section 4). */
export function reportNoise(x: number, z: number, radius: number): void {
  if (radius <= 0) return
  if (entity.state !== 'Hunting' && entity.state !== 'Searching' && entity.state !== 'Stalking') return
  if (Math.hypot(entity.x - x, entity.z - z) > radius) return
  entity.lastKnownX = x
  entity.lastKnownZ = z
  if (entity.state === 'Searching') {
    entity.t = 0
    entity.searchChecked = false
    entity.repathIn = 0
  }
}

import { ENTITY } from '@/game/core/constants'
import { distance, forward, lineOfSight } from '@/game/world/geometry'
import type { AABB } from '@/game/world/types'

/** What PLAYER_13 can sense (game-rules.md section 4). Pure. */

export interface Seer {
  x: number
  z: number
  yaw: number
}

export interface Target {
  x: number
  z: number
  crouched: boolean
  hidden: boolean
  flashlightOn: boolean
}

const VIEW_COS = Math.cos(((ENTITY.viewConeDeg / 2) * Math.PI) / 180)

export function canSense(e: Seer, p: Target, walls: readonly AABB[]): boolean {
  if (p.hidden) return false
  const d = distance(e.x, e.z, p.x, p.z)
  if (d <= ENTITY.proximity) return true
  if (!lineOfSight(e.x, e.z, p.x, p.z, walls)) return false
  // The flashlight is an exaggerated cue: seen from any direction within 30 m.
  if (p.flashlightOn && d <= ENTITY.lightRange) return true
  const range = p.crouched ? ENTITY.sightRangeCrouched : ENTITY.sightRange
  if (d > range) return false
  const [fx, fz] = forward(e.yaw)
  const dot = (fx * (p.x - e.x) + fz * (p.z - e.z)) / d
  return dot >= VIEW_COS
}

/** Is the player looking straight at it, with nothing in between? */
export function isLookedAt(
  viewer: { x: number; z: number; yaw: number },
  target: { x: number; z: number },
  walls: readonly AABB[],
): boolean {
  const d = distance(viewer.x, viewer.z, target.x, target.z)
  if (d < 0.01) return true
  const [fx, fz] = forward(viewer.yaw)
  const dot = (fx * (target.x - viewer.x) + fz * (target.z - viewer.z)) / d
  return dot >= ENTITY.lookConeCos && lineOfSight(viewer.x, viewer.z, target.x, target.z, walls)
}

/** A noise reaches the entity if it is inside the noise radius. It learns where, not who. */
export function hears(e: { x: number; z: number }, noise: { x: number; z: number; radius: number }): boolean {
  return noise.radius > 0 && distance(e.x, e.z, noise.x, noise.z) <= noise.radius
}

import { buildGrid, type Grid } from '@/game/entity/pathGrid'
import { buildColliders } from './geometry'
import type { AABB, ZoneDef } from './types'

/** The active zone's collision data. Module-level so the frame loop can read it for free. */
export const world = {
  zone: null as ZoneDef | null,
  colliders: [] as AABB[],
  grid: null as Grid | null,
}

export function loadWorld(zone: ZoneDef, flags: Readonly<Record<string, unknown>>): void {
  world.zone = zone
  world.colliders = buildColliders(zone.boxes, zone.trees, flags)
  world.grid = buildGrid(zone.bounds, world.colliders)
}

export function clearWorld(): void {
  world.zone = null
  world.colliders = []
  world.grid = null
}

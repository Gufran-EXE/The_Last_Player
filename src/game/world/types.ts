import type { SoundId } from '@/audio/sounds'
import type { Axes, ZoneId } from '@/types/game'

/** Shared world types. Zones are plain data (src/data/zones); the 3D layer only renders them. */

export type V2 = readonly [x: number, z: number]
export type V3 = readonly [x: number, y: number, z: number]

/** Axis-aligned box on the ground plane. Every wall is full height, so collision and sight are 2D. */
export interface AABB {
  minX: number
  minZ: number
  maxX: number
  maxZ: number
}

export interface Box {
  pos: V3
  size: V3
  color: string
  emissive?: string
  /** Blocks movement and sight. Default true. */
  solid?: boolean
  /** Removed once this flag is set (opened doors). */
  goneWhen?: string
}

export type EntityCommand = 'watch' | 'stalk' | 'hunt' | 'retreat'

/** Data-defined side effects. One function applies them all: game/core/applyEffects.ts. */
export type Effect =
  | { t: 'clue'; id: string }
  | { t: 'item'; id: string }
  | { t: 'battery' }
  | { t: 'flag'; key: string; value?: boolean | number | string }
  | { t: 'puzzle'; id: string }
  | { t: 'chat'; id: string }
  | { t: 'sanity'; amount: number }
  | { t: 'zone'; zone: ZoneId }
  | { t: 'sound'; id: SoundId; volume?: number }
  | { t: 'axis'; axis: keyof Axes; delta: number }
  | { t: 'entity'; command: EntityCommand }
  | { t: 'notice'; text: string }
  | { t: 'checkpoint' }
  | { t: 'hide' }
  | { t: 'console' }
  | { t: 'noise'; radius: number }

export type InteractKind = 'inspect' | 'pickup' | 'read' | 'use' | 'hide' | 'puzzle' | 'talk' | 'exit'

export type PropModel =
  | 'note'
  | 'radio'
  | 'locker'
  | 'terminal'
  | 'ghost'
  | 'battery'
  | 'console'
  | 'keycard'
  | 'tape'
  | 'poster'
  | 'panel'

export interface InteractableDef {
  id: string
  kind: InteractKind
  verb: string
  label: string
  pos: V3
  model: PropModel
  /** Facing (yaw, radians). For lockers: the way you look out from inside. */
  rot?: number
  requires?: { flags?: string[]; items?: string[] }
  lockedHint?: string
  effects: Effect[]
  /** Disappears after first use. */
  once?: boolean
  /** Only exists once this flag is set. */
  showWhen?: string
  /** Gone once this flag is set. */
  hideWhen?: string
}

export interface LightDef {
  pos: V3
  color: string
  intensity: number
  distance: number
  flicker?: boolean
}

/** An area that fires its effects once per run when the player walks into it. */
export interface TriggerDef {
  id: string
  area: AABB
  effects: Effect[]
}

export interface GhostDef {
  name: string
  pos: V2
  /** Set when the ghost has been released. */
  flag: string
}

export interface PortalDef {
  area: AABB
  to: V2
  /** The portal stops working once this flag is set. */
  until: string
}

export interface ZoneDef {
  id: ZoneId
  act: 1 | 2 | 3
  title: string
  subtitle: string
  fog: { color: string; density: number }
  sky: string
  ambient: { color: string; intensity: number }
  floorColor: string
  spawn: { pos: V2; yaw: number }
  bounds: AABB
  boxes: Box[]
  trees?: V2[]
  lights: LightDef[]
  interactables: InteractableDef[]
  /** Places PLAYER_13 may stand when it appears. */
  watchPoints: V2[]
  ambience: SoundId
  onEnter: Effect[]
  triggers?: TriggerDef[]
  ghosts?: GhostDef[]
  portals?: PortalDef[]
  /** The first entry whose flag is not set yet is the current objective. */
  objectives: { until: string; text: string }[]
}

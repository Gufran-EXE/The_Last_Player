import { audioManager } from '@/audio/AudioManager'
import { applyEffects } from '@/game/core/applyEffects'
import { respawnPlayer } from '@/game/core/checkpoint'
import { ASSIST_SPEED, CATCH_ASSIST, ENTITY, SANITY } from '@/game/core/constants'
import { player } from '@/game/player/playerState'
import { collideCircle, distance, forward, lineOfSight, yawTowards } from '@/game/world/geometry'
import type { V2, ZoneDef } from '@/game/world/types'
import { world } from '@/game/world/worldState'
import { gameEvents } from '@/game/events/EventManager'
import { useGameStore } from '@/store/gameStore'
import { usePlayStore } from '@/store/playStore'
import { useSanityStore } from '@/store/sanityStore'
import type { EntityState } from '@/types/game'
import type { Rng } from '@/utils/rng'
import { directorCommand } from './director'
import { entity } from './entityRuntime'
import { findPath } from './pathGrid'
import { canSense, isLookedAt } from './perception'
import { isVisible, nextEntityState } from './stateMachine'

/** One frame of PLAYER_13: a 15 Hz brain and per-frame movement. Called from Player13.tsx. */

export interface EntityContext {
  zone: ZoneDef
  /** Act I contact never kills (game-rules.md section 3.2). */
  lethal: boolean
  rng: Rng
  /** A log, puzzle or the console is open. */
  busy: boolean
  assist: boolean
}

const FAR = 999
const LOUD_STATES: readonly EntityState[] = ['Stalking', 'Hunting', 'Searching']

export function stepEntity(dt: number, ctx: EntityContext): void {
  entity.clock += dt
  entity.t += dt
  entity.brainAccumulator += dt
  if (entity.brainAccumulator >= ENTITY.brainIntervalSec) {
    const bdt = entity.brainAccumulator
    entity.brainAccumulator = 0
    think(bdt, ctx)
  }
  move(dt, ctx)
}

function think(dt: number, ctx: EntityContext): void {
  const walls = world.colliders
  const hidden = player.hiddenIn !== null
  const d = distance(entity.x, entity.z, player.x, player.z)
  const visible = isVisible(entity.state)

  const detected =
    visible &&
    canSense(
      entity,
      { x: player.x, z: player.z, crouched: player.crouched, hidden, flashlightOn: player.flashlightOn && player.battery > 0 },
      walls,
    )
  if (detected) {
    entity.lostFor = 0
    entity.lastKnownX = player.x
    entity.lastKnownZ = player.z
  } else {
    entity.lostFor += dt
  }

  if (entity.state === 'Watching') {
    const looked = !hidden && isLookedAt(player, entity, walls)
    entity.lookTime = looked ? entity.lookTime + dt : Math.max(0, entity.lookTime - dt * 0.5)
  }

  const game = useGameStore.getState()
  const command =
    entity.pending ??
    directorCommand({
      act: ctx.zone.act,
      now: entity.clock,
      state: entity.state,
      lastHuntEnd: entity.lastHuntEnd,
      lastSighting: entity.lastSighting,
      busy: ctx.busy,
      flags: game.flags,
      assist: ctx.assist,
    })
  entity.pending = null

  const next = nextEntityState({
    state: entity.state,
    t: entity.t,
    dist: d,
    detected,
    lookTime: entity.lookTime,
    playerHidden: hidden,
    lostFor: entity.lostFor,
    command,
    watchLimit: entity.watchLimit,
  })
  if (next !== entity.state) enter(next, ctx)

  // Proximity pulse: louder as it gets closer (design.md: ent.near).
  if (LOUD_STATES.includes(entity.state)) {
    audioManager.fadeTo('ent.near', Math.max(0, 1 - d / 25), 180)
  }
}

/** Choose where it stands. Prefers points it can see you from, or that are behind you. */
function pickPoint(zone: ZoneDef, min: number, max: number, behind: boolean, rng: Rng): V2 | null {
  const [fx, fz] = forward(player.yaw)
  let best: V2 | null = null
  let bestScore = -Infinity
  for (const point of zone.watchPoints) {
    const d = distance(point[0], point[1], player.x, player.z)
    if (d < min || d > max) continue
    const sees = lineOfSight(point[0], point[1], player.x, player.z, world.colliders)
    const dot = (fx * (point[0] - player.x) + fz * (point[1] - player.z)) / d
    const score = (sees ? 2 : 0) + (behind ? -dot : dot * 0.5) + rng.range(0, 0.6)
    if (score > bestScore) {
      bestScore = score
      best = point
    }
  }
  return best
}

function placeAt(point: V2): void {
  entity.x = point[0]
  entity.z = point[1]
  entity.yaw = yawTowards(entity.x, entity.z, player.x, player.z)
  entity.path = []
  entity.repathIn = 0
}

function hideFar(): void {
  entity.x = FAR
  entity.z = FAR
}

function enter(next: EntityState, ctx: EntityContext): void {
  const prev = entity.state
  entity.previousState = prev
  entity.state = next
  entity.t = 0
  entity.path = []
  entity.repathIn = 0
  usePlayStore.getState().setEntityState(next)
  gameEvents.emit('entity:state', { from: prev, to: next })

  switch (next) {
    case 'Watching': {
      const point = pickPoint(ctx.zone, ENTITY.watchMinDist, ENTITY.watchMaxDist, false, ctx.rng)
      entity.lastSighting = entity.clock
      if (!point) {
        enter('Retreating', ctx)
        return
      }
      placeAt(point)
      entity.lookTime = 0
      entity.watchLimit = ctx.rng.range(8, ENTITY.watchMaxSec)
      audioManager.play('fx.static', { volume: 0.15 })
      useSanityStore.getState().adjust(-SANITY.sightingLoss)
      return
    }
    case 'Stalking':
    case 'Hunting': {
      if (!isVisible(prev)) {
        const point =
          pickPoint(ctx.zone, 11, 22, next === 'Stalking', ctx.rng) ?? pickPoint(ctx.zone, 8, 40, true, ctx.rng)
        if (!point) {
          enter('Retreating', ctx)
          return
        }
        placeAt(point)
      }
      entity.lastKnownX = player.x
      entity.lastKnownZ = player.z
      entity.lostFor = 0
      entity.lastSighting = entity.clock
      audioManager.play('ent.near', { volume: 0, fadeInMs: 600 })
      if (next === 'Hunting') audioManager.play('fx.static', { volume: 0.25 })
      return
    }
    case 'Searching':
      entity.searchChecked = false
      return
    case 'Retreating': {
      if (LOUD_STATES.includes(prev)) entity.lastHuntEnd = entity.clock
      hideFar()
      audioManager.stop('ent.near', 900)
      const game = useGameStore.getState()
      if (ctx.zone.act === 2 && game.flags['chase_started'] && !game.flags['first_chase_survived'] && LOUD_STATES.includes(prev)) {
        game.setFlag('first_chase_survived', true)
        applyEffects([{ t: 'chat', id: 'a2_survived' }, { t: 'checkpoint' }, { t: 'notice', text: 'IT LOST YOU.' }])
      }
      return
    }
    case 'Dormant':
    case 'Unseen':
      hideFar()
      return
  }
}

function speedScale(ctx: EntityContext): number {
  return entity.speedScale * (ctx.assist ? ASSIST_SPEED : 1)
}

/** Walk toward a target: straight if it can, otherwise along a grid path. */
function walkTo(tx: number, tz: number, speed: number, dt: number): void {
  let gx = tx
  let gz = tz
  if (!lineOfSight(entity.x, entity.z, tx, tz, world.colliders) && world.grid) {
    entity.repathIn -= dt
    if (entity.path.length === 0 || entity.repathIn <= 0) {
      entity.path = findPath(world.grid, entity.x, entity.z, tx, tz)
      entity.repathIn = 0.5
    }
    let next = entity.path[0]
    while (next && distance(entity.x, entity.z, next[0], next[1]) < 0.35) {
      entity.path.shift()
      next = entity.path[0]
    }
    if (next) {
      gx = next[0]
      gz = next[1]
    }
  } else {
    entity.path = []
  }
  const d = distance(entity.x, entity.z, gx, gz)
  if (d < 0.05) return
  const step = Math.min(d, speed * dt)
  const nx = entity.x + ((gx - entity.x) / d) * step
  const nz = entity.z + ((gz - entity.z) / d) * step
  const solved = collideCircle(nx, nz, 0.3, world.colliders)
  entity.yaw = yawTowards(entity.x, entity.z, solved.x, solved.z)
  entity.x = solved.x
  entity.z = solved.z
}

function move(dt: number, ctx: EntityContext): void {
  const d = distance(entity.x, entity.z, player.x, player.z)
  const hidden = player.hiddenIn !== null
  switch (entity.state) {
    case 'Watching':
      entity.yaw = yawTowards(entity.x, entity.z, player.x, player.z)
      return
    case 'Stalking':
      if (!hidden) walkTo(player.x, player.z, ENTITY.stalkSpeed * speedScale(ctx), dt)
      if (!hidden && d < ENTITY.touchDistance) touch(ctx)
      return
    case 'Hunting': {
      const fresh = entity.lostFor < 0.5
      walkTo(fresh ? player.x : entity.lastKnownX, fresh ? player.z : entity.lastKnownZ, ENTITY.huntSpeed * speedScale(ctx), dt)
      // Now and then it skips forward, like a lost packet catching up.
      if (ctx.rng.chance(dt * 0.35)) {
        const [fx, fz] = forward(entity.yaw)
        const skipped = collideCircle(entity.x + fx * 0.3, entity.z + fz * 0.3, 0.3, world.colliders)
        entity.x = skipped.x
        entity.z = skipped.z
      }
      if (!hidden && d < (ctx.lethal ? ENTITY.catchDistance : ENTITY.touchDistance)) {
        if (ctx.lethal) caught(ctx)
        else touch(ctx)
      }
      return
    }
    case 'Searching': {
      const toKnown = distance(entity.x, entity.z, entity.lastKnownX, entity.lastKnownZ)
      if (toKnown > 1.1) {
        walkTo(entity.lastKnownX, entity.lastKnownZ, ENTITY.searchSpeed * speedScale(ctx), dt)
        return
      }
      entity.yaw += dt * 0.8
      if (entity.searchChecked) return
      entity.searchChecked = true
      if (!hidden || d > 4.5) return
      // It checks the nearest hiding spot. Holding your breath halves the chance.
      const reused = player.hiddenIn === entity.lastSpot && entity.clock - entity.lastSpotAt < 90
      const chance = (ENTITY.checkChance + (reused ? 0.25 : 0)) * (player.holdingBreath ? 0.5 : 1)
      entity.lastSpot = player.hiddenIn
      entity.lastSpotAt = entity.clock
      if (ctx.rng.chance(chance)) {
        if (ctx.lethal) caught(ctx)
        else touch(ctx)
      } else {
        usePlayStore.getState().notify('...')
      }
      return
    }
    default:
      return
  }
}

/** Act I contact: it passes through you and is gone. Unsettling, never a fail. */
function touch(ctx: EntityContext): void {
  useSanityStore.getState().adjust(-SANITY.touchLoss)
  audioManager.play('fx.static', { volume: 0.4 })
  usePlayStore.getState().notify('PLAYER_13 PASSED THROUGH YOU.')
  enter('Retreating', ctx)
}

/** Caught (game-rules.md section 3.3): static, respawn at the checkpoint, sanity loss. Never gore. */
function caught(ctx: EntityContext): void {
  const game = useGameStore.getState()
  const play = usePlayStore.getState()
  enter('Retreating', ctx)
  audioManager.play('fx.static', { volume: 0.6 })
  useSanityStore.getState().adjust(-SANITY.catchLoss)
  game.recordCatch()

  if (play.overlay?.type === 'console') {
    const n = Number(game.flags['consoleCatches'] ?? 0) + 1
    game.setFlag('consoleCatches', n)
  }
  play.closeOverlay()
  respawnPlayer()
  play.signalCaught()

  const key = `catches_${ctx.zone.id}`
  const count = Number(game.flags[key] ?? 0) + 1
  game.setFlag(key, count)
  if (count >= CATCH_ASSIST.after && entity.speedScale > CATCH_ASSIST.speedMultiplier) {
    entity.speedScale = CATCH_ASSIST.speedMultiplier
    play.notify('LAG COMPENSATION ENABLED. LOCKERS HIDE YOU COMPLETELY.')
  }
}

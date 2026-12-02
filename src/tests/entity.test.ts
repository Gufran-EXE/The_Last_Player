import { describe, expect, it } from 'vitest'
import { directorCommand, type DirectorInput } from '@/game/entity/director'
import { buildGrid, findPath } from '@/game/entity/pathGrid'
import { canSense, hears, isLookedAt } from '@/game/entity/perception'
import { nextEntityState, type BrainInput } from '@/game/entity/stateMachine'
import { lineOfSight } from '@/game/world/geometry'
import type { AABB } from '@/game/world/types'

const base: BrainInput = {
  state: 'Dormant',
  t: 0,
  dist: 20,
  detected: false,
  lookTime: 0,
  playerHidden: false,
  lostFor: 0,
  command: null,
  watchLimit: 10,
}

describe('nextEntityState', () => {
  it('stays dormant until the director or story says otherwise', () => {
    expect(nextEntityState(base)).toBe('Dormant')
    expect(nextEntityState({ ...base, command: 'watch' })).toBe('Watching')
    expect(nextEntityState({ ...base, command: 'stalk' })).toBe('Stalking')
    expect(nextEntityState({ ...base, command: 'hunt' })).toBe('Hunting')
  })

  it('vanishes when watched for 1.5 s, approached within 8 m, or after its time', () => {
    const w = { ...base, state: 'Watching' as const }
    expect(nextEntityState({ ...w, lookTime: 1.5 })).toBe('Retreating')
    expect(nextEntityState({ ...w, dist: 7 })).toBe('Retreating')
    expect(nextEntityState({ ...w, t: 10 })).toBe('Retreating')
    expect(nextEntityState({ ...w, t: 3 })).toBe('Watching')
  })

  it('loses a hunt after 4 s without sight, or when the player hides', () => {
    const h = { ...base, state: 'Hunting' as const }
    expect(nextEntityState({ ...h, lostFor: 3.9 })).toBe('Hunting')
    expect(nextEntityState({ ...h, lostFor: 4 })).toBe('Searching')
    expect(nextEntityState({ ...h, playerHidden: true })).toBe('Searching')
  })

  it('goes back to hunting if it sees you while searching, then gives up', () => {
    const s = { ...base, state: 'Searching' as const }
    expect(nextEntityState({ ...s, detected: true })).toBe('Hunting')
    expect(nextEntityState({ ...s, detected: true, playerHidden: true })).toBe('Searching')
    expect(nextEntityState({ ...s, t: 12 })).toBe('Retreating')
  })

  it('retreats on command and cools down before it can return', () => {
    expect(nextEntityState({ ...base, state: 'Hunting', command: 'retreat' })).toBe('Retreating')
    expect(nextEntityState({ ...base, state: 'Retreating', t: 10 })).toBe('Retreating')
    expect(nextEntityState({ ...base, state: 'Retreating', t: 45 })).toBe('Dormant')
  })

  it('is deterministic', () => {
    const input = { ...base, state: 'Stalking' as const, t: 41 }
    expect(nextEntityState(input)).toBe(nextEntityState(input))
  })
})

describe('perception', () => {
  const wall: AABB = { minX: -1, maxX: 1, minZ: -6, maxZ: -4 }
  const me = { x: 0, z: 0, yaw: 0 } // looking toward -Z
  const target = (x: number, z: number, extra = {}) => ({ x, z, crouched: false, hidden: false, flashlightOn: false, ...extra })

  it('sees ahead within 18 m, not behind, not through walls', () => {
    expect(canSense(me, target(0, -10), [])).toBe(true)
    expect(canSense(me, target(0, 10), [])).toBe(false)
    expect(canSense(me, target(0, -20), [])).toBe(false)
    expect(canSense(me, target(0, -10), [wall])).toBe(false)
  })

  it('crouching halves the range; hiding beats everything', () => {
    expect(canSense(me, target(0, -12, { crouched: true }), [])).toBe(false)
    expect(canSense(me, target(0, -1, { hidden: true }), [])).toBe(false)
  })

  it('a lit flashlight is seen from any direction within 30 m', () => {
    expect(canSense(me, target(0, 25, { flashlightOn: true }), [])).toBe(true)
  })

  it('always senses you within 2 m', () => {
    expect(canSense(me, target(0, 1.5), [])).toBe(true)
  })

  it('knows when it is being looked at', () => {
    expect(isLookedAt({ x: 0, z: 10, yaw: 0 }, { x: 0, z: 0 }, [])).toBe(true)
    expect(isLookedAt({ x: 0, z: 10, yaw: Math.PI / 2 }, { x: 0, z: 0 }, [])).toBe(false)
  })

  it('hears noise inside its radius only', () => {
    expect(hears({ x: 0, z: 0 }, { x: 5, z: 0, radius: 7 })).toBe(true)
    expect(hears({ x: 0, z: 0 }, { x: 8, z: 0, radius: 7 })).toBe(false)
  })
})

describe('pathfinding', () => {
  const bounds = { minX: -10, maxX: 10, minZ: -10, maxZ: 10 }
  const wall: AABB = { minX: -0.2, maxX: 0.2, minZ: -8, maxZ: 10 }

  it('finds a way around a wall', () => {
    const grid = buildGrid(bounds, [wall])
    const path = findPath(grid, -5, 5, 5, 5)
    expect(path.length).toBeGreaterThan(2)
    expect(path[path.length - 1]).toEqual([5, 5])
    // The route has to go under the wall's end at z = -8.
    expect(Math.min(...path.map(([, z]) => z))).toBeLessThan(-8)
    for (let i = 1; i < path.length; i++) {
      const [ax, az] = path[i - 1]!
      const [bx, bz] = path[i]!
      expect(lineOfSight(ax, az, bx, bz, [wall])).toBe(true)
    }
  })

  it('returns nothing when the target is sealed off', () => {
    const box: AABB[] = [
      { minX: 3, maxX: 9, minZ: 3, maxZ: 3.4 },
      { minX: 3, maxX: 9, minZ: 8.6, maxZ: 9 },
      { minX: 3, maxX: 3.4, minZ: 3, maxZ: 9 },
      { minX: 8.6, maxX: 9, minZ: 3, maxZ: 9 },
    ]
    expect(findPath(buildGrid(bounds, box), -5, -5, 6, 6)).toEqual([])
  })
})

describe('director', () => {
  const d: DirectorInput = {
    act: 1,
    now: 100,
    state: 'Dormant',
    lastHuntEnd: -999,
    lastSighting: -999,
    busy: false,
    flags: {},
    assist: false,
  }

  it('does nothing while the entity is already active', () => {
    expect(directorCommand({ ...d, state: 'Watching', flags: { clue_c_ward_email: true } })).toBeNull()
  })

  it('Act I: only sightings, and only after the first log', () => {
    expect(directorCommand(d)).toBeNull()
    expect(directorCommand({ ...d, flags: { clue_c_ward_email: true } })).toBe('watch')
    expect(directorCommand({ ...d, flags: { clue_c_ward_email: true }, lastSighting: 80 })).toBeNull()
  })

  it('Act II: the chase is scripted, the director never starts one', () => {
    expect(directorCommand({ ...d, act: 2, flags: { chase_started: true } })).toBeNull()
  })

  it('Act III: hunts with a calm gap, never while a puzzle is open', () => {
    const flags = { loop_broken: true }
    expect(directorCommand({ ...d, act: 3, now: 200, flags })).toBe('hunt')
    expect(directorCommand({ ...d, act: 3, now: 200, flags, lastHuntEnd: 150 })).not.toBe('hunt')
    expect(directorCommand({ ...d, act: 3, now: 200, flags, busy: true })).not.toBe('hunt')
  })

  it('Assist mode stretches the gaps', () => {
    const flags = { loop_broken: true }
    expect(directorCommand({ ...d, act: 3, now: 130, lastHuntEnd: 0, flags })).toBe('hunt')
    expect(directorCommand({ ...d, act: 3, now: 130, lastHuntEnd: 0, flags, assist: true })).not.toBe('hunt')
  })
})
